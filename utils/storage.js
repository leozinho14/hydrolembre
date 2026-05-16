import AsyncStorage from '@react-native-async-storage/async-storage';

export const salvarConquistas = async (conquistas) => {
  try {
    await AsyncStorage.setItem('@hydro:conquistas', JSON.stringify(conquistas));
  } catch (e) {
    console.error('Erro ao salvar conquistas:', e);
  }
};

export const carregarConquistas = async () => {
  try {
    const data = await AsyncStorage.getItem('@hydro:conquistas');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Erro ao carregar conquistas:', e);
    return [];
  }
};

export const salvarStreak = async (streak) => {
  try {
    await AsyncStorage.setItem('@hydro:streak', streak.toString());
  } catch (e) {
    console.error('Erro ao salvar streak:', e);
  }
};

export const carregarStreak = async () => {
  try {
    const data = await AsyncStorage.getItem('@hydro:streak');
    return data ? parseInt(data, 10) : 0;
  } catch (e) {
    console.error('Erro ao carregar streak:', e);
    return 0;
  }
};

export const salvarRecorde = async (recorde) => {
  try {
    await AsyncStorage.setItem('@hydro:recorde', recorde.toString());
  } catch (e) {
    console.error('Erro ao salvar recorde:', e);
  }
};

export const carregarRecorde = async () => {
  try {
    const data = await AsyncStorage.getItem('@hydro:recorde');
    return data ? parseInt(data, 10) : 0;
  } catch (e) {
    console.error('Erro ao carregar recorde:', e);
    return 0;
  }
};

export const salvarDiasSemana = async (dias) => {
  try {
    await AsyncStorage.setItem('@hydro:dias_semana', JSON.stringify(dias));
  } catch (e) {
    console.error('Erro ao salvar dias da semana:', e);
  }
};

export const carregarDiasSemana = async () => {
  try {
    const data = await AsyncStorage.getItem('@hydro:dias_semana');
    return data ? JSON.parse(data) : [false, false, false, false, false, false, false];
  } catch (e) {
    console.error('Erro ao carregar dias da semana:', e);
    return [false, false, false, false, false, false, false];
  }
};

export const salvarUltimaDataMeta = async (data) => {
  try {
    await AsyncStorage.setItem('@hydro:ultima_meta', data);
  } catch (e) {
    console.error('Erro ao salvar última data da meta:', e);
  }
};

export const carregarUltimaDataMeta = async () => {
  try {
    return await AsyncStorage.getItem('@hydro:ultima_meta');
  } catch (e) {
    console.error('Erro ao carregar última data da meta:', e);
    return null;
  }
};
