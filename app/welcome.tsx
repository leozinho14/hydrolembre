import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions,
  Animated, StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '@/contexts/AppContext';
import { getColors, FONT, SPACE, RADIUS } from '@/constants/theme';

export default function WelcomeScreen() {
  const { darkMode } = useApp();
  const C = getColors(darkMode);

  // Animation values
  const dropScale = useRef(new Animated.Value(0)).current;
  const dropOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(1)).current;

  const messages = [
    "Beba água, cuide-se.",
    "Hidrate o seu corpo.",
    "Mais saúde a cada gole.",
    "Sinta-se melhor hoje.",
    "Água é vida!"
  ];
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    // Initial entry animations
    Animated.sequence([
      Animated.parallel([
        Animated.spring(dropScale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
        Animated.timing(dropOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.timing(textOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(btnOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();

    // Ripple loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(ripple, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(ripple, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();

    // Tagline cycling
    const interval = setInterval(() => {
      Animated.timing(taglineOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setMsgIndex((prev) => (prev + 1) % messages.length);
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.4, 0.1, 0] });

  return (
    <LinearGradient
      colors={darkMode ? ['#0A1A28', '#0D2B45', '#0A1A28'] : ['#E8F7FF', '#BDEAFF', '#E8F7FF']}
      style={styles.container}
    >
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      {/* Ripple behind drop */}
      <View style={styles.dropContainer}>
        <Animated.View style={[
          styles.ripple,
          { borderColor: C.primary, transform: [{ scale: rippleScale }], opacity: rippleOpacity }
        ]} />
        <Animated.View style={[
          styles.dropWrapper,
          { transform: [{ scale: dropScale }], opacity: dropOpacity }
        ]}>
          <View style={[styles.dropBg, { backgroundColor: C.primary + '22', borderColor: C.primary + '44' }]}>
            <Text style={styles.dropEmoji}>💧</Text>
          </View>
        </Animated.View>
      </View>

      {/* Title section */}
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

      {/* Buttons section */}
      <Animated.View style={[styles.btns, { opacity: btnOpacity }]}>
        <TouchableOpacity
          style={[styles.btnPrimary, { backgroundColor: C.primary }]}
          onPress={() => router.replace('/(tabs)')}
          activeOpacity={0.85}
        >
          <Text style={styles.btnPrimaryText}>Começar agora</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')} activeOpacity={0.7}>
          <Text style={[styles.btnSecondary, { color: C.textSecondary }]}>já tenho conta</Text>
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACE.xl },
  dropContainer: { alignItems: 'center', justifyContent: 'center', marginBottom: SPACE.xl, height: 180 },
  ripple: {
    position: 'absolute',
    width: 130, height: 130,
    borderRadius: 65,
    borderWidth: 2,
  },
  dropWrapper: {},
  dropBg: {
    width: 130, height: 130,
    borderRadius: 65,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
  },
  dropEmoji: { fontSize: 64 },
  appName: { fontSize: FONT.xxl, fontWeight: '800', letterSpacing: -0.5, marginBottom: SPACE.xs },
  tagline: { fontSize: FONT.base, fontWeight: '500', marginBottom: 2, textAlign: 'center', height: 24 },
  tagline2: { fontSize: FONT.sm },
  dots: { flexDirection: 'row', gap: 6, marginTop: SPACE.lg },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 22 },
  btns: { position: 'absolute', bottom: 60, width: '100%', alignItems: 'center', gap: SPACE.md },
  btnPrimary: {
    width: '100%', paddingVertical: 16, borderRadius: RADIUS.full,
    alignItems: 'center', shadowColor: '#2DBEFF', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  btnPrimaryText: { color: '#fff', fontSize: FONT.md, fontWeight: '700' },
  btnSecondary: { fontSize: FONT.sm, fontWeight: '500' },
});
