import { AppProvider, useApp } from '@/contexts/AppContext';
import { auth } from '@/utils/firebase';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

function Inner() {
  const { darkMode, isNewUser, setIsNewUser, setUserId } = useApp();
  const router = useRouter();
  const segments = useSegments();
  
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Monitora o estado de autenticação do Firebase
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged((usr: any) => {
      setUser(usr);
      if (usr) {
        // Set userId para carregar dados específicos do usuário (AppContext cuida do resto)
        setUserId(usr.uid);
      } else {
        // Reset userId quando fizer logout
        setUserId(null);
      }
      if (initializing) setInitializing(false);
    });
    return unsubscribe;
  }, [setUserId]);

  // Controla o fluxo de navegação baseado no estado do usuário
  useEffect(() => {
    if (initializing) return;

    const firstSegment = segments[0] as string;
    const inTabsGroup = firstSegment === '(tabs)';
    const inSetupProfile = firstSegment === 'setup-profile';

    if (!user && inTabsGroup) {
      // Se não estiver logado e tentar acessar as abas principais, redireciona para welcome
      router.replace('/welcome');
    } else if (!user && inSetupProfile) {
      // Se não estiver logado e tentar acessar setup, redireciona para welcome
      router.replace('/welcome');
    } else if (user && isNewUser && !inSetupProfile) {
      // Se estiver logado, é novo usuário e NÃO está em setup, redireciona para setup
      router.replace('/setup-profile');
    } else if (user && !isNewUser && (firstSegment === 'welcome' || firstSegment === 'login' || firstSegment === 'index')) {
      // Se estiver logado, NÃO é novo e tentar ir para telas de auth/inicial, redireciona para o app principal
      router.replace('/(tabs)');
    }
  }, [user, segments, initializing, isNewUser]);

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
        <Stack.Screen name="setup-profile" options={{ headerShown: false, animation: 'fade' }} />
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
