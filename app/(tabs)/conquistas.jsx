import { Dimensions, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONQUISTAS_DATA } from '../../constants/conquistas';
import { FONT, getColors, RADIUS, SPACE } from '../../constants/theme';
import { useApp } from '../../contexts/AppContext';
import { useWater } from '../../hooks/useWater';

const { width } = Dimensions.get('window');
const BADGE_SIZE = Math.min(140, Math.max(104, (width - 64) / 3));

export default function ConquistasScreen() {
  const { conquistas, streak } = useWater();
  const { history, todayTotal, profile, darkMode } = useApp();
  const C = getColors(darkMode);

  const handleShare = async (item) => {
    try {
      const message = item 
        ? `Desbloqueei a conquista "${item.nome}" no HydroLembre! 💧 ${item.icon}`
        : `Já desbloqueei ${conquistas.length} conquistas no HydroLembre! 💧 Mantenha-se hidratado!`;
      
      await Share.share({
        message,
        url: 'https://hydrolembre.com', // Link fictício
        title: 'Minha conquista no HydroLembre',
      });
    } catch (error) {
      console.error(error.message);
    }
  };

  const getProgress = (id) => {
    if (conquistas.includes(id)) return 1;
    switch(id) {
      case 'primeira': return todayTotal > 0 ? 1 : 0;
      case 'sete_dias': return streak / 7;
      case 'meta_10x': {
        const metas = history.filter(h => h.totalMl >= profile.dailyGoal).length + (todayTotal >= profile.dailyGoal ? 1 : 0);
        return metas / 10;
      }
      case 'trinta_dias': return streak / 30;
      case 'madrugador': {
         const dias = history.filter(h => h.entries.some(e => new Date(e.timestamp).getHours() < 8)).length;
         return dias / 10;
      }
      case 'perfeicao': return streak / 35;
      case 'noturno': {
         const dias = history.filter(h => h.entries.some(e => new Date(e.timestamp).getHours() >= 22)).length;
         return dias / 5;
      }
      case 'atleta': return streak / 7;
      case 'lendario': return conquistas.length / 8;
      default: return 0;
    }
  };

  const renderBadge = (item) => {
    const isUnlocked = conquistas.includes(item.id);
    const isFirst = item.id === 'primeira';
    const progress = getProgress(item.id);
    
    let badgeStyle = { backgroundColor: C.bgCard, borderColor: C.border };
    let textStyle = { color: C.textMuted };
    let iconStyle = { opacity: 0.3 };

    if (isUnlocked) {
      badgeStyle = { backgroundColor: '#003366', borderColor: '#00D2FF' };
      textStyle = { color: '#00D2FF' };
      iconStyle = { opacity: 1 };
    }

    return (
      <TouchableOpacity 
        key={item.id} 
        style={styles.gridItem}
        disabled={!isUnlocked}
        onPress={() => handleShare(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.badgeBase, badgeStyle]}>
            <Text style={[styles.badgeIcon, iconStyle]}>{item.icon}</Text>
            <Text style={[styles.badgeName, textStyle]}>{item.nome}</Text>
            {isUnlocked ? (
                <View style={styles.unlockedRow}>
                  <Text style={[styles.unlockedText, textStyle]}>desbloqueada!</Text>
                  <Text style={{ fontSize: 10 }}>📤</Text>
                </View>
            ) : (
                <>
                    <View style={[styles.progressContainer, { backgroundColor: C.divider }]}>
                        <View style={[styles.progressBar, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: C.primary }]} />
                    </View>
                    <Text style={[styles.remainingText, { color: C.textMuted }]}>
                        {Math.floor(Math.min(progress, 1) * item.total)}/{item.total}
                    </Text>
                </>
            )}
        </View>
      </TouchableOpacity>
    );
  };

  const proxConquista = CONQUISTAS_DATA
    .filter(c => !conquistas.includes(c.id))
    .sort((a, b) => getProgress(b.id) - getProgress(a.id))[0];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
            <View>
                <Text style={[styles.title, { color: C.textPrimary }]}>Conquistas</Text>
                <Text style={[styles.counter, { color: C.textMuted }]}>{conquistas.length} de {CONQUISTAS_DATA.length} desbloqueadas</Text>
            </View>
            <TouchableOpacity style={[styles.shareAllBtn, { backgroundColor: C.primary }]} onPress={() => handleShare(null)}>
                <Text style={styles.shareAllBtnText}>Partilhar Progresso</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.gridContainer}>
            {CONQUISTAS_DATA.map(item => renderBadge(item))}
        </View>

        {proxConquista && (
          <View style={[styles.nextCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            <Text style={[styles.nextLabel, { color: C.textMuted }]}>próxima conquista</Text>
            <View style={styles.nextInfo}>
                <Text style={styles.nextIcon}>{proxConquista.icon}</Text>
                <Text style={[styles.nextTitle, { color: C.textPrimary }]}>{proxConquista.nome}</Text>
            </View>
            <Text style={[styles.nextRemaining, { color: C.primary }]}>
                faltam {Math.max(0, proxConquista.total - Math.floor(getProgress(proxConquista.id) * proxConquista.total))} {proxConquista.id === 'meta_10x' ? 'metas' : 'dias'}!
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: SPACE.md, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.lg },
  title: { fontSize: FONT.xl, fontWeight: '800' },
  counter: { fontSize: FONT.sm },
  shareAllBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.full },
  shareAllBtnText: { color: '#fff', fontSize: FONT.xs, fontWeight: '700' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  gridItem: { width: '32%', maxWidth: BADGE_SIZE, minWidth: 104, marginBottom: 12 },
  badgeBase: {
    width: '100%',
    minHeight: BADGE_SIZE * 1.15,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  badgeIcon: { fontSize: 32, marginBottom: 8 },
  badgeName: { fontSize: 11, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  unlockedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  unlockedText: { fontSize: 9, fontWeight: '600' },
  progressContainer: { width: '85%', height: 4, borderRadius: 2, marginTop: 8, overflow: 'hidden' },
  progressBar: { height: '100%' },
  remainingText: { fontSize: 9, marginTop: 6 },
  
  nextCard: {
    borderRadius: RADIUS.lg, padding: SPACE.lg, marginTop: SPACE.lg, alignItems: 'center', borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 3,
  },
  nextLabel: { fontSize: 12, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
  nextInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  nextIcon: { fontSize: 28 },
  nextTitle: { fontSize: FONT.lg, fontWeight: '800' },
  nextRemaining: { fontSize: FONT.base, fontWeight: '700', marginTop: 4 },
});
