import { auth } from '@/utils/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface WaterEntry {
  id: string;
  type: 'water' | 'coffee' | 'tea' | 'juice';
  amount: number; // ml
  timestamp: number;
}

export interface Reminder {
  id: string;
  time: string; // "HH:MM"
  enabled: boolean;
  notificationId?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  weight: number; // kg
  dailyGoal: number; // ml
  reminderInterval: number; // hours
  theme: 'light' | 'dark' | 'system';
  avatar?: string;
}

export interface DayHistory {
  date: string; // "YYYY-MM-DD"
  entries: WaterEntry[];
  totalMl: number;
}

// ─── Default Values ───────────────────────────────────────────────────────────
const DEFAULT_PROFILE: UserProfile = {
  name: 'Marina',
  email: 'marina@email.com',
  weight: 62,
  dailyGoal: 2500,
  reminderInterval: 2,
  theme: 'light',
  avatar: undefined,
};

// ─── Notification Setup ───────────────────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function requestPermissions(): Promise<boolean> {
  if (!Device.isDevice) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function scheduleReminderNotification(time: string, interval?: number): Promise<string | undefined> {
  const [hour, minute] = time.split(':').map(Number);
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '💧 Hora de beber água!',
      body: 'Mantenha-se hidratado. Beba um copo de água agora!',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
  return id;
}

