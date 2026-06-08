import AsyncStorage from '@react-native-async-storage/async-storage';

const getUserKey = (userId, key) => userId ? `${key}__${userId}` : key;

export const salvarConquistas = async (userId, conquistas) => {
  try {
    await AsyncStorage.setItem(getUserKey(userId, '@hydro:conquistas'), JSON.stringify(conquistas));
  } catch (e) {
    console.error('Erro ao salvar conquistas:', e);
  }
};

export const carregarConquistas = async (userId) => {
  try {
    const data = await AsyncStorage.getItem(getUserKey(userId, '@hydro:conquistas'));
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Erro ao carregar conquistas:', e);
    return [];
  }
};

export const salvarStreak = async (userId, streak) => {
  try {
    await AsyncStorage.setItem(getUserKey(userId, '@hydro:streak'), streak.toString());
  } catch (e) {
    console.error('Erro ao salvar streak:', e);
  }
};

export const carregarStreak = async (userId) => {
  try {
    const data = await AsyncStorage.getItem(getUserKey(userId, '@hydro:streak'));
    return data ? parseInt(data, 10) : 0;
  } catch (e) {
    console.error('Erro ao carregar streak:', e);
    return 0;
  }
};

export const salvarRecorde = async (userId, recorde) => {
  try {
    await AsyncStorage.setItem(getUserKey(userId, '@hydro:recorde'), recorde.toString());
  } catch (e) {
    console.error('Erro ao salvar recorde:', e);
  }
};

export const carregarRecorde = async (userId) => {
  try {
    const data = await AsyncStorage.getItem(getUserKey(userId, '@hydro:recorde'));
    return data ? parseInt(data, 10) : 0;
  } catch (e) {
    console.error('Erro ao carregar recorde:', e);
    return 0;
  }
};

export const salvarDiasSemana = async (userId, dias) => {
  try {
    await AsyncStorage.setItem(getUserKey(userId, '@hydro:dias_semana'), JSON.stringify(dias));
  } catch (e) {
    console.error('Erro ao salvar dias da semana:', e);
  }
};

export const carregarDiasSemana = async (userId) => {
  try {
    const data = await AsyncStorage.getItem(getUserKey(userId, '@hydro:dias_semana'));
    return data ? JSON.parse(data) : [false, false, false, false, false, false, false];
  } catch (e) {
    console.error('Erro ao carregar dias da semana:', e);
    return [false, false, false, false, false, false, false];
  }
};

export const salvarUltimaDataMeta = async (userId, data) => {
  try {
    await AsyncStorage.setItem(getUserKey(userId, '@hydro:ultima_meta'), data);
  } catch (e) {
    console.error('Erro ao salvar última data da meta:', e);
  }
};

export const carregarUltimaDataMeta = async (userId) => {
  try {
    return await AsyncStorage.getItem(getUserKey(userId, '@hydro:ultima_meta'));
  } catch (e) {
    console.error('Erro ao carregar última data da meta:', e);
    return null;
  }
};
