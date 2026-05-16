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

  const darkMode = profile.theme === 'dark';

  // Load persisted data
  useEffect(() => {
    (async () => {
      try {
        const [profileRaw, entriesRaw, historyRaw, remindersRaw, conquistasRaw, streakRaw] = await Promise.all([
          AsyncStorage.getItem('profile'),
          AsyncStorage.getItem('todayEntries'),
          AsyncStorage.getItem('history'),
          AsyncStorage.getItem('reminders'),
          AsyncStorage.getItem('@hydro:conquistas'),
          AsyncStorage.getItem('@hydro:streak'),
        ]);
        if (profileRaw) setProfileState(JSON.parse(profileRaw));
        if (entriesRaw) setTodayEntries(JSON.parse(entriesRaw));
        if (historyRaw) setHistory(JSON.parse(historyRaw));
        if (remindersRaw) setReminders(JSON.parse(remindersRaw));
        if (conquistasRaw) setConquistas(JSON.parse(conquistasRaw));
        if (streakRaw) setStreak(parseInt(streakRaw, 10) || 0);
      } catch (e) {
        console.warn('Load error', e);
      }
      const perm = await requestPermissions();
      setHasPermission(perm);
    })();
  }, []);

  // Persist
  useEffect(() => { AsyncStorage.setItem('profile', JSON.stringify(profile)); }, [profile]);
  useEffect(() => { AsyncStorage.setItem('todayEntries', JSON.stringify(todayEntries)); }, [todayEntries]);
  useEffect(() => { AsyncStorage.setItem('history', JSON.stringify(history)); }, [history]);
  useEffect(() => { AsyncStorage.setItem('reminders', JSON.stringify(reminders)); }, [reminders]);
  useEffect(() => { AsyncStorage.setItem('@hydro:conquistas', JSON.stringify(conquistas)); }, [conquistas]);
  useEffect(() => { AsyncStorage.setItem('@hydro:streak', streak.toString()); }, [streak]);

  const setProfile = useCallback((p: UserProfile) => setProfileState(p), []);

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
      const keys = [
        'profile', 'todayEntries', 'history', 'reminders',
        '@hydro:conquistas', '@hydro:streak', '@hydro:recorde',
        '@hydro:dias_semana', '@hydro:ultima_meta', '@hydro:peso', '@hydro:atividade'
      ];
      await AsyncStorage.multiRemove(keys);
      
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
  }, []);

  return (
    <AppContext.Provider value={{
      profile, setProfile,
      todayEntries, history, reminders,
      conquistas, setConquistas,
      streak, setStreak,
      darkMode, toggleDarkMode,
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
