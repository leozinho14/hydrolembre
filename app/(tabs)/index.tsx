import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Pressable, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useApp } from '@/contexts/AppContext';
import { useWater } from '@/hooks/useWater';
import { getColors, FONT, SPACE, RADIUS, DRINK_CONFIG, AMOUNTS } from '@/constants/theme';
import { CONQUISTAS_DATA } from '@/constants/conquistas';

const DAYS_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEK_LETTERS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']; // D S T Q Q S S usually, but user asked S T Q Q S S D starting Monday?
// Wait, the user said "S T Q Q S S D". Portuguese week usually starts on Sunday (D S T Q Q S S) or Monday (S T Q Q S S D).
// If index 0 = domingo in diasSemana, then the order S T Q Q S S D matches Monday start (1-6, 0).
// Let's stick to the user's order: S T Q Q S S D.

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatDate() {
  const d = new Date();
  return `${DAYS_PT[d.getDay()]}, ${d.getDate()} de ${MONTHS_PT[d.getMonth()]}`;
}

type DrinkType = 'water' | 'coffee' | 'tea' | 'juice';

export default function HomeScreen() {
  const { profile, todayEntries, todayTotal, todayGoalPercent, addWaterEntry, darkMode, conquistas } = useApp();
  const { streak, recordeStreak, diasSemana } = useWater();
  const C = getColors(darkMode);

  // Achievement Animation Logic
  const [showAchievement, setShowAchievement] = useState<any>(null);
  const animValue = useRef(new Animated.Value(-150)).current;
  const prevCount = useRef(conquistas?.length || 0);

  useEffect(() => {
    if (conquistas && conquistas.length > prevCount.current) {
      const newId = conquistas[conquistas.length - 1];
      const found = CONQUISTAS_DATA.find(c => c.id === newId);
      if (found) {
        setShowAchievement(found);
        Animated.sequence([
          Animated.spring(animValue, { toValue: 60, useNativeDriver: true, tension: 50, friction: 7 }),
          Animated.delay(3500),
          Animated.timing(animValue, { toValue: -150, duration: 400, useNativeDriver: true })
        ]).start(() => setShowAchievement(null));
      }
    }
    prevCount.current = conquistas?.length || 0;
  }, [conquistas]);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDrink, setSelectedDrink] = useState<DrinkType>('water');

  const goalL = (profile.dailyGoal / 1000).toFixed(1).replace('.', ',');
  const totalL = (todayTotal / 1000).toFixed(1).replace('.', ',');
  const percent = Math.round(todayGoalPercent * 100);

  // Next reminder mock
  const nextReminder = '15h00';

  function handleAddDrink(amount: number) {
    addWaterEntry(selectedDrink, amount);
    setModalVisible(false);
  }

  const todayIndex = new Date().getDay(); // 0 = Dom, 1 = Seg...
  // Map index for "S T Q Q S S D" display (assuming S=Seg, T=Ter, Q=Qua, Q=Qui, S=Sex, S=Sab, D=Dom)
  // Index: 0=Seg, 1=Ter, 2=Qua, 3=Qui, 4=Sex, 5=Sab, 6=Dom
  // Map todayIndex (0-6) to this:
  // (todayIndex + 6) % 7 -> if todayIndex=1 (Seg), result=0. if todayIndex=0 (Dom), result=6.
  const displayIndex = (todayIndex + 6) % 7;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      {/* Achievement Popup */}
      {showAchievement && (
        <Animated.View style={[
          styles.achievementPopup, 
          { backgroundColor: '#1a2a3a', borderColor: '#2196F3', transform: [{ translateY: animValue }] }
        ]}>
          <Text style={styles.popupIcon}>{showAchievement.icon}</Text>
          <View>
            <Text style={styles.popupTitle}>CONQUISTA DESBLOQUEADA!</Text>
            <Text style={styles.popupName}>{showAchievement.nome}</Text>
          </View>
        </Animated.View>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: C.textPrimary }]}>Início</Text>
            <Text style={[styles.dateText, { color: C.textMuted }]}>{formatDate()}</Text>
          </View>
          <View style={styles.avatar}>
            {profile.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarCircle, { backgroundColor: C.primary }]}>
                <Text style={styles.avatarText}>{profile.name[0].toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 1. Streak Banner */}
        <View style={styles.streakBanner}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <View style={styles.streakInfo}>
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakLabel}>dias consecutivos</Text>
            <Text style={styles.streakRecord}>recorde pessoal: {recordeStreak} dias</Text>
          </View>
        </View>

        {/* 2. Weekly Circles */}
        <View style={styles.weekContainer}>
          {WEEK_LETTERS.map((letter, i) => {
            // Index in diasSemana: 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sab, 0=Dom
            const diasSemanaIndex = i === 6 ? 0 : i + 1;
            const isCompleted = diasSemana[diasSemanaIndex];
            const isToday = i === displayIndex;

            let circleStyle: any = styles.circleMissed;
            let textStyle: any = styles.circleTextMissed;
            let labelStyle: any = styles.dayLabel;

            if (isToday) {
              circleStyle = styles.circleToday;
              textStyle = styles.circleTextToday;
              labelStyle = styles.dayLabelToday;
            } else if (isCompleted) {
              circleStyle = styles.circleCompleted;
              textStyle = styles.circleTextCompleted;
            }

            return (
              <View key={i} style={styles.dayColumn}>
                <View style={[styles.circle, circleStyle]}>
                  <Text style={[styles.circleText, textStyle]}>{letter}</Text>
                </View>
                <Text style={[styles.dayLabel, labelStyle]}>
                  {isToday ? 'hj' : letter.toLowerCase()}
                </Text>
              </View>
            );
          })}
        </View>

        {/* 3. Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Consumo de hoje</Text>
            <Text style={styles.progressPercent}>{percent}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${percent}%` }]} />
          </View>
          <View style={styles.progressFooter}>
            <Text style={styles.progressStats}>{totalL} L bebidos</Text>
            <Text style={styles.progressStats}>meta: {goalL} L</Text>
          </View>
        </View>

        {/* Recent entries */}
        {todayEntries.length > 0 && (
          <View style={[styles.section, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>Últimas adições</Text>
            {todayEntries.slice(0, 3).map(entry => {
              const cfg = DRINK_CONFIG[entry.type];
              return (
                <View key={entry.id} style={[styles.entryRow, { borderColor: C.divider }]}>
                  <Text style={styles.entryIcon}>{cfg.icon}</Text>
                  <Text style={[styles.entryLabel, { color: C.textPrimary }]}>{cfg.label}</Text>
                  <Text style={[styles.entryAmount, { color: C.primary }]}>{entry.amount} ml</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Add button */}
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: C.primary, shadowColor: C.primary }]}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.addBtnText}>+ Registrar bebida</Text>
        </TouchableOpacity>

        {/* 4. Alert Card */}
        <View style={styles.alertCard}>
          {todayGoalPercent >= 1 ? (
            <Text style={styles.alertText}>🎉 Streak mantido hoje!</Text>
          ) : (
            <Text style={styles.alertText}>
              💧 Beba mais {profile.dailyGoal - todayTotal}ml para manter o streak!
            </Text>
          )}
        </View>

      </ScrollView>

      {/* Add drink modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: C.bgCard }]} onPress={() => {}}>
            <View style={[styles.modalHandle, { backgroundColor: C.border }]} />
            <Text style={[styles.modalTitle, { color: C.textPrimary }]}>Registrar bebida</Text>

            {/* Next reminder shown inside modal */}
            <View style={[styles.nextReminder, { 
              backgroundColor: darkMode ? C.bgOverlay : C.primaryLight, 
              borderColor: C.primary + '40',
              marginBottom: SPACE.lg 
            }]}>
              <Text style={{ fontSize: 18 }}>⏰</Text>
              <Text style={[styles.nextReminderText, { color: C.textPrimary }]}>
                Próximo lembrete: <Text style={{ color: darkMode ? C.primary : '#000000', fontWeight: '900' }}>{nextReminder}</Text>
              </Text>
            </View>

            {/* Drink type selector */}
            <View style={styles.drinkRow}>
              {(Object.entries(DRINK_CONFIG) as [DrinkType, typeof DRINK_CONFIG['water']][]).map(([key, cfg]) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.drinkChip, {
                    backgroundColor: selectedDrink === key ? cfg.color + '22' : C.bgCardSecondary,
                    borderColor: selectedDrink === key ? cfg.color : C.border,
                    borderWidth: 1.5,
                  }]}
                  onPress={() => setSelectedDrink(key)}
                >
                  <Text style={{ fontSize: 22 }}>{cfg.icon}</Text>
                  <Text style={[styles.drinkChipLabel, { color: selectedDrink === key ? cfg.color : C.textSecondary }]}>
                    {cfg.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Amount selector */}
            <Text style={[styles.modalSubtitle, { color: C.textSecondary }]}>Quantidade (ml)</Text>
            <View style={styles.amountsGrid}>
              {AMOUNTS.map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.amountBtn, { backgroundColor: C.bgCardSecondary, borderColor: C.border }]}
                  onPress={() => handleAddDrink(amt)}
                >
                  <Text style={[styles.amountBtnText, { color: C.textPrimary }]}>{amt} ml</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: C.border }]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.cancelBtnText, { color: C.textSecondary }]}>Cancelar</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACE.md, paddingBottom: SPACE.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.lg },
  title: { fontSize: 28, fontWeight: '800' },
  dateText: { fontSize: FONT.sm, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, overflow: 'hidden' },
  avatarCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: 42, height: 42 },
  avatarText: { color: '#fff', fontSize: FONT.md, fontWeight: '800' },

  // 1. Streak Banner
  streakBanner: {
    backgroundColor: '#1a3a1a',
    borderColor: '#2a5a2a',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACE.md,
  },
  streakEmoji: { fontSize: 32, marginRight: 12 },
  streakInfo: { flex: 1 },
  streakNumber: { color: '#4CAF50', fontSize: 32, fontWeight: 'bold', lineHeight: 34 },
  streakLabel: { color: '#4CAF50', fontSize: 11, fontWeight: '600' },
  streakRecord: { color: '#555', fontSize: 10, marginTop: 2 },

  // 2. Weekly Circles
  weekContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACE.xl,
    paddingHorizontal: 4,
  },
  dayColumn: { alignItems: 'center' },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  circleCompleted: { backgroundColor: '#4CAF50' },
  circleToday: { backgroundColor: '#2196F3' },
  circleMissed: { backgroundColor: '#2d2d2d', borderWidth: 1, borderColor: '#333' },
  circleText: { fontSize: 12, fontWeight: 'bold' },
  circleTextCompleted: { color: '#fff' },
  circleTextToday: { color: '#fff' },
  circleTextMissed: { color: '#555' },
  dayLabel: { fontSize: 8, color: '#555', textTransform: 'lowercase' },
  dayLabelToday: { color: '#2196F3', fontWeight: 'bold' },

  // 3. Progress Card
  progressCard: {
    backgroundColor: 'transparent',
    marginBottom: SPACE.xl,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progressTitle: { color: '#d4d4d4', fontSize: 14, fontWeight: '500' },
  progressPercent: { color: '#2196F3', fontSize: 14, fontWeight: 'bold' },
  progressBarBg: { height: 4, backgroundColor: '#2d2d2d', borderRadius: 2, overflow: 'hidden', marginBottom: 8 },
  progressBarFill: { height: '100%', backgroundColor: '#2196F3' },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  progressStats: { color: '#555', fontSize: 12 },

  section: { borderRadius: RADIUS.md, padding: SPACE.md, marginBottom: SPACE.lg, borderWidth: 1 },
  sectionTitle: { fontSize: FONT.sm, fontWeight: '600', marginBottom: SPACE.sm },
  entryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1 },
  entryIcon: { fontSize: 20, marginRight: SPACE.sm },
  entryLabel: { flex: 1, fontSize: FONT.base, fontWeight: '500' },
  entryAmount: { fontSize: FONT.base, fontWeight: '700' },

  addBtn: {
    borderRadius: RADIUS.full, padding: 16, alignItems: 'center',
    marginBottom: SPACE.xl,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  addBtnText: { color: '#fff', fontSize: FONT.md, fontWeight: '700' },

  // 4. Alert Card
  alertCard: {
    backgroundColor: '#1a3a1a',
    borderColor: '#2a5a2a',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: { color: '#4CAF50', fontSize: 13, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACE.lg, paddingBottom: 36 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: SPACE.md },
  modalTitle: { fontSize: FONT.lg, fontWeight: '800', marginBottom: SPACE.md },
  drinkRow: { flexDirection: 'row', gap: 10, marginBottom: SPACE.md },
  drinkChip: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: RADIUS.md, gap: 4,
  },
  drinkChipLabel: { fontSize: FONT.xs, fontWeight: '600' },
  modalSubtitle: { fontSize: FONT.sm, fontWeight: '600', marginBottom: SPACE.sm },
  amountsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACE.md },
  amountBtn: {
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: RADIUS.md, borderWidth: 1,
  },
  amountBtnText: { fontSize: FONT.base, fontWeight: '600' },
  cancelBtn: { borderWidth: 1, borderRadius: RADIUS.full, padding: 14, alignItems: 'center' },
  cancelBtnText: { fontSize: FONT.base, fontWeight: '600' },

  // Achievement Popup Styles
  achievementPopup: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 80,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 9999,
    gap: 15,
    shadowColor: '#2196F3',
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  popupIcon: { fontSize: 32 },
  popupTitle: { color: '#2196F3', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  popupName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  nextReminder: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.sm,
    borderRadius: RADIUS.md, padding: SPACE.md, marginBottom: SPACE.md, borderWidth: 1,
  },
  nextReminderText: { fontSize: FONT.sm, fontWeight: '500' },
});
