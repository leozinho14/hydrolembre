import { FONT, getColors, RADIUS, SPACE } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { auth } from '@/utils/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Alert,
    Animated,
    KeyboardAvoidingView,
    Platform, ScrollView,
    StatusBar, StyleSheet, Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function WelcomeScreen() {
  const router = useRouter();
  const { darkMode, profile, setProfile, setIsNewUser } = useApp();
  const C = getColors(darkMode);

  // Animation values
  const dropScale = useRef(new Animated.Value(0)).current;
  const dropOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(1)).current;

  // Auth form state
  const [showForm, setShowForm] = useState(false); // false = tela inicial, true = form de login
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [weight, setWeight] = useState('');
  const [activity, setActivity] = useState('Moderado');
  const [loading, setLoading] = useState(false);
  const [isFocusedName, setIsFocusedName] = useState(false);
  const [isFocusedEmail, setIsFocusedEmail] = useState(false);
  const [isFocusedPassword, setIsFocusedPassword] = useState(false);
  const [isFocusedWeight, setIsFocusedWeight] = useState(false);

  const messages = [
    "Beba água, cuide-se.",
    "Hidrate o seu corpo.",
    "Mais saúde a cada gole.",
    "Sinta-se melhor hoje.",
    "Água é vida!"
  ];
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(dropScale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
        Animated.timing(dropOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.timing(textOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(btnOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(ripple, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(ripple, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();

    const interval = setInterval(() => {
      Animated.timing(taglineOpacity, { toValue: 0, duration: 500, useNativeDriver: true }).start(() => {
        setMsgIndex((prev) => (prev + 1) % messages.length);
        Animated.timing(taglineOpacity, { toValue: 1, duration: 500, useNativeDriver: true }).start();
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.4, 0.1, 0] });

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Atenção', 'Por favor, preencha todos os campos.');
      return;
    }
    if (!isLogin && !name) {
      Alert.alert('Atenção', 'Por favor, digite seu nome.');
      return;
    }
    if (!isLogin) {
      const parsedWeight = parseFloat(weight.replace(',', '.'));
      if (isNaN(parsedWeight) || parsedWeight <= 0) {
        Alert.alert('Atenção', 'Por favor, informe seu peso para calcular a meta diária.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        await auth().signInWithEmailAndPassword(email.trim(), password);
        router.replace('/(tabs)' as any);
      } else {
        await auth().createUserWithEmailAndPassword(email.trim(), password);
        const user = auth().currentUser;
        if (user) {
          await user.updateProfile({ displayName: name.trim() });
        }

        const parsedWeight = parseFloat(weight.replace(',', '.'));
        if (!isNaN(parsedWeight) && parsedWeight > 0) {
          const factor = activity === 'Sedentário' ? 30 : activity === 'Moderado' ? 35 : 40;
          const dailyGoal = Math.round(parsedWeight * factor);
          setProfile({
            ...profile,
            name: name.trim(),
            email: email.trim(),
            weight: parsedWeight,
            dailyGoal,
          });
          await Promise.all([
            AsyncStorage.setItem('@hydro:peso', parsedWeight.toString()),
            AsyncStorage.setItem('@hydro:atividade', activity),
          ]);
        }

        setIsNewUser(true);
        router.replace('/setup-profile' as any);
      }
    } catch (error: any) {
      let msg = 'Ocorreu um erro. Tente novamente.';
      switch (error.code) {
        case 'auth/invalid-email': msg = 'E-mail inválido.'; break;
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential': msg = 'E-mail ou senha incorretos.'; break;
        case 'auth/email-already-in-use': msg = 'Este e-mail já está em uso.'; break;
        case 'auth/weak-password': msg = 'A senha deve ter pelo menos 6 caracteres.'; break;
      }
      Alert.alert('Erro', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await auth().signInWithGoogle();
      const user = auth().currentUser;
      if (user) {
        const metadata = user.metadata;
        if (metadata && metadata.creationTime && metadata.lastSignInTime) {
          const creationTime = new Date(metadata.creationTime).getTime();
          const lastSignInTime = new Date(metadata.lastSignInTime).getTime();
          if (lastSignInTime - creationTime < 5000) {
            setIsNewUser(true);
            router.replace('/setup-profile' as any);
            return;
          }
        }
      }
      router.replace('/(tabs)' as any);
    } catch (error: any) {
      if (error.code !== 'ASYNC_OP_IN_PROGRESS' && error.message !== 'Sign in cancelled') {
        Alert.alert('Google', 'Não foi possível realizar o login com o Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ─── Tela inicial (Boas-vindas) ───────────────────────────────────────────────
  if (!showForm) {
    return (
      <LinearGradient
        colors={darkMode ? ['#0A1A28', '#0D2B45', '#0A1A28'] : ['#E8F7FF', '#BDEAFF', '#E8F7FF']}
        style={styles.container}
      >
        <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

        <View style={styles.dropContainer}>
          <Animated.View style={[
            styles.ripple,
            { borderColor: C.primary, transform: [{ scale: rippleScale }], opacity: rippleOpacity }
          ]} />
          <Animated.View style={[styles.dropWrapper, { transform: [{ scale: dropScale }], opacity: dropOpacity }]}>
            <View style={[styles.dropBg, { backgroundColor: C.primary + '22', borderColor: C.primary + '44' }]}>
              <Text style={styles.dropEmoji}>💧</Text>
            </View>
          </Animated.View>
        </View>

        <Animated.View style={{ opacity: textOpacity, alignItems: 'center' }}>
          <Text style={[styles.appName, { color: C.primary }]}>HydroLembre</Text>
          <Animated.Text style={[styles.tagline, { color: C.textSecondary, opacity: taglineOpacity }]}>
            {messages[msgIndex]}
          </Animated.Text>
          <Text style={[styles.tagline2, { color: C.textMuted }]}>Simples assim.</Text>
          <View style={styles.dots}>
            <View style={[styles.dot, styles.dotActive, { backgroundColor: C.primary }]} />
            <View style={[styles.dot, { backgroundColor: C.border }]} />
            <View style={[styles.dot, { backgroundColor: C.border }]} />
          </View>
        </Animated.View>

        <Animated.View style={[styles.btns, { opacity: btnOpacity }]}>
          {/* Botão principal: Criar conta */}
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: C.primary }]}
            onPress={() => { setIsLogin(false); setShowForm(true); }}
            activeOpacity={0.85}
          >
            <Text style={styles.btnPrimaryText}>Criar conta</Text>
          </TouchableOpacity>

          {/* Botão secundário: Já tenho conta */}
          <TouchableOpacity
            style={[styles.btnOutline, { borderColor: C.primary }]}
            onPress={() => { setIsLogin(true); setShowForm(true); }}
            activeOpacity={0.8}
          >
            <Text style={[styles.btnOutlineText, { color: C.primary }]}>Já tenho conta — Entrar</Text>
          </TouchableOpacity>

          {/* Botão Google */}
          <TouchableOpacity
            style={[styles.btnGoogle, { backgroundColor: darkMode ? '#0D1E2E' : '#FFF', borderColor: C.border }]}
            onPress={handleGoogleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={C.primary} size="small" />
            ) : (
              <>
                <View style={styles.googleIconCircle}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={[styles.btnGoogleText, { color: C.textPrimary }]}>Continuar com o Google</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    );
  }

  // ─── Formulário de Login / Cadastro ───────────────────────────────────────────
  return (
    <LinearGradient
      colors={darkMode ? ['#0A1A28', '#0D2B45', '#0A1A28'] : ['#E8F7FF', '#BDEAFF', '#E8F7FF']}
      style={styles.container}
    >
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, width: '100%' }}
      >
        <ScrollView
          contentContainerStyle={styles.formScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Voltar */}
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: C.bgCard }]}
            onPress={() => setShowForm(false)}
            activeOpacity={0.7}
          >
            <Text style={[styles.backBtnText, { color: C.textPrimary }]}>← Voltar</Text>
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.formLogoContainer}>
            <View style={[styles.formLogoBg, { backgroundColor: C.primary + '15', borderColor: C.primary + '30' }]}>
              <Text style={styles.formLogoEmoji}>💧</Text>
            </View>
            <Text style={[styles.formTitle, { color: C.textPrimary }]}>
              {isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta'}
            </Text>
            <Text style={[styles.formSubtitle, { color: C.textSecondary }]}>
              {isLogin ? 'Acesse sua conta para continuar.' : 'Preencha seus dados para começar.'}
            </Text>
          </View>

          {/* Card */}
          <View style={[styles.formCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            {!isLogin && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: C.textSecondary }]}>Nome</Text>
                  <TextInput
                    style={[styles.input, {
                      color: C.textPrimary,
                      borderColor: isFocusedName ? C.primary : C.border,
                      backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                    }]}
                    placeholder="Como devemos te chamar?"
                    placeholderTextColor={C.textMuted}
                    autoCapitalize="words"
                    value={name}
                    onChangeText={setName}
                    onFocus={() => setIsFocusedName(true)}
                    onBlur={() => setIsFocusedName(false)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: C.textSecondary }]}>Peso (kg)</Text>
                  <TextInput
                    style={[styles.input, {
                      color: C.textPrimary,
                      borderColor: isFocusedWeight ? C.primary : C.border,
                      backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                    }]}
                    placeholder="Ex: 62"
                    placeholderTextColor={C.textMuted}
                    keyboardType="numeric"
                    value={weight}
                    onChangeText={setWeight}
                    onFocus={() => setIsFocusedWeight(true)}
                    onBlur={() => setIsFocusedWeight(false)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: C.textSecondary }]}>Nível de atividade</Text>
                  <View style={styles.activityRow}>
                    {['Sedentário', 'Moderado', 'Intenso'].map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.activityBtn,
                          {
                            backgroundColor: activity === level ? C.primary : C.bgCard,
                            borderColor: activity === level ? C.primary : C.border,
                          },
                        ]}
                        onPress={() => setActivity(level)}
                      >
                        <Text style={[styles.activityBtnText, { color: activity === level ? '#fff' : C.textSecondary }]}>
                          {level}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: C.textSecondary }]}>E-mail</Text>
              <TextInput
                style={[styles.input, {
                  color: C.textPrimary,
                  borderColor: isFocusedEmail ? C.primary : C.border,
                  backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                }]}
                placeholder="seu-email@email.com"
                placeholderTextColor={C.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setIsFocusedEmail(true)}
                onBlur={() => setIsFocusedEmail(false)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: C.textSecondary }]}>Senha</Text>
              <TextInput
                style={[styles.input, {
                  color: C.textPrimary,
                  borderColor: isFocusedPassword ? C.primary : C.border,
                  backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                }]}
                placeholder="Sua senha secreta"
                placeholderTextColor={C.textMuted}
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setIsFocusedPassword(true)}
                onBlur={() => setIsFocusedPassword(false)}
              />
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { backgroundColor: C.primary, marginTop: SPACE.sm }]}
              onPress={handleAuth}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.btnPrimaryText}>{isLogin ? 'Entrar' : 'Cadastrar'}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
              <Text style={[styles.dividerLabel, { color: C.textMuted }]}>ou</Text>
              <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
            </View>

            <TouchableOpacity
              style={[styles.btnGoogle, { backgroundColor: darkMode ? '#0D1E2E' : '#FFF', borderColor: C.border }]}
              onPress={handleGoogleSignIn}
              disabled={loading}
              activeOpacity={0.85}
            >
              <View style={styles.googleIconCircle}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={[styles.btnGoogleText, { color: C.textPrimary }]}>Continuar com o Google</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formFooter}>
            <Text style={[styles.footerText, { color: C.textSecondary }]}>
              {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}
            </Text>
            <TouchableOpacity onPress={() => setIsLogin(!isLogin)} activeOpacity={0.7}>
              <Text style={[styles.footerLink, { color: C.primary }]}>
                {isLogin ? ' Criar conta' : ' Entrar'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACE.xl },

  // Landing
  dropContainer: { alignItems: 'center', justifyContent: 'center', marginBottom: SPACE.xl, height: 180 },
  ripple: { position: 'absolute', width: 130, height: 130, borderRadius: 65, borderWidth: 2 },
  dropWrapper: {},
  dropBg: { width: 130, height: 130, borderRadius: 65, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  dropEmoji: { fontSize: 64 },
  appName: { fontSize: FONT.xxl, fontWeight: '800', letterSpacing: -0.5, marginBottom: SPACE.xs },
  tagline: { fontSize: FONT.base, fontWeight: '500', marginBottom: 2, textAlign: 'center', height: 24 },
  tagline2: { fontSize: FONT.sm },
  dots: { flexDirection: 'row', gap: 6, marginTop: SPACE.lg },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 22 },
  btns: { position: 'absolute', bottom: 52, width: '100%', alignItems: 'center', gap: SPACE.sm },
  btnPrimary: {
    width: '100%', paddingVertical: 16, borderRadius: RADIUS.full, alignItems: 'center',
    shadowColor: '#2DBEFF', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  btnPrimaryText: { color: '#fff', fontSize: FONT.md, fontWeight: '700' },
  btnOutline: {
    width: '100%', paddingVertical: 14, borderRadius: RADIUS.full,
    alignItems: 'center', borderWidth: 1.5,
  },
  btnOutlineText: { fontSize: FONT.md, fontWeight: '700' },
  btnGoogle: {
    flexDirection: 'row', width: '100%', paddingVertical: 14, borderRadius: RADIUS.full,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  googleIconCircle: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#EA4335',
    alignItems: 'center', justifyContent: 'center', marginRight: SPACE.sm,
  },
  googleG: { color: '#FFF', fontSize: FONT.sm, fontWeight: '800' },
  btnGoogleText: { fontSize: FONT.base, fontWeight: '700' },

  // Form
  formScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: SPACE.xl },
  backBtn: {
    position: 'absolute', top: 50, left: 10, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  backBtnText: { fontSize: FONT.sm, fontWeight: '700' },
  formLogoContainer: { alignItems: 'center', marginBottom: SPACE.xl, marginTop: 80, width: '100%' },
  formLogoBg: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: SPACE.md },
  formLogoEmoji: { fontSize: 38 },
  formTitle: { fontSize: FONT.xl, fontWeight: '800', textAlign: 'center', marginBottom: SPACE.xs },
  formSubtitle: { fontSize: FONT.base, textAlign: 'center', paddingHorizontal: SPACE.md },
  formCard: { width: '100%', borderRadius: RADIUS.lg, padding: SPACE.lg, borderWidth: 1, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  inputGroup: { marginBottom: SPACE.md },
  label: { fontSize: FONT.sm, fontWeight: '600', marginBottom: SPACE.xs },
  input: { borderWidth: 1.5, borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: 12, fontSize: FONT.base },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACE.md },
  dividerLine: { flex: 1, height: 1.5 },
  dividerLabel: { marginHorizontal: SPACE.md, fontSize: FONT.sm, fontWeight: '600' },
  formFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: SPACE.xl, marginBottom: 20 },
  footerText: { fontSize: FONT.base },
  footerLink: { fontSize: FONT.base, fontWeight: '700' },
  activityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  activityBtn: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
  },
  activityBtnText: { fontSize: FONT.sm, fontWeight: '700' },
});
