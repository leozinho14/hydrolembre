import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  StatusBar,
  Image
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

const poses = [
  require('../assets/images/gotinha-1-acenando.png'),
  require('../assets/images/gotinha-2-apontando.png'),
  require('../assets/images/gotinha-3-celular.png'),
  require('../assets/images/gotinha-4-comemorando.png'),
  require('../assets/images/gotinha-5-pensando.png'),
];

interface Slide {
  id: number;
  icon: string;
  title: string;
  text: string;
  demo: 'water_grid' | 'notification' | 'achievements' | 'goal' | null;
}

const SLIDES: Slide[] = [
  {
    id: 1,
    icon: '👋',
    title: 'Bem-vindo ao HydroLembre!',
    text: 'Seu companheiro diário para se manter hidratado e saudável. Este tutorial rápido vai te mostrar tudo que você precisa saber para começar.',
    demo: null,
  },
  {
    id: 2,
    icon: '🥤',
    title: 'Registre cada copo',
    text: 'Toda vez que beber água toque no botão <highlight>+ Adicionar copo</highlight>. Cada copo equivale a <highlight>250ml</highlight> e o progresso atualiza na hora.',
    demo: 'water_grid',
  },
  {
    id: 3,
    icon: '🔔',
    title: 'Lembretes automáticos',
    text: 'Configure horários fixos e o app te avisa na hora certa. Você pode registrar direto pela <highlight>notificação</highlight> sem abrir o app!',
    demo: 'notification',
  },
  {
    id: 4,
    icon: '🏅',
    title: 'Streak e conquistas',
    text: 'Bata sua meta todos os dias para manter o <highlight>streak</highlight> ativo. Desbloqueie <highlight>9 conquistas</highlight> conforme você evolui!',
    demo: 'achievements',
  },
  {
    id: 5,
    icon: '⚖️',
    title: 'Meta feita pra você!',
    text: 'O app calcula sua <highlight>meta ideal</highlight> com base no seu peso e nível de atividade. Vá em <highlight>Configurações</highlight> para definir e calcular sua meta!',
    demo: 'goal',
  },
];

