import { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import {
    carregarDiasSemana,
    carregarRecorde,
    carregarUltimaDataMeta,
    salvarConquistas,
    salvarDiasSemana,
    salvarRecorde,
    salvarStreak,
    salvarUltimaDataMeta
} from '../utils/storage';

export const useWater = () => {
  const { 
    userId,
    profile, setProfile, 
    conquistas, setConquistas, 
    streak, setStreak,
    todayEntries, history, todayTotal, todayGoalPercent
  } = useApp();

  const [recordeStreak, setRecordeStreak] = useState(0);
  const [diasSemana, setDiasSemana] = useState([false, false, false, false, false, false, false]);

  // Carregar dados iniciais
  useEffect(() => {
    const loadStreakData = async () => {
      if (!userId) {
        setRecordeStreak(0);
        setDiasSemana([false, false, false, false, false, false, false]);
        return;
      }

      const rec = await carregarRecorde(userId);
      const dias = await carregarDiasSemana(userId);
      const ultimaData = await carregarUltimaDataMeta(userId);
      
      setRecordeStreak(rec);
      setDiasSemana(dias);

      if (ultimaData) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        const ultima = new Date(ultimaData);
        ultima.setHours(0, 0, 0, 0);
        
        const diffTempo = hoje.getTime() - ultima.getTime();
        const diffDias = Math.floor(diffTempo / (1000 * 60 * 60 * 24));

        if (diffDias > 1) {
          // Perdeu o streak
          setStreak(0);
          salvarStreak(userId, 0);
          // Não reseta automaticamente os dias da semana, já que a lógica de semana
          // pode depender do mesmo usuário atual.
        }
      }
    };
    loadStreakData();
  }, [userId]);

  const definirMeta = (meta) => {
    setProfile({ ...profile, dailyGoal: meta });
  };

  const verificarConquistas = () => {
    if (!userId) return;

    const novas = [...conquistas];
    const check = (id) => novas.includes(id);

    if (!check('primeira') && todayEntries.length >= 1) novas.push('primeira');
    if (!check('sete_dias') && streak >= 7) novas.push('sete_dias');
    
    const metasCompletas = history.filter(h => h.totalMl >= profile.dailyGoal).length + (todayTotal >= profile.dailyGoal ? 1 : 0);
    if (!check('meta_10x') && metasCompletas >= 10) novas.push('meta_10x');
    if (!check('trinta_dias') && streak >= 30) novas.push('trinta_dias');

    const diasCedo = history.filter(h => h.entries.some(e => new Date(e.timestamp).getHours() < 8)).length;
    if (!check('madrugador') && diasCedo >= 10) novas.push('madrugador');
    if (!check('perfeicao') && streak >= 35) novas.push('perfeicao');

    const diasTarde = history.filter(h => h.entries.some(e => new Date(e.timestamp).getHours() >= 22)).length;
    if (!check('noturno') && diasTarde >= 5) novas.push('noturno');
    if (!check('atleta') && streak >= 7 && profile.dailyGoal >= 3000) novas.push('atleta');

    const outras = ['primeira', 'sete_dias', 'meta_10x', 'trinta_dias', 'madrugador', 'perfeicao', 'noturno', 'atleta'];
    if (!check('lendario') && outras.every(id => novas.includes(id))) novas.push('lendario');

    if (novas.length > conquistas.length) {
      setConquistas(novas);
      salvarConquistas(userId, novas);
    }
  };

  // Lógica de atualização de streak e dias da semana
  useEffect(() => {
    const checkGoalMet = async () => {
      if (!userId || todayGoalPercent < 1) return;

      const hoje = new Date();
      const dataHojeStr = hoje.toISOString().split('T')[0];
      const ultimaData = await carregarUltimaDataMeta(userId);

      if (ultimaData !== dataHojeStr) {
        // Bateu a meta hoje pela primeira vez
        const novoStreak = streak + 1;
        setStreak(novoStreak);
        salvarStreak(userId, novoStreak);
        salvarUltimaDataMeta(userId, dataHojeStr);

        if (novoStreak > recordeStreak) {
          setRecordeStreak(novoStreak);
          salvarRecorde(userId, novoStreak);
        }

        const diaAtualSemana = hoje.getDay(); // 0 = Domingo
        const novosDias = [...diasSemana];
        novosDias[diaAtualSemana] = true;
        setDiasSemana(novosDias);
        salvarDiasSemana(userId, novosDias);
      }
    };

    if (todayEntries.length > 0) {
      verificarConquistas();
      checkGoalMet();
    }
  }, [todayTotal, todayGoalPercent, userId, streak, recordeStreak, diasSemana, history, profile.dailyGoal, conquistas]);

  return { 
    definirMeta, 
    conquistas, 
    setConquistas,
    streak, 
    setStreak,
    recordeStreak,
    diasSemana,
    verificarConquistas 
  };
};
