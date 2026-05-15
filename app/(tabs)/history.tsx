import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { getColors, FONT, SPACE, RADIUS, DRINK_CONFIG } from '@/constants/theme';

const DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// Generate mock week data with entries
function getMockWeekData(dailyGoal: number, todayEntries: any[]) {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    const isToday = i === 6;
    
    // Mock entries for past days to simulate real history
    const mockEntries = [
      { id: `m1-${i}`, type: 'water' as const, amount: 250, time: '08:30' },
      { id: `m2-${i}`, type: 'water' as const, amount: 300, time: '11:15' },
      { id: `m3-${i}`, type: 'coffee' as const, amount: 200, time: '15:40' },
    ];

    const actualTodayEntries = todayEntries.map(e => ({ 
      ...e, 
      time: new Date(e.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) 
    }));

    const entries = isToday ? actualTodayEntries : mockEntries;
    const totalMl = isToday 
      ? todayEntries.reduce((s, e) => s + e.amount, 0) 
      : Math.floor(Math.random() * (dailyGoal * 0.5)) + (dailyGoal * 0.6); // Random around 60-110% of goal

    return { 
      day: DAYS[d.getDay()], 
      fullDate: d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }),
      ml: totalMl, 
      goal: dailyGoal,
      entries,
      isToday
    };
  });
}

