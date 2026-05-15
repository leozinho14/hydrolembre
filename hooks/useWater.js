import { useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { salvarConquistas, salvarStreak } from '../utils/storage';

export const useWater = () => {
  const { 
    profile, setProfile, 
    conquistas, setConquistas, 
    streak, setStreak,
    todayEntries, history, todayTotal, todayGoalPercent
  } = useApp();

  const definirMeta = (meta) => {
    setProfile({ ...profile, dailyGoal: meta });
  };

  const verificarConquistas = () => {
    const novas = [...conquistas];
    const check = (id) => novas.includes(id);

    // 1. primeira: registrar 1 copo
    if (!check('primeira') && todayEntries.length >= 1) {
      novas.push('primeira');
    }

    // 2. sete_dias: streak >= 7
    if (!check('sete_dias') && streak >= 7) {
      novas.push('sete_dias');
    }

    // 3. meta_10x: bater meta 10 vezes
    const metasCompletas = history.filter(h => h.totalMl >= profile.dailyGoal).length + (todayTotal >= profile.dailyGoal ? 1 : 0);
    if (!check('meta_10x') && metasCompletas >= 10) {
      novas.push('meta_10x');
    }

    // 4. trinta_dias: streak >= 30
    if (!check('trinta_dias') && streak >= 30) {
      novas.push('trinta_dias');
    }

    // 5. madrugador: beber antes das 8h por 10 dias
    const diasCedo = history.filter(h => h.entries.some(e => {
      const hora = new Date(e.timestamp).getHours();
      return hora < 8;
    })).length;
    if (!check('madrugador') && diasCedo >= 10) {
      novas.push('madrugador');
    }

    // 6. perfeicao: meta 100% por 5 semanas (35 dias)
    if (!check('perfeicao') && streak >= 35) {
      novas.push('perfeicao');
    }

    // 7. noturno: beber após 22h por 5 dias
    const diasTarde = history.filter(h => h.entries.some(e => {
      const hora = new Date(e.timestamp).getHours();
      return hora >= 22;
    })).length;
    if (!check('noturno') && diasTarde >= 5) {
      novas.push('noturno');
    }

    // 8. atleta: meta intenso por 7 dias (ex: meta > 3500ml)
    if (!check('atleta') && streak >= 7 && profile.dailyGoal >= 3000) {
      novas.push('atleta');
    }

    // 9. lendario: todas as outras
    const outras = ['primeira', 'sete_dias', 'meta_10x', 'trinta_dias', 'madrugador', 'perfeicao', 'noturno', 'atleta'];
    if (!check('lendario') && outras.every(id => novas.includes(id))) {
      novas.push('lendario');
    }

    if (novas.length > conquistas.length) {
      setConquistas(novas);
      salvarConquistas(novas);
    }
  };

  useEffect(() => {
    if (todayEntries.length > 0) {
      verificarConquistas();
    }
  }, [todayEntries, streak]);

  return { 
    definirMeta, 
    conquistas, 
    setConquistas,
    streak, 
    setStreak,
    verificarConquistas 
  };
};