const HighlightedText = ({ text }: { text: string }) => {
  const parts = text.split(/(<highlight>.*?<\/highlight>)/g);
  return (
    <Text style={styles.text}>
      {parts.map((part, index) => {
        if (part.startsWith('<highlight>')) {
          const content = part.replace('<highlight>', '').replace('</highlight>', '');
          return (
            <Text key={index} style={styles.highlight}>
              {content}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
};

export default function TutorialScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  // Animações da Gotinha
  const floatAnim = useRef(new Animated.Value(0)).current;
  const entranceTranslateY = useRef(new Animated.Value(30)).current;
  const entranceOpacity = useRef(new Animated.Value(0)).current;
  
  const router = useRouter();

  const totalSlides = SLIDES.length;

  // Efeito para animação de flutuar (loop)
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Efeito para animação de entrada ao trocar de slide
  useEffect(() => {
    entranceTranslateY.setValue(30);
    entranceOpacity.setValue(0);
    
    Animated.parallel([
      Animated.spring(entranceTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
      Animated.timing(entranceOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      })
    ]).start();
  }, [currentSlide]);

  const handleNext = async () => {
    if (currentSlide < totalSlides - 1) {
      animateSlide(1);
    } else {
      await finishTutorial();
    }
  };

  const handleBack = () => {
    if (currentSlide > 0) {
      animateSlide(-1);
    }
  };

  const animateSlide = (direction: number) => {
    Animated.timing(slideAnim, {
      toValue: -direction * width,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setCurrentSlide((prev) => prev + direction);
      slideAnim.setValue(direction * width);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const finishTutorial = async () => {
    await AsyncStorage.setItem('@hydro:tutorial_visto', 'true');
    router.replace('/(tabs)');
  };

  const renderDemoCard = (type: string) => {
    switch (type) {
      case 'water_grid':
        return (
          <View style={styles.demoCard}>
            <View style={styles.gridHeader}>
              <View style={[styles.progressBar, { width: '60%', height: 8 }]} />
              <Text style={{ color: '#858585', fontSize: 10 }}>1500ml / 2500ml</Text>
            </View>
            <View style={styles.cupsGrid}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <View key={i} style={[styles.cupIcon, i <= 4 && { backgroundColor: '#2196F3' }]}>
                  <Text style={{ fontSize: 14 }}>{i <= 4 ? '💧' : '🥤'}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      case 'notification':
        return (
          <View style={styles.demoCard}>
            <View style={styles.notifHeader}>
              <Text style={{ color: '#d4d4d4', fontWeight: 'bold', fontSize: 12 }}>🔔 HydroLembre</Text>
              <Text style={{ color: '#858585', fontSize: 10 }}>Agora</Text>
            </View>
            <Text style={{ color: '#d4d4d4', fontSize: 13, marginVertical: 8 }}>
              Hora de beber água! Mantenha-se hidratado.
            </Text>
            <View style={styles.notifButtons}>
              <View style={styles.notifBtn}><Text style={styles.notifBtnText}>Registrar</Text></View>
              <View style={styles.notifBtn}><Text style={styles.notifBtnText}>Depois</Text></View>
            </View>
          </View>
        );
      case 'achievements':
        return (
          <View style={styles.demoCard}>
            <View style={styles.streakBanner}>
              <Text style={{ fontSize: 18 }}>🔥</Text>
              <Text style={{ color: '#fff', fontWeight: 'bold', marginLeft: 8 }}>7 Dias Seguidos!</Text>
            </View>
            <View style={styles.badgesRow}>
              {['🥇', '💧', '⚡'].map((badge, i) => (
                <View key={i} style={styles.badge}><Text style={{ fontSize: 16 }}>{badge}</Text></View>
              ))}
            </View>
          </View>
        );
      case 'goal':
        return (
          <View style={styles.demoCard}>
            <View style={styles.goalInfo}>
              <View>
                <Text style={styles.goalLabel}>Peso</Text>
                <Text style={styles.goalValue}>62kg</Text>
              </View>
              <View>
                <Text style={styles.goalLabel}>Atividade</Text>
                <Text style={styles.goalValue}>Moderado</Text>
              </View>
            </View>
            <View style={styles.goalResult}>
              <Text style={{ color: '#2196F3', fontWeight: 'bold', fontSize: 18 }}>2,2L</Text>
              <Text style={{ color: '#858585', fontSize: 12 }}>Meta Diária</Text>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const slide = SLIDES[currentSlide];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.topProgressContainer}>
        <View style={[styles.topProgressBar, { width: `${((currentSlide + 1) / totalSlides) * 100}%` }]} />
      </View>

      {currentSlide < totalSlides - 1 && (
        <TouchableOpacity style={styles.skipButton} onPress={finishTutorial}>
          <Text style={styles.skipText}>Pular</Text>
        </TouchableOpacity>
      )}

      <Animated.View style={[styles.slideContainer, { transform: [{ translateX: slideAnim }] }]}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{slide.icon}</Text>
        </View>

        <Animated.Image
          source={poses[currentSlide]}
          style={[
            styles.mascot,
            {
              opacity: entranceOpacity,
              transform: [
                { translateY: Animated.add(floatAnim, entranceTranslateY) }
              ]
            }
          ]}
          resizeMode="contain"
        />

        <Text style={styles.title}>{slide.title}</Text>
        
        <HighlightedText text={slide.text} />

        {slide.demo && renderDemoCard(slide.demo)}
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.dotsContainer}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === currentSlide ? styles.activeDot : styles.inactiveDot
              ]}
            />
          ))}
        </View>

        <View style={styles.buttonsContainer}>
          {currentSlide > 0 ? (
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Text style={styles.backButtonText}>Voltar</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flex: 1 }} />
          )}

          <TouchableOpacity
            style={[
              styles.nextButton,
              currentSlide === totalSlides - 1 && styles.startButton
            ]}
            onPress={handleNext}
          >
            <Text style={styles.nextButtonText}>
              {currentSlide === totalSlides - 1 ? '🚀 Começar agora!' : 'Próximo'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
  },
  topProgressContainer: {
    height: 4,
    backgroundColor: '#333',
    width: '100%',
    position: 'absolute',
    top: 50,
  },
  topProgressBar: {
    height: '100%',
    backgroundColor: '#2196F3',
  },
  skipButton: {
    position: 'absolute',
    top: 65,
    right: 20,
    zIndex: 10,
  },
  skipText: {
    color: '#858585',
    fontSize: 14,
  },
  slideContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#252526',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 32,
  },
  mascot: {
    width: 160,
    height: 160,
    alignSelf: 'center',
    marginBottom: 10,
  },
  title: {
    color: '#d4d4d4',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  text: {
    color: '#858585',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 30,
  },
  highlight: {
    color: '#2196F3',
    fontWeight: '600',
  },
  demoCard: {
    backgroundColor: '#252526',
    borderColor: '#333',
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    width: '100%',
    minHeight: 100,
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    width: 20,
    backgroundColor: '#2196F3',
  },
  inactiveDot: {
    width: 8,
    backgroundColor: '#333',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    flex: 1,
    height: 45,
    backgroundColor: '#2d2d2d',
    borderColor: '#333',
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  backButtonText: {
    color: '#555',
    fontWeight: '600',
  },
  nextButton: {
    flex: 2,
    height: 45,
    backgroundColor: '#2196F3',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  progressBar: {
    backgroundColor: '#2196F3',
    borderRadius: 4,
  },
  gridHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cupsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  cupIcon: {
    width: 35,
    height: 35,
    borderRadius: 8,
    backgroundColor: '#333',
    margin: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notifButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  notifBtn: {
    flex: 1,
    height: 30,
    backgroundColor: '#333',
    borderRadius: 4,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBtnText: {
    color: '#d4d4d4',
    fontSize: 11,
  },
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#333',
    marginHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  goalLabel: {
    color: '#858585',
    fontSize: 10,
    textAlign: 'center',
  },
  goalValue: {
    color: '#d4d4d4',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  goalResult: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 10,
  },
});
