import { FONT, getColors, RADIUS, SPACE } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { auth, uploadProfilePhoto } from '@/utils/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ACTIVITY_LEVELS = ['Sedentário', 'Moderado', 'Intenso'];

export default function SetupProfileScreen() {
  const { profile, setProfile, darkMode, setIsNewUser } = useApp();
  const C = getColors(darkMode);
  const router = useRouter();

  // Photo
  const [avatarUri, setAvatarUri] = useState<string | undefined>(profile.avatar);

  // Meta calculation
  const [weight, setWeight] = useState('');
  const [activity, setActivity] = useState('Moderado');
  const [loading, setLoading] = useState(false);
  const [goalSet, setGoalSet] = useState(false);

  React.useEffect(() => {
    const loadSavedData = async () => {
      try {
        const savedWeight = await AsyncStorage.getItem('@hydro:peso');
        const savedActivity = await AsyncStorage.getItem('@hydro:atividade');
        if (savedWeight) setWeight(savedWeight);
        if (savedActivity) setActivity(savedActivity);
      } catch (e) {
        console.warn('Erro ao carregar dados salvos', e);
      }
    };
    loadSavedData();
  }, []);

  const calculateGoal = () => {
    const w = parseFloat(weight);
    if (isNaN(w) || w <= 0) return 0;
    const factor =
      activity === 'Sedentário' ? 30 : activity === 'Moderado' ? 35 : 40;
    return Math.round(w * factor);
  };

  const goalResult = calculateGoal();
  const cupsCount = Math.ceil(goalResult / 250);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permissão necessária',
        'Precisamos de permissão para acessar sua galeria.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleApplyGoal = async () => {
    if (goalResult <= 0) {
      Alert.alert('Erro', 'Insira seu peso para calcular a meta.');
      return;
    }

    setLoading(true);
    try {
      // Salva peso e atividade no AsyncStorage
      await Promise.all([
        AsyncStorage.setItem('@hydro:peso', weight),
        AsyncStorage.setItem('@hydro:atividade', activity),
      ]);

      let photoUrl = avatarUri;
      const user = auth().currentUser;

      // Se tem uma foto e é uma URI local (not a URL do Firebase), faz upload
      if (avatarUri && user && avatarUri.startsWith('file://')) {
        try {
          const uploadedUrl = await uploadProfilePhoto(avatarUri, user.uid);
          if (uploadedUrl) {
            photoUrl = uploadedUrl;
          }
        } catch (uploadError) {
          console.error('Erro ao fazer upload de foto:', uploadError);
          // Continua mesmo se o upload falhar
        }
      }

      // Atualiza o perfil com a meta calculada e a foto
      setProfile({
        ...profile,
        dailyGoal: goalResult,
        weight: parseFloat(weight),
        avatar: photoUrl,
      });

      setGoalSet(true);

      // Aguarda um pouco antes de navegar
      setTimeout(() => {
        setIsNewUser(false);
        router.replace('/(tabs)');
      }, 500);
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      Alert.alert('Erro', 'Falha ao salvar suas configurações.');
      setLoading(false);
    }
  };

  const handleSkipAndContinue = async () => {
    setLoading(true);
    try {
      // Se pular, apenas atualiza a foto (se houver)
      if (avatarUri && avatarUri !== profile.avatar) {
        let photoUrl = avatarUri;
        const user = auth().currentUser;

        // Se é uma URI local, faz upload
        if (user && avatarUri.startsWith('file://')) {
          try {
            const uploadedUrl = await uploadProfilePhoto(avatarUri, user.uid);
            if (uploadedUrl) {
              photoUrl = uploadedUrl;
            }
          } catch (uploadError) {
            console.error('Erro ao fazer upload de foto:', uploadError);
            // Continua mesmo se o upload falhar
          }
        }

        setProfile({
          ...profile,
          avatar: photoUrl,
        });
      }

      setTimeout(() => {
        setIsNewUser(false);
        router.replace('/(tabs)');
      }, 500);
    } catch (error) {
      console.error('Erro:', error);
      Alert.alert('Erro', 'Algo deu errado.');
      setLoading(false);
    }
  };

  if (goalSet || loading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: darkMode ? '#0A1A28' : '#F5FAFE' },
        ]}
      >
        <ActivityIndicator size="large" color="#2DBEFF" />
      </View>
    );
  }

  return (
    <LinearGradient
      colors={
        darkMode
          ? ['#0A1A28', '#0D2B45', '#0A1A28']
          : ['#E8F7FF', '#BDEAFF', '#E8F7FF']
      }
      style={styles.container}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.title, { color: C.textPrimary }]}>
              Bem-vindo!
            </Text>
            <Text style={[styles.subtitle, { color: C.textSecondary }]}>
              Vamos configurar seu perfil
            </Text>

            {/* Seção de Foto de Perfil */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: C.textMuted }]}>
                FOTO DE PERFIL
              </Text>
              <TouchableOpacity
                style={[styles.photoCard, { backgroundColor: C.primary }]}
                onPress={pickImage}
                activeOpacity={0.85}
              >
                <View style={styles.photoPlaceholder}>
                  {avatarUri ? (
                    <Image
                      source={{ uri: avatarUri }}
                      style={styles.photoImage}
                    />
                  ) : (
                    <Text style={styles.photoPlaceholderText}>
                      {profile.name[0].toUpperCase()}
                    </Text>
                  )}
                  <View style={styles.cameraIcon}>
                    <Text style={{ fontSize: 16 }}>📸</Text>
                  </View>
                </View>
                <Text style={styles.photoHint}>
                  Toque para adicionar sua foto
                </Text>
              </TouchableOpacity>
            </View>

            {/* Seção de Calculadora de Meta */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: C.textMuted }]}>
                CALCULAR SUA META DIÁRIA
              </Text>
              <View
                style={[
                  styles.calcCard,
                  { backgroundColor: C.bgCard, borderColor: C.border },
                ]}
              >
                <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>
                  Seu peso (kg)
                </Text>
                <View
                  style={[
                    styles.input,
                    {
                      borderColor: C.divider,
                      backgroundColor: darkMode ? '#1a2f3f' : '#fff',
                    },
                  ]}
                >
                  <TextInput
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="numeric"
                    placeholder="Ex: 62"
                    placeholderTextColor={C.textMuted}
                    style={[styles.inputText, { color: C.textPrimary }]}
                  />
                </View>

                <Text
                  style={[
                    styles.fieldLabel,
                    { color: C.textSecondary, marginTop: SPACE.md },
                  ]}
                >
                  Nível de atividade
                </Text>
                <View style={styles.activityRow}>
                  {ACTIVITY_LEVELS.map((level) => (
                    <TouchableOpacity
                      key={level}
                      onPress={() => setActivity(level)}
                      style={[
                        styles.activityBtn,
                        {
                          backgroundColor:
                            activity === level ? C.primary : C.bgCard,
                          borderColor: C.divider,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.activityBtnText,
                          {
                            color:
                              activity === level ? '#fff' : C.textSecondary,
                          },
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {goalResult > 0 && (
                  <View
                    style={[
                      styles.resultCard,
                      { backgroundColor: darkMode ? '#1a2f3f' : '#E3F2FD' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.resultTitle,
                        { color: C.textMuted, fontSize: 12 },
                      ]}
                    >
                      SUA META DIÁRIA
                    </Text>
                    <Text
                      style={[
                        styles.resultValue,
                        { color: C.primary, fontSize: 36 },
                      ]}
                    >
                      {(goalResult / 1000).toFixed(1)} L
                    </Text>
                    <Text
                      style={[
                        styles.resultCups,
                        { color: C.textSecondary, fontSize: 14 },
                      ]}
                    >
                      {cupsCount} copos de 250ml
                    </Text>
                    <Text
                      style={[
                        styles.formulaText,
                        { color: C.textMuted, fontSize: 11 },
                      ]}
                    >
                      {weight}kg × {activity === 'Sedentário' ? '30' : activity === 'Moderado' ? '35' : '40'}
                      ml = {goalResult}ml
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.mainBtn, { backgroundColor: C.primary }]}
                onPress={handleApplyGoal}
                disabled={loading}
              >
                <Text style={styles.mainBtnText}>
                  {loading ? 'Salvando...' : 'Aplicar Meta e Continuar'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.skipBtn,
                  {
                    borderColor: C.divider,
                    backgroundColor: 'transparent',
                  },
                ]}
                onPress={handleSkipAndContinue}
                disabled={loading}
              >
                <Text style={[styles.skipBtnText, { color: C.textSecondary }]}>
                  Pular por enquanto
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.xl,
  },
  title: {
    fontSize: FONT.xl,
    fontWeight: '700',
    marginTop: SPACE.lg,
    marginBottom: SPACE.xs,
  },
  subtitle: {
    fontSize: FONT.md,
    marginBottom: SPACE.xl,
  },
  section: {
    marginBottom: SPACE.xl,
  },
  sectionTitle: {
    fontSize: FONT.sm,
    fontWeight: '600',
    marginBottom: SPACE.md,
    letterSpacing: 0.5,
  },
  photoCard: {
    borderRadius: RADIUS.lg,
    padding: SPACE.lg,
    alignItems: 'center',
    gap: SPACE.md,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
    overflow: 'hidden',
  },
  photoImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  photoPlaceholderText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 50,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoHint: {
    color: '#fff',
    fontSize: FONT.sm,
    textAlign: 'center',
    fontWeight: '500',
  },
  calcCard: {
    borderRadius: RADIUS.md,
    padding: SPACE.lg,
    borderWidth: 1,
  },
  fieldLabel: {
    fontSize: FONT.sm,
    fontWeight: '600',
    marginBottom: SPACE.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    height: 44,
  },
  inputText: {
    fontSize: FONT.md,
  },
  activityRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    marginTop: SPACE.sm,
  },
  activityBtn: {
    flex: 1,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityBtnText: {
    fontSize: FONT.xs,
    fontWeight: '600',
  },
  resultCard: {
    borderRadius: RADIUS.sm,
    padding: SPACE.md,
    marginTop: SPACE.lg,
    alignItems: 'center',
    gap: SPACE.xs,
  },
  resultTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  resultValue: {
    fontWeight: '700',
  },
  resultCups: {
    fontWeight: '500',
  },
  formulaText: {
    fontStyle: 'italic',
    marginTop: SPACE.xs,
  },
  buttonContainer: {
    gap: SPACE.md,
    marginTop: SPACE.lg,
  },
  mainBtn: {
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBtnText: {
    color: '#fff',
    fontSize: FONT.md,
    fontWeight: '700',
  },
  skipBtn: {
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  skipBtnText: {
    fontSize: FONT.md,
    fontWeight: '600',
  },
});
