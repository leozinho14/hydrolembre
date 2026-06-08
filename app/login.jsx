import { FONT, getColors, RADIUS, SPACE } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { auth } from '@/utils/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function LoginScreen() {
  const router = useRouter();
  const { darkMode, setIsNewUser } = useApp();
  const C = getColors(darkMode);

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [isFocusedName, setIsFocusedName] = useState(false);
  const [isFocusedEmail, setIsFocusedEmail] = useState(false);
  const [isFocusedPassword, setIsFocusedPassword] = useState(false);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Atenção', 'Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (!isLogin && !name) {
      Alert.alert('Atenção', 'Por favor, digite o seu nome para o cadastro.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await auth().signInWithEmailAndPassword(email.trim(), password);
        router.replace('/(tabs)');
      } else {
        await auth().createUserWithEmailAndPassword(email.trim(), password);
        
        // Salva o nome informado no perfil do Firebase Auth
        const user = auth().currentUser;
        if (user) {
          await user.updateProfile({ displayName: name.trim() });
        }

        // Marca como novo usuário e redireciona para setup
        setIsNewUser(true);
        router.replace('/setup-profile');
      }
    } catch (error) {
      console.log('Erro de autenticação:', error);
      let errorMessage = 'Ocorreu um erro. Tente novamente.';
      
      switch (error.code) {
        case 'auth/invalid-email':
          errorMessage = 'O e-mail inserido é inválido.';
          break;
        case 'auth/user-disabled':
          errorMessage = 'Este usuário foi desativado.';
          break;
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          errorMessage = 'E-mail ou senha incorretos.';
          break;
        case 'auth/email-already-in-use':
          errorMessage = 'Este e-mail já está em uso.';
          break;
        case 'auth/weak-password':
          errorMessage = 'A senha deve conter pelo menos 6 caracteres.';
          break;
      }
      
      Alert.alert('Erro', errorMessage);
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
        // Verifica se é novo usuário comparando creation time com last sign-in
        // Se foram criados no mesmo tempo (ou muito próximos), é novo usuário
        const metadata = user.metadata;
        if (metadata && metadata.creationTime && metadata.lastSignInTime) {
          const creationTime = new Date(metadata.creationTime).getTime();
          const lastSignInTime = new Date(metadata.lastSignInTime).getTime();
          const timeDiff = lastSignInTime - creationTime;
          
          // Se a diferença for menor que 5 segundos, considera novo usuário
          if (timeDiff < 5000) {
            setIsNewUser(true);
            router.replace('/setup-profile');
            return;
          }
        }
      }
      
      router.replace('/(tabs)');
    } catch (error) {
      console.log('Erro Google Sign-In:', error);
      // Evita disparar alerta caso o usuário feche a tela de login do Google
      if (error.code !== 'ASYNC_OP_IN_PROGRESS' && error.message !== 'Sign in cancelled') {
        Alert.alert('Google Sign-in', 'Não foi possível realizar o login com o Google.');
      }
    } finally {
      setLoading(false);
    }
  };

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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back Button */}
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: C.bgCard }]}
            onPress={() => router.replace('/welcome')}
            activeOpacity={0.7}
          >
            <Text style={[styles.backButtonText, { color: C.textPrimary }]}>← Voltar</Text>
          </TouchableOpacity>

          {/* Logo/Icon */}
          <View style={styles.logoContainer}>
            <View style={[styles.logoBg, { backgroundColor: C.primary + '15', borderColor: C.primary + '30' }]}>
              <Text style={styles.logoEmoji}>💧</Text>
            </View>
            <Text style={[styles.title, { color: C.textPrimary }]}>
              {isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta'}
            </Text>
            <Text style={[styles.subtitle, { color: C.textSecondary }]}>
              {isLogin 
                ? 'Monitore sua hidratação e mantenha sua saúde em dia.' 
                : 'Comece sua jornada de hidratação hoje mesmo.'}
            </Text>
          </View>

          {/* Form Card */}
          <View style={[styles.card, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            {/* Input de Nome (apenas ao se cadastrar) */}
            {!isLogin && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: C.textSecondary }]}>Nome</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: C.textPrimary,
                      borderColor: isFocusedName ? C.primary : C.border,
                      backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                    }
                  ]}
                  placeholder="Como devemos te chamar?"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setIsFocusedName(true)}
                  onBlur={() => setIsFocusedName(false)}
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: C.textSecondary }]}>E-mail</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    color: C.textPrimary,
                    borderColor: isFocusedEmail ? C.primary : C.border,
                    backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                  }
                ]}
                placeholder="Ex: seu-email@email.com"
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
                style={[
                  styles.input,
                  {
                    color: C.textPrimary,
                    borderColor: isFocusedPassword ? C.primary : C.border,
                    backgroundColor: darkMode ? '#0D1E2E' : '#F0F7FD',
                  }
                ]}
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
              style={[styles.btnPrimary, { backgroundColor: C.primary }]}
              onPress={handleAuth}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.btnPrimaryText}>
                  {isLogin ? 'Entrar' : 'Cadastrar'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Divisor */}
            <View style={styles.dividerContainer}>
              <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
              <Text style={[styles.dividerText, { color: C.textMuted }]}>ou</Text>
              <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
            </View>

            {/* Botão de Login com Google */}
            <TouchableOpacity
              style={[
                styles.btnGoogle, 
                { 
                  backgroundColor: darkMode ? '#0D1E2E' : '#FFFFFF', 
                  borderColor: C.border 
                }
              ]}
              onPress={handleGoogleSignIn}
              disabled={loading}
              activeOpacity={0.85}
            >
              <View style={styles.googleIconContainer}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={[styles.btnGoogleText, { color: C.textPrimary }]}>
                Entrar com o Google
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer toggle */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: C.textSecondary }]}>
              {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}
            </Text>
            <TouchableOpacity onPress={() => setIsLogin(!isLogin)} activeOpacity={0.7}>
              <Text style={[styles.footerLink, { color: C.primary }]}>
                {isLogin ? ' Criar uma conta' : ' Entrar'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACE.md,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACE.xl,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 10,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  backButtonText: {
    fontSize: FONT.sm,
    fontWeight: '700',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: SPACE.xl,
    marginTop: 80,
    width: '100%',
  },
  logoBg: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACE.md,
  },
  logoEmoji: {
    fontSize: 44,
  },
  title: {
    fontSize: FONT.xl,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: SPACE.xs,
  },
  subtitle: {
    fontSize: FONT.base,
    textAlign: 'center',
    paddingHorizontal: SPACE.md,
    lineHeight: 22,
  },
  card: {
    width: '100%',
    borderRadius: RADIUS.lg,
    padding: SPACE.lg,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  inputGroup: {
    marginBottom: SPACE.md,
  },
  label: {
    fontSize: FONT.sm,
    fontWeight: '600',
    marginBottom: SPACE.xs,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: 12,
    fontSize: FONT.base,
  },
  btnPrimary: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    marginTop: SPACE.sm,
    shadowColor: '#2DBEFF',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  btnPrimaryText: {
    color: '#FFF',
    fontSize: FONT.md,
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACE.md,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
  },
  dividerText: {
    marginHorizontal: SPACE.md,
    fontSize: FONT.sm,
    fontWeight: '600',
  },
  btnGoogle: {
    flexDirection: 'row',
    width: '100%',
    paddingVertical: 14,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  googleIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EA4335', // Vermelho do Google
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.sm,
  },
  googleG: {
    color: '#FFF',
    fontSize: FONT.sm,
    fontWeight: '800',
  },
  btnGoogleText: {
    fontSize: FONT.base,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.xl,
    marginBottom: 20,
  },
  footerText: {
    fontSize: FONT.base,
  },
  footerLink: {
    fontSize: FONT.base,
    fontWeight: '700',
  },
});
