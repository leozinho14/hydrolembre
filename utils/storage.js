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
