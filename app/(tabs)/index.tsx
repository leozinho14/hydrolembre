import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, FlatList, Pressable, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { useWater } from '@/hooks/useWater';
import { getColors, FONT, SPACE, RADIUS, DRINK_CONFIG, AMOUNTS } from '@/constants/theme';
import { CONQUISTAS_DATA } from '@/constants/conquistas';

const DAYS_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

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
  const { verificarConquistas } = useWater();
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

  const goalL = (profile.dailyGoal / 1000).toFixed(1);
  const totalL = (todayTotal / 1000).toFixed(1);
  const cupsTotal = 10;
  const cupsFilled = Math.round(todayGoalPercent * cupsTotal);
  const percent = Math.round(todayGoalPercent * 100);

  // Next reminder mock
  const nextReminder = '15h00';

  function handleAddDrink(amount: number) {
    addWaterEntry(selectedDrink, amount);
    setModalVisible(false);
  }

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
            <Text style={[styles.greeting, { color: C.textSecondary }]}>
              {getGreeting()}, {profile.name} 🌟
            </Text>
            <Text style={[styles.dateText, { color: C.textMuted }]}>{formatDate()}</Text>
          </View>
          <View style={[styles.avatar, { backgroundColor: C.primary }]}>
            <Text style={styles.avatarText}>{profile.name[0].toUpperCase()}</Text>
          </View>
        </View>

        {/* Consumption Card */}
        <View style={[styles.card, { backgroundColor: C.primary, shadowColor: C.primary }]}>
          <Text style={styles.cardLabel}>CONSUMO DE HOJE</Text>
          <Text style={styles.cardBig}>{totalL} L</Text>
          <Text style={styles.cardMeta}>meta: {goalL}L</Text>

          {/* Progress bar */}
          <View style={styles.barBg}>
            <View style={[styles.barFill, { width: `${percent}%` }]} />
          </View>

          <View style={styles.cardBadge}>
            <Text style={styles.cardBadgeText}>✅ {percent}% concluído</Text>
          </View>
        </View>

        {/* Cups tracker */}
        <View style={[styles.section, { backgroundColor: C.bgCard, borderColor: C.border }]}>
          <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>
            Copos registrados ({cupsFilled} de {cupsTotal})
          </Text>
          <View style={styles.cupsRow}>
            {Array.from({ length: cupsTotal }).map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setModalVisible(true)}
                style={[styles.cup, {
                  backgroundColor: i < cupsFilled ? C.primary : C.primaryLight,
                  borderColor: i < cupsFilled ? C.primaryDark : C.border,
                }]}
              >
                <Text style={{ fontSize: 14 }}>💧</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent entries */}
        {todayEntries.length > 0 && (
          <View style={[styles.section, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>Últimas adições</Text>
            {todayEntries.slice(0, 4).map(entry => {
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

        {/* The next reminder section is now inside the modal as per user request */}

        {/* Add button */}
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: C.primary, shadowColor: C.primary }]}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.addBtnText}>+ Registrar bebida</Text>
        </TouchableOpacity>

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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.md },
  greeting: { fontSize: FONT.lg, fontWeight: '700' },
  dateText: { fontSize: FONT.sm, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: FONT.md, fontWeight: '800' },

  card: {
    borderRadius: RADIUS.lg, padding: SPACE.lg, marginBottom: SPACE.md,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
  },
  cardLabel: { color: 'rgba(255,255,255,0.75)', fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.2, marginBottom: 4 },
  cardBig: { color: '#fff', fontSize: FONT.xxxl, fontWeight: '900', letterSpacing: -1 },
  cardMeta: { color: 'rgba(255,255,255,0.75)', fontSize: FONT.sm, marginBottom: SPACE.md },
  barBg: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)', marginBottom: SPACE.sm },
  barFill: { height: 8, borderRadius: 4, backgroundColor: '#fff' },
  cardBadge: {
    alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.full,
  },
  cardBadgeText: { color: '#fff', fontSize: FONT.sm, fontWeight: '600' },

  section: { borderRadius: RADIUS.md, padding: SPACE.md, marginBottom: SPACE.md, borderWidth: 1 },
  sectionTitle: { fontSize: FONT.sm, fontWeight: '600', marginBottom: SPACE.sm },
  cupsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cup: { width: 42, height: 44, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },

  entryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1 },
  entryIcon: { fontSize: 20, marginRight: SPACE.sm },
  entryLabel: { flex: 1, fontSize: FONT.base, fontWeight: '500' },
  entryAmount: { fontSize: FONT.base, fontWeight: '700' },

  nextReminder: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.sm,
    borderRadius: RADIUS.md, padding: SPACE.md, marginBottom: SPACE.md, borderWidth: 1,
  },
  nextReminderText: { fontSize: FONT.sm, fontWeight: '500' },

  addBtn: {
    borderRadius: RADIUS.full, padding: 16, alignItems: 'center',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  addBtnText: { color: '#fff', fontSize: FONT.md, fontWeight: '700' },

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
});
