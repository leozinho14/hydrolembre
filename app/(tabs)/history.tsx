import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { getColors, FONT, SPACE, RADIUS, DRINK_CONFIG } from '@/constants/theme';

const DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// Generate mock week data
function getMockWeekData(dailyGoal: number) {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    const isToday = i === 6;
    const ml = isToday
      ? Math.floor(Math.random() * 1200) + 800
      : Math.floor(Math.random() * (dailyGoal * 1.1));
    return { day: DAYS[d.getDay()], ml, goal: dailyGoal };
  });
}

// Mock recent log entries
const MOCK_LOG = [
  { id: '1', type: 'water' as const, amount: 250, time: '09h12' },
  { id: '2', type: 'coffee' as const, amount: 200, time: '09h30' },
  { id: '3', type: 'water' as const, amount: 250, time: '11h45' },
  { id: '4', type: 'tea' as const, amount: 300, time: '13h00' },
];

export default function HistoryScreen() {
  const { profile, todayEntries, todayTotal, darkMode } = useApp();
  const C = getColors(darkMode);

  const weekData = useMemo(() => getMockWeekData(profile.dailyGoal), [profile.dailyGoal]);
  const maxMl = Math.max(...weekData.map(d => d.ml));

  const allEntries = [
    ...todayEntries.map(e => ({ ...e, time: new Date(e.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) })),
    ...MOCK_LOG,
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <Text style={[styles.screenTitle, { color: C.textPrimary }]}>Histórico semanal</Text>

        {/* Bar chart */}
        <View style={[styles.chartCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
          <View style={styles.chartBars}>
            {weekData.map((d, i) => {
              const heightPct = maxMl > 0 ? d.ml / maxMl : 0;
              const isLast = i === 6;
              const barColor = d.ml >= d.goal ? C.primary : (isLast ? C.primary : C.primaryLight);
              const labelColor = isLast ? C.primary : C.textMuted;
              return (
                <View key={i} style={styles.barCol}>
                  <View style={styles.barWrapper}>
                    <View style={[
                      styles.barFill,
                      {
                        height: `${Math.max(heightPct * 100, 6)}%`,
                        backgroundColor: barColor,
                        borderColor: isLast ? C.primary : 'transparent',
                        borderWidth: isLast ? 1 : 0,
                      }
                    ]} />
                  </View>
                  <Text style={[styles.barDay, { color: labelColor, fontWeight: isLast ? '700' : '400' }]}>
                    {d.day}
                  </Text>
                </View>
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

        {/* Weekly summary */}
        <View style={styles.statsRow}>
          {[
            { label: 'Melhor dia', value: `${(maxMl / 1000).toFixed(1)}L`, icon: '🏆' },
            { label: 'Dias atingidos', value: `${weekData.filter(d => d.ml >= d.goal).length}/7`, icon: '✅' },
            { label: 'Média', value: `${(weekData.reduce((s, d) => s + d.ml, 0) / 7000).toFixed(1)}L`, icon: '📊' },
          ].map((s, i) => (
            <View key={i} style={[styles.statCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
              <Text style={{ fontSize: 22 }}>{s.icon}</Text>
              <Text style={[styles.statValue, { color: C.primary }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: C.textMuted }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Log */}
        <Text style={[styles.logTitle, { color: C.textPrimary }]}>REGISTRO DO DIA</Text>
        <View style={[styles.logCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
          {allEntries.slice(0, 8).map((entry, i) => {
            const cfg = DRINK_CONFIG[entry.type];
            return (
              <View key={entry.id + i} style={[styles.logRow, { borderColor: C.divider }]}>
                <View style={[styles.logIconWrap, { backgroundColor: cfg.color + '22' }]}>
                  <Text style={{ fontSize: 20 }}>{cfg.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.logType, { color: C.textPrimary }]}>{cfg.label}</Text>
                  <Text style={[styles.logTime, { color: C.textMuted }]}>{entry.time}</Text>
                </View>
                <Text style={[styles.logAmount, { color: C.primary }]}>{entry.amount} ml</Text>
              </View>
            );
          })}
          {allEntries.length === 0 && (
            <Text style={[styles.emptyText, { color: C.textMuted }]}>
              Nenhuma entrada ainda. Registre seu consumo! 💧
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

  chartCard: { borderRadius: RADIUS.lg, padding: SPACE.md, marginBottom: SPACE.md, borderWidth: 1 },
  chartBars: { flexDirection: 'row', gap: 6, height: 140, alignItems: 'flex-end', marginBottom: SPACE.sm },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrapper: { flex: 1, width: '80%', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 6, minHeight: 6 },
  barDay: { fontSize: FONT.xs, textAlign: 'center' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: FONT.xs },

  statsRow: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.md },
  statCard: {
    flex: 1, borderRadius: RADIUS.md, padding: SPACE.sm,
    alignItems: 'center', borderWidth: 1, gap: 2,
  },
  statValue: { fontSize: FONT.md, fontWeight: '800' },
  statLabel: { fontSize: 10, textAlign: 'center' },

  logTitle: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.2, marginBottom: SPACE.sm },
  logCard: { borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1 },
  logRow: { flexDirection: 'row', alignItems: 'center', padding: SPACE.md, borderBottomWidth: 1 },
  logIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: SPACE.sm },
  logType: { fontSize: FONT.base, fontWeight: '600' },
  logTime: { fontSize: FONT.xs, marginTop: 2 },
  logAmount: { fontSize: FONT.base, fontWeight: '700' },
  emptyText: { padding: SPACE.lg, textAlign: 'center', fontSize: FONT.base },
});