export default function HistoryScreen() {
  const { profile, todayEntries, darkMode } = useApp();
  const C = getColors(darkMode);

  const weekData = useMemo(() => getMockWeekData(profile.dailyGoal, todayEntries), [profile.dailyGoal, todayEntries]);
  const maxMl = Math.max(...weekData.map(d => d.ml));

  const [selectedIdx, setSelectedIdx] = useState(6); // Default to today
  const selectedDay = weekData[selectedIdx];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <Text style={[styles.screenTitle, { color: C.textPrimary }]}>Histórico semanal</Text>

        {/* Bar chart */}
        <View style={[styles.chartCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
          <View style={styles.chartBars}>
            {weekData.map((d, i) => {
              const heightPct = maxMl > 0 ? d.ml / maxMl : 0;
              const isSelected = selectedIdx === i;
              const isToday = i === 6;
              
              const barColor = d.ml >= d.goal ? C.primary : (isToday ? C.primary : C.primaryLight);
              const labelColor = isSelected ? C.primary : C.textMuted;
              
              return (
                <TouchableOpacity 
                  key={i} 
                  style={styles.barCol} 
                  activeOpacity={0.7}
                  onPress={() => setSelectedIdx(i)}
                >
                  <View style={styles.barWrapper}>
                    <View style={[
                      styles.barFill,
                      {
                        height: `${Math.max(heightPct * 100, 6)}%`,
                        backgroundColor: barColor,
                        opacity: isSelected ? 1 : 0.6,
                        borderColor: isSelected ? C.primary : 'transparent',
                        borderWidth: isSelected ? 2 : 0,
                      }
                    ]} />
                  </View>
                  <Text style={[
                    styles.barDay, 
                    { 
                      color: labelColor, 
                      fontWeight: isSelected ? '900' : '500',
                      fontSize: isSelected ? 12 : 11
                    }
                  ]}>
                    {d.day}
                  </Text>
                  {isSelected && <View style={[styles.activeDot, { backgroundColor: C.primary }]} />}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legend */}
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: C.primary }]} />
            <Text style={[styles.legendText, { color: C.textMuted }]}>Meta atingida</Text>
            <View style={[styles.legendDot, { backgroundColor: C.primaryLight, borderWidth: 1, borderColor: C.border }]} />
            <Text style={[styles.legendText, { color: C.textMuted }]}>Abaixo da meta</Text>
          </View>
        </View>

        {/* Selected day summary */}
        <View style={[styles.selectionHeader, { borderBottomColor: C.divider }]}>
          <Text style={[styles.selectionTitle, { color: C.textPrimary }]}>
            {selectedDay.isToday ? 'Hoje' : selectedDay.fullDate}
          </Text>
          <View style={[styles.selectionBadge, { backgroundColor: selectedDay.ml >= selectedDay.goal ? C.success + '22' : C.primary + '15' }]}>
            <Text style={[styles.selectionBadgeText, { color: selectedDay.ml >= selectedDay.goal ? C.success : C.primary }]}>
              {(selectedDay.ml / 1000).toFixed(1)}L / {(selectedDay.goal / 1000).toFixed(1)}L
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { label: 'Consumo', value: `${selectedDay.ml} ml`, icon: '💧' },
            { label: 'Meta', value: `${Math.round((selectedDay.ml / selectedDay.goal) * 100)}%`, icon: '🎯' },
            { label: 'Status', value: selectedDay.ml >= selectedDay.goal ? 'Meta ok' : 'Pendente', icon: selectedDay.ml >= selectedDay.goal ? '✅' : '⏳' },
          ].map((s, i) => (
            <View key={i} style={[styles.statCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
              <Text style={{ fontSize: 20 }}>{s.icon}</Text>
              <Text style={[styles.statValue, { color: darkMode ? C.primary : '#000000' }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: C.textMuted }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Log */}
        <Text style={[styles.logTitle, { color: C.textPrimary }]}>
          REGISTRO DE {selectedDay.day.toUpperCase()}
        </Text>
        <View style={[styles.logCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
          {selectedDay.entries.map((entry, i) => {
            const cfg = DRINK_CONFIG[entry.type];
            return (
              <View key={entry.id} style={[styles.logRow, { borderColor: C.divider }]}>
                <View style={[styles.logIconWrap, { backgroundColor: cfg.color + '22' }]}>
                  <Text style={{ fontSize: 20 }}>{cfg.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.logType, { color: C.textPrimary }]}>{cfg.label}</Text>
                  <Text style={[styles.logTime, { color: C.textSecondary }]}>{entry.time}</Text>
                </View>
                <Text style={[styles.logAmount, { color: darkMode ? C.primary : '#000000' }]}>{entry.amount} ml</Text>
              </View>
            );
          })}
          {selectedDay.entries.length === 0 && (
            <Text style={[styles.emptyText, { color: C.textMuted }]}>
              Nenhuma entrada registrada para este dia.
            </Text>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACE.md, paddingBottom: SPACE.xxl },
  screenTitle: { fontSize: FONT.xl, fontWeight: '800', marginBottom: SPACE.md },

  chartCard: { borderRadius: RADIUS.lg, padding: SPACE.md, marginBottom: SPACE.lg, borderWidth: 1 },
  chartBars: { flexDirection: 'row', gap: 6, height: 160, alignItems: 'flex-end', marginBottom: SPACE.sm },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrapper: { flex: 1, width: '90%', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 8, minHeight: 6 },
  barDay: { fontSize: FONT.xs, textAlign: 'center', marginTop: 4 },
  activeDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: FONT.xs, fontWeight: '500' },

  selectionHeader: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: SPACE.md, paddingBottom: SPACE.sm, borderBottomWidth: 1 
  },
  selectionTitle: { fontSize: FONT.md, fontWeight: '800' },
  selectionBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm },
  selectionBadgeText: { fontSize: 12, fontWeight: '700' },

  statsRow: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.lg },
  statCard: {
    flex: 1, borderRadius: RADIUS.md, padding: SPACE.sm,
    alignItems: 'center', borderWidth: 1, gap: 2,
  },
  statValue: { fontSize: 14, fontWeight: '800' },
  statLabel: { fontSize: 10, textAlign: 'center', fontWeight: '600' },

  logTitle: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.2, marginBottom: SPACE.sm },
  logCard: { borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1 },
  logRow: { flexDirection: 'row', alignItems: 'center', padding: SPACE.md, borderBottomWidth: 1 },
  logIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: SPACE.sm },
  logType: { fontSize: FONT.base, fontWeight: '600' },
  logTime: { fontSize: FONT.xs, marginTop: 2 },
  logAmount: { fontSize: FONT.base, fontWeight: '700' },
  emptyText: { padding: SPACE.lg, textAlign: 'center', fontSize: FONT.base },
});