// ─── Context ──────────────────────────────────────────────────────────────────
interface AppContextType {
  profile: UserProfile;
  setProfile: (p: UserProfile) => void;
  todayEntries: WaterEntry[];
  history: DayHistory[];
  reminders: Reminder[];
  conquistas: string[];
  setConquistas: (c: string[]) => void;
  streak: number;
  setStreak: (s: number) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  isNewUser: boolean;
  setIsNewUser: (isNew: boolean) => void;
  userId: string | null;
  setUserId: (id: string | null) => void;
  loadUserData: (uid: string) => Promise<void>;
  addWaterEntry: (type: WaterEntry['type'], amount: number) => void;
  removeWaterEntry: (id: string) => void;
  addReminder: (time: string) => Promise<void>;
  removeReminder: (id: string) => Promise<void>;
  toggleReminder: (id: string) => Promise<void>;
  todayTotal: number;
  todayGoalPercent: number;
  hasPermission: boolean;
  clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile>(DEFAULT_PROFILE);
  const [todayEntries, setTodayEntries] = useState<WaterEntry[]>([]);
  const [history, setHistory] = useState<DayHistory[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [conquistas, setConquistas] = useState<string[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [isNewUser, setIsNewUserState] = useState<boolean>(false);
  const [userId, setUserIdState] = useState<string | null>(null);

  const darkMode = profile.theme === 'dark';

  // Gera chave de armazenamento específica do usuário
  const getStorageKey = useCallback((baseKey: string): string => {
    if (!userId) return baseKey;
    return `${baseKey}__${userId}`;
  }, [userId]);

  // Load persisted data (initial load + permission)
  useEffect(() => {
    (async () => {
      try {
        const [isNewUserRaw] = await Promise.all([
          AsyncStorage.getItem('@hydro:isNewUser'),
        ]);
        if (isNewUserRaw) setIsNewUserState(JSON.parse(isNewUserRaw));
      } catch (e) {
        console.warn('Load error', e);
      }
      const perm = await requestPermissions();
      setHasPermission(perm);
    })();
  }, []);

  // Load user-specific data when userId changes
  useEffect(() => {
    if (!userId) {
      // Reset state when no user is logged in
      setProfileState(DEFAULT_PROFILE);
      setTodayEntries([]);
      setHistory([]);
      setReminders([]);
      setConquistas([]);
      setStreak(0);
      return;
    }

    // Reset profile imediatamente ao mudar de usuário
    setProfileState(DEFAULT_PROFILE);

    (async () => {
      try {
        const [profileRaw, entriesRaw, historyRaw, remindersRaw, conquistasRaw, streakRaw] = await Promise.all([
          AsyncStorage.getItem(`profile__${userId}`),
          AsyncStorage.getItem(`todayEntries__${userId}`),
          AsyncStorage.getItem(`history__${userId}`),
          AsyncStorage.getItem(`reminders__${userId}`),
          AsyncStorage.getItem(`@hydro:conquistas__${userId}`),
          AsyncStorage.getItem(`@hydro:streak__${userId}`),
        ]);
        if (profileRaw) {
          const loadedProfile = JSON.parse(profileRaw);
          const user = auth().currentUser;
          if (user) {
            const shouldUpdateWithAuth =
              loadedProfile.email === DEFAULT_PROFILE.email ||
              loadedProfile.name === DEFAULT_PROFILE.name ||
              !loadedProfile.email ||
              !loadedProfile.name;
            if (shouldUpdateWithAuth) {
              const correctedProfile = {
                ...loadedProfile,
                name: user.displayName || loadedProfile.name || 'Usuário',
                email: user.email || loadedProfile.email || '',
              };
              setProfileState(correctedProfile);
              await AsyncStorage.setItem(`profile__${userId}`, JSON.stringify(correctedProfile));
            } else {
              setProfileState(loadedProfile);
            }
          } else {
            setProfileState(loadedProfile);
          }
        } else {
          // Novo usuário: sincroniza com dados do Firebase Auth
          const user = auth().currentUser;
          if (user) {
            const initialProfile = {
              name: user.displayName || 'Usuário',
              email: user.email || '',
              weight: 62,
              dailyGoal: 2500,
              reminderInterval: 2,
              theme: 'light',
              avatar: undefined,
            };
            setProfileState(initialProfile);
            await AsyncStorage.setItem(`profile__${userId}`, JSON.stringify(initialProfile));
          } else {
            setProfileState(DEFAULT_PROFILE);
          }
        }
        if (entriesRaw) setTodayEntries(JSON.parse(entriesRaw));
        if (historyRaw) setHistory(JSON.parse(historyRaw));
        if (remindersRaw) setReminders(JSON.parse(remindersRaw));
        if (conquistasRaw) setConquistas(JSON.parse(conquistasRaw));
        if (streakRaw) setStreak(parseInt(streakRaw, 10) || 0);
      } catch (e) {
        console.warn('Load user data error', e);
      }
    })();
  }, [userId]);

  // Persist data with user isolation
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`profile__${userId}`, JSON.stringify(profile));
  }, [profile, userId]);
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`todayEntries__${userId}`, JSON.stringify(todayEntries));
  }, [todayEntries, userId]);
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`history__${userId}`, JSON.stringify(history));
  }, [history, userId]);
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`reminders__${userId}`, JSON.stringify(reminders));
  }, [reminders, userId]);
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`@hydro:conquistas__${userId}`, JSON.stringify(conquistas));
  }, [conquistas, userId]);
  useEffect(() => {
    if (!userId) return;
    AsyncStorage.setItem(`@hydro:streak__${userId}`, streak.toString());
  }, [streak, userId]);

  const setProfile = useCallback((p: UserProfile) => setProfileState(p), []);
  const setIsNewUser = useCallback((isNew: boolean) => setIsNewUserState(isNew), []);
  const setUserId = useCallback((id: string | null) => setUserIdState(id), []);

  const loadUserData = useCallback(async (uid: string) => {
    setUserIdState(uid);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setProfileState(prev => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const todayTotal = todayEntries.reduce((sum, e) => sum + e.amount, 0);
  const todayGoalPercent = Math.min(todayTotal / profile.dailyGoal, 1);

  const addWaterEntry = useCallback((type: WaterEntry['type'], amount: number) => {
    const entry: WaterEntry = {
      id: Date.now().toString(),
      type,
      amount,
      timestamp: Date.now(),
    };
    setTodayEntries(prev => [entry, ...prev]);
  }, []);

  const removeWaterEntry = useCallback((id: string) => {
    setTodayEntries(prev => prev.filter(e => e.id !== id));
  }, []);

  const addReminder = useCallback(async (time: string) => {
    const notifId = hasPermission ? await scheduleReminderNotification(time) : undefined;
    const reminder: Reminder = {
      id: Date.now().toString(),
      time,
      enabled: true,
      notificationId: notifId,
    };
    setReminders(prev => [...prev, reminder]);
  }, [hasPermission]);

  const removeReminder = useCallback(async (id: string) => {
    setReminders(prev => {
      const r = prev.find(x => x.id === id);
      if (r?.notificationId) Notifications.cancelScheduledNotificationAsync(r.notificationId).catch(() => { });
      return prev.filter(x => x.id !== id);
    });
  }, []);

  const toggleReminder = useCallback(async (id: string) => {
    setReminders(prev => prev.map(r => {
      if (r.id !== id) return r;
      if (r.enabled && r.notificationId) {
        Notifications.cancelScheduledNotificationAsync(r.notificationId).catch(() => { });
        return { ...r, enabled: false, notificationId: undefined };
      } else {
        scheduleReminderNotification(r.time).then(notifId => {
          setReminders(pp => pp.map(rr => rr.id === id ? { ...rr, notificationId: notifId } : rr));
        });
        return { ...r, enabled: true };
      }
    }));
  }, []);

  const clearAllData = useCallback(async () => {
    try {
      if (userId) {
        // Remove apenas dados do usuário atual
        const keys = [
          `profile__${userId}`,
          `todayEntries__${userId}`,
          `history__${userId}`,
          `reminders__${userId}`,
          `@hydro:conquistas__${userId}`,
          `@hydro:streak__${userId}`,
          `@hydro:recorde__${userId}`,
          `@hydro:dias_semana__${userId}`,
          `@hydro:ultima_meta__${userId}`,
          `@hydro:peso__${userId}`,
          `@hydro:atividade__${userId}`,
        ];
        await AsyncStorage.multiRemove(keys);
      }
      
      // Reset state
      setProfileState(DEFAULT_PROFILE);
      setTodayEntries([]);
      setHistory([]);
      setReminders([]);
      setConquistas([]);
      setStreak(0);
      
      // Cancel all notifications
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (e) {
      console.error('Error clearing data', e);
    }
  }, [userId]);

  return (
    <AppContext.Provider value={{
      profile, setProfile,
      todayEntries, history, reminders,
      conquistas, setConquistas,
      streak, setStreak,
      darkMode, toggleDarkMode,
      isNewUser, setIsNewUser,
      userId, setUserId, loadUserData,
      addWaterEntry, removeWaterEntry,
      addReminder, removeReminder, toggleReminder,
      todayTotal, todayGoalPercent,
      hasPermission,
      clearAllData,
    }}>
      {children}
    </AppContext.Provider>
  );
}
