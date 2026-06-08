import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { AppProvider, useApp } from '@/contexts/AppContext';
import React, { useEffect, useState } from 'react';
import { auth } from '@/utils/firebase';
import { ActivityIndicator, View } from 'react-native';

function Inner() {
  const { darkMode, profile, setProfile } = useApp();
  const router = useRouter();
  const segments = useSegments();
  
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);

  const profileRef = React.useRef(profile);
  profileRef.current = profile;

  // Monitora o estado de autenticação do Firebase
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged((usr: any) => {
      setUser(usr);
      if (usr) {
        const fbName = usr.displayName;
        const currentProfile = profileRef.current;
        if (fbName && (currentProfile.name !== fbName || currentProfile.email !== usr.email)) {
          setProfile({
            ...currentProfile,
            name: fbName,
            email: usr.email || currentProfile.email,
          });
        }
      }
      if (initializing) setInitializing(false);
    });
    return unsubscribe;
  }, [setProfile]);

  // Controla o fluxo de navegação baseado no estado do usuário
  useEffect(() => {
    if (initializing) return;

    const firstSegment = segments[0] as string;
    const inTabsGroup = firstSegment === '(tabs)';

    if (!user && inTabsGroup) {
      // Se não estiver logado e tentar acessar as abas principais, redireciona para welcome
      router.replace('/welcome');
    } else if (user && (firstSegment === 'welcome' || firstSegment === 'login' || firstSegment === 'index')) {
      // Se estiver logado e tentar ir para telas de auth/inicial, redireciona para o app principal
      router.replace('/(tabs)');
    }
  }, [user, segments, initializing]);

  if (initializing) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: darkMode ? '#0A1A28' : '#F5FAFE' 
      }}>
        <ActivityIndicator size="large" color="#2DBEFF" />
      </View>
    );
  }

  return (
    <ThemeProvider value={darkMode ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="tutorial" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
      </Stack>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <Inner />
    </AppProvider>
  );
}
