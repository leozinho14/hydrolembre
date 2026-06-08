import { FONT, getColors, RADIUS, SPACE } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { useWater } from '@/hooks/useWater';
import { auth, uploadProfilePhoto } from '@/utils/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const GOAL_OPTIONS = [1500, 2000, 2500, 3000, 3500];
const INTERVAL_OPTIONS = [1, 2, 3, 4];
const WEIGHT_PRESETS = [50, 55, 60, 65, 70, 75, 80, 85, 90];

function RowItem({
  icon, label, value, onPress, right, C,
}: {
  icon: string; label: string; value?: string; onPress?: () => void;
  right?: React.ReactNode; C: ReturnType<typeof getColors>;
}) {
  return (
    <TouchableOpacity
      style={[styles.rowItem, { borderColor: C.divider }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      disabled={!onPress}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={[styles.rowLabel, { color: C.textPrimary }]}>{label}</Text>
      <View style={styles.rowRight}>
        {right ?? (
          <Text style={[styles.rowValue, { color: C.primary }]}>{value}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

function SectionCard({ title, children, C }: { title: string; children: React.ReactNode; C: ReturnType<typeof getColors> }) {
  return (
    <View style={styles.sectionWrap}>
      <Text style={[styles.sectionLabel, { color: C.textMuted }]}>{title}</Text>
      <View style={[styles.sectionCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { profile, setProfile, darkMode, toggleDarkMode, clearAllData } = useApp();
  const C = getColors(darkMode);
  const router = useRouter();

  // Edit profile modal
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editEmail, setEditEmail] = useState(profile.email);

  // Goal picker modal
  const [goalModal, setGoalModal] = useState(false);

  // Interval picker modal
  const [intervalModal, setIntervalModal] = useState(false);

  // Weight picker modal
  const [weightModal, setWeightModal] = useState(false);
  const [editWeight, setEditWeight] = useState(profile.weight.toString());

  // Goal Calculator logic
  const { definirMeta } = useWater();
  const [calcWeight, setCalcWeight] = useState('');
  const [activity, setActivity] = useState('Moderado');

  React.useEffect(() => {
    const loadCalcData = async () => {
      try {
        const savedWeight = await AsyncStorage.getItem('@hydro:peso');
        const savedActivity = await AsyncStorage.getItem('@hydro:atividade');
        if (savedWeight) setCalcWeight(savedWeight);
        if (savedActivity) setActivity(savedActivity);
      } catch (e) {
        console.warn('Error loading calc data', e);
      }
    };
    loadCalcData();
  }, []);

  const calculateGoal = () => {
    const w = parseFloat(calcWeight);
    if (isNaN(w) || w <= 0) return 0;
    const factor = activity === 'Sedentário' ? 30 : activity === 'Moderado' ? 35 : 40;
    return Math.round(w * factor);
  };

  const goalResult = calculateGoal();
  const cupsCount = Math.ceil(goalResult / 250);

  function saveProfile() {
    if (!editName.trim()) { Alert.alert('Nome inválido', 'Digite um nome.'); return; }
    setProfile({ ...profile, name: editName.trim(), email: editEmail.trim() });
    setEditModal(false);
  }

  const handleLogout = async () => {
    // No Web (React Native Web), o Alert.alert com botões não funciona.
    // Usamos window.confirm diretamente no navegador.
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Tem certeza que deseja sair da conta?');
      if (confirmed) {
        try {
          await auth().signOut();
          // O guard de rota no _layout.tsx detecta automaticamente via onAuthStateChanged
        } catch (e) {
          window.alert('Não foi possível sair da conta.');
        }
      }
      return;
    }

    // Nativo (Android / iOS): usa o Alert padrão
    Alert.alert(
      'Sair da conta',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              await auth().signOut();
            } catch (e) {
              Alert.alert('Erro', 'Não foi possível sair da conta.');
            }
          },
        },
      ]
    );
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de permissão para acessar sua galeria.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const photoUri = result.assets[0].uri;
      const user = auth().currentUser;

      // Se é uma URI local, faz upload para Firebase
      if (user && photoUri.startsWith('file://')) {
        try {
          const uploadedUrl = await uploadProfilePhoto(photoUri, user.uid);
          if (uploadedUrl) {
            setProfile({ ...profile, avatar: uploadedUrl });
            return;
          }
        } catch (uploadError) {
          console.error('Erro ao fazer upload de foto:', uploadError);
          Alert.alert('Erro', 'Falha ao fazer upload da foto. Tente novamente.');
          return;
        }
      }

      // Se for uma URL válida (já do Firebase), apenas atualiza
      setProfile({ ...profile, avatar: photoUri });
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <Text style={[styles.screenTitle, { color: C.textPrimary }]}>Configurações</Text>

        {/* Profile card */}
        <TouchableOpacity
          style={[styles.profileCard, { backgroundColor: C.primary }]}
          onPress={pickImage}
          activeOpacity={0.85}
        >
          <View style={styles.profileAvatar}>
            {profile.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.profileAvatarText}>{profile.name[0].toUpperCase()}</Text>
            )}
            <View style={styles.cameraIcon}>
              <Text style={{ fontSize: 12 }}>📸</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{profile.name}</Text>
            <Text style={styles.profileEmail}>{profile.email}</Text>
          </View>
          <TouchableOpacity 
            onPress={() => { setEditName(profile.name); setEditEmail(profile.email); setEditModal(true); }}
            style={{ padding: 8 }}
          >
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }}>✏️</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Profile & Meta */}
        <SectionCard title="PERFIL & META" C={C}>
          <RowItem icon="⚖️" label="Peso" value={`${profile.weight} kg`} C={C}
            onPress={() => setWeightModal(true)} />
          <RowItem icon="🎯" label="Meta diária" value={`${(profile.dailyGoal / 1000).toFixed(1)} L`} C={C}
            onPress={() => setGoalModal(true)} />
        </SectionCard>

        {/* Calculadora de Meta Automática */}
        <SectionCard title="CALCULAR MINHA META" C={C}>
          <View style={styles.calcContainer}>
            <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Seu peso (kg)</Text>
            <TextInput
              value={calcWeight}
              onChangeText={(txt) => {
                setCalcWeight(txt);
                AsyncStorage.setItem('@hydro:peso', txt);
              }}
              style={styles.calcInput}
              keyboardType="numeric"
              placeholder="Ex: 62"
              placeholderTextColor="#555"
            />

            <Text style={[styles.fieldLabel, { color: C.textSecondary, marginTop: SPACE.md }]}>Nível de atividade</Text>
            <View style={styles.activityRow}>
              {['Sedentário', 'Moderado', 'Intenso'].map((level) => (
                <TouchableOpacity
                  key={level}
                  onPress={() => {
                    setActivity(level);
                    AsyncStorage.setItem('@hydro:atividade', level);
                  }}
                  style={[
                    styles.activityBtn,
                    activity === level ? styles.activityBtnActive : styles.activityBtnInactive
                  ]}
                >
                  <Text style={[styles.activityBtnText, { color: activity === level ? '#2196F3' : '#d4d4d4' }]}>
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {goalResult > 0 && (
              <View style={styles.resultCard}>
                <Text style={styles.resultTitle}>SUA META DIÁRIA</Text>
                <Text style={styles.resultValue}>{(goalResult / 1000).toFixed(1)} L</Text>
                <Text style={styles.resultCups}>{cupsCount} copos de 250ml</Text>
                <Text style={styles.formulaText}>
                  {calcWeight}kg × {activity === 'Sedentário' ? '30' : activity === 'Moderado' ? '35' : '40'}ml = {goalResult}ml
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                if (goalResult > 0) {
                  definirMeta(goalResult);
                  Alert.alert('Sucesso', 'Meta diária atualizada!');
                } else {
                  Alert.alert('Erro', 'Insira seu peso primeiro.');
                }
              }}
            >
              <Text style={styles.applyBtnText}>Aplicar esta meta</Text>
            </TouchableOpacity>
          </View>
        </SectionCard>

        {/* Reminders */}
        <SectionCard title="LEMBRETES" C={C}>
          <RowItem icon="🔔" label="Notificações" C={C}
            right={
              <Switch
                value={true}
                onValueChange={() => {}}
                trackColor={{ false: C.border, true: C.primary + '88' }}
                thumbColor={C.primary}
              />
            }
          />
          <RowItem icon="⏱️" label="Intervalo" value={`${profile.reminderInterval} hora${profile.reminderInterval > 1 ? 's' : ''}`} C={C}
            onPress={() => setIntervalModal(true)} />
        </SectionCard>

        {/* Appearance */}
        <SectionCard title="APARÊNCIA" C={C}>
          <RowItem icon="🌙" label="Modo escuro" C={C}
            right={
              <Switch
                value={darkMode}
                onValueChange={toggleDarkMode}
                trackColor={{ false: C.border, true: C.primary + '88' }}
                thumbColor={darkMode ? C.primary : C.textMuted}
              />
            }
          />
          <RowItem
            icon={darkMode ? '☀️' : '🌙'}
            label="Tema"
            value={darkMode ? 'Escuro' : 'Claro'}
            C={C}
            onPress={toggleDarkMode}
          />
        </SectionCard>

        {/* About */}
        <SectionCard title="SOBRE" C={C}>
          <RowItem icon="💧" label="HydroLembre" value="v1.0.0" C={C} />
          <RowItem icon="📧" label="Suporte" value="suporte@hydrolembre.com" C={C} />
          <RowItem icon="⭐" label="Avaliar app" C={C} onPress={() => Alert.alert('Obrigado!', 'Sua avaliação nos ajuda muito 💙')} />
          <RowItem 
            icon="📖" 
            label="Ver tutorial novamente" 
            C={C} 
            onPress={() => router.push('/tutorial' as any)} 
          />
        </SectionCard>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: C.primary + '15', borderColor: C.primary }]}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={[styles.logoutText, { color: C.primary }]}>Sair da conta</Text>
        </TouchableOpacity>

        {/* Danger zone */}
        <TouchableOpacity
          style={[styles.dangerBtn, { borderColor: C.danger }]}
          onPress={() =>
            Alert.alert('Limpar dados', 'Isso apagará todo o histórico. Tem certeza?', [
              { text: 'Cancelar', style: 'cancel' },
              { 
                text: 'Limpar', 
                style: 'destructive', 
                onPress: async () => {
                  await clearAllData();
                  Alert.alert('Sucesso', 'Todos os dados foram apagados.');
                } 
              },
            ])
          }
        >
          <Text style={[styles.dangerBtnText, { color: C.danger }]}>🗑️  Limpar todos os dados</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── Edit profile modal ── */}
      <Modal visible={editModal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setEditModal(false)}>
            <Pressable style={[styles.modalSheet, { backgroundColor: C.bgCard }]} onPress={() => {}}>
              <View style={[styles.modalHandle, { backgroundColor: C.border }]} />
              <Text style={[styles.modalTitle, { color: C.textPrimary }]}>Editar perfil</Text>

              <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Nome</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={[styles.input, { backgroundColor: C.bg, borderColor: C.border, color: C.textPrimary }]}
                placeholder="Seu nome"
                placeholderTextColor={C.textMuted}
              />

              <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>E-mail</Text>
              <TextInput
                value={editEmail}
                onChangeText={setEditEmail}
                style={[styles.input, { backgroundColor: C.bg, borderColor: C.border, color: C.textPrimary }]}
                placeholder="seu@email.com"
                placeholderTextColor={C.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: C.primary }]} onPress={saveProfile}>
                <Text style={styles.saveBtnText}>Salvar</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Goal picker modal ── */}
      <Modal visible={goalModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setGoalModal(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: C.bgCard }]} onPress={() => {}}>
            <View style={[styles.modalHandle, { backgroundColor: C.border }]} />
            <Text style={[styles.modalTitle, { color: C.textPrimary }]}>Meta diária</Text>
            {GOAL_OPTIONS.map(g => (
              <TouchableOpacity
                key={g}
                style={[styles.optionRow, {
                  backgroundColor: profile.dailyGoal === g ? C.primaryLight : C.bgCardSecondary,
                  borderColor: profile.dailyGoal === g ? C.primary : C.border,
                }]}
                onPress={() => { setProfile({ ...profile, dailyGoal: g }); setGoalModal(false); }}
              >
                <Text style={styles.optionIcon}>💧</Text>
                <Text style={[styles.optionText, { color: profile.dailyGoal === g ? C.primary : C.textPrimary }]}>
                  {(g / 1000).toFixed(1)} L
                </Text>
                {profile.dailyGoal === g && <Text style={{ color: C.primary, fontSize: 18 }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Interval picker modal ── */}
      <Modal visible={intervalModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setIntervalModal(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: C.bgCard }]} onPress={() => {}}>
            <View style={[styles.modalHandle, { backgroundColor: C.border }]} />
            <Text style={[styles.modalTitle, { color: C.textPrimary }]}>Intervalo entre lembretes</Text>
            {INTERVAL_OPTIONS.map(h => (
              <TouchableOpacity
                key={h}
                style={[styles.optionRow, {
                  backgroundColor: profile.reminderInterval === h ? C.primaryLight : C.bgCardSecondary,
                  borderColor: profile.reminderInterval === h ? C.primary : C.border,
                }]}
                onPress={() => { setProfile({ ...profile, reminderInterval: h }); setIntervalModal(false); }}
              >
                <Text style={styles.optionIcon}>⏱️</Text>
                <Text style={[styles.optionText, { color: profile.reminderInterval === h ? C.primary : C.textPrimary }]}>
                  {h} hora{h > 1 ? 's' : ''}
                </Text>
                {profile.reminderInterval === h && <Text style={{ color: C.primary, fontSize: 18 }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Weight picker modal ── */}
      <Modal visible={weightModal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setWeightModal(false)}>
            <Pressable style={[styles.modalSheet, { backgroundColor: C.bgCard }]} onPress={() => {}}>
              <View style={[styles.modalHandle, { backgroundColor: C.border }]} />
              <Text style={[styles.modalTitle, { color: C.textPrimary }]}>Peso (kg)</Text>
              <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Digite seu peso</Text>
              <View style={styles.weightInputRow}>
                <TextInput
                  value={editWeight}
                  onChangeText={setEditWeight}
                  style={[styles.input, { flex: 1, backgroundColor: C.bg, borderColor: C.border, color: C.textPrimary, marginBottom: 0 }]}
                  keyboardType="numeric"
                  placeholder="Ex: 70"
                  placeholderTextColor={C.textMuted}
                  maxLength={3}
                />
                <Text style={{ fontSize: FONT.md, fontWeight: '700', color: C.textPrimary, marginLeft: 10 }}>kg</Text>
              </View>

              <TouchableOpacity 
                style={[styles.saveBtn, { backgroundColor: C.primary, marginTop: SPACE.lg }]} 
                onPress={() => {
                  const w = parseFloat(editWeight);
                  if (isNaN(w) || w <= 0) {
                    Alert.alert('Erro', 'Por favor, insira um peso válido.');
                    return;
                  }
                  setProfile({ ...profile, weight: w });
                  setWeightModal(false);
                }}
              >
                <Text style={styles.saveBtnText}>Confirmar</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACE.md, paddingBottom: SPACE.xxl },
  screenTitle: { fontSize: FONT.xl, fontWeight: '800', marginBottom: SPACE.md },

  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.md,
    padding: SPACE.md, borderRadius: RADIUS.lg, marginBottom: SPACE.lg,
    shadowColor: '#2DBEFF', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  profileAvatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: { width: 52, height: 52, borderRadius: 26 },
  cameraIcon: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#fff',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  profileAvatarText: { color: '#fff', fontSize: FONT.xl, fontWeight: '900' },
  profileName: { color: '#fff', fontSize: FONT.md, fontWeight: '800' },
  profileEmail: { color: 'rgba(255,255,255,0.75)', fontSize: FONT.sm, marginTop: 2 },

  sectionWrap: { marginBottom: SPACE.md },
  sectionLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.2, marginBottom: SPACE.xs, paddingLeft: 4 },
  sectionCard: { borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1 },

  rowItem: { flexDirection: 'row', alignItems: 'center', padding: SPACE.md, borderBottomWidth: 1, gap: SPACE.sm },
  rowIcon: { fontSize: 20, width: 28, textAlign: 'center' },
  rowLabel: { flex: 1, fontSize: FONT.base, fontWeight: '500' },
  rowRight: { alignItems: 'flex-end' },
  rowValue: { fontSize: FONT.base, fontWeight: '700' },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    borderWidth: 1.5,
    borderRadius: RADIUS.full,
    padding: 14,
    marginTop: SPACE.lg,
    marginBottom: SPACE.sm,
  },
  logoutIcon: { fontSize: 18 },
  logoutText: { fontSize: FONT.base, fontWeight: '700' },
  dangerBtn: {
    borderWidth: 1.5, borderRadius: RADIUS.full, padding: 14,
    alignItems: 'center', marginTop: SPACE.sm,
  },
  dangerBtnText: { fontSize: FONT.base, fontWeight: '700' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACE.lg, paddingBottom: 36 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: SPACE.md },
  modalTitle: { fontSize: FONT.lg, fontWeight: '800', marginBottom: SPACE.md },
  fieldLabel: { fontSize: FONT.sm, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1, borderRadius: RADIUS.md, padding: 12,
    fontSize: FONT.base, marginBottom: SPACE.md,
  },
  saveBtn: { borderRadius: RADIUS.full, padding: 14, alignItems: 'center', marginTop: SPACE.sm },
  saveBtnText: { color: '#fff', fontSize: FONT.base, fontWeight: '700' },
  optionRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.sm,
    padding: SPACE.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: SPACE.sm,
  },
  optionIcon: { fontSize: 20 },
  optionText: { flex: 1, fontSize: FONT.base, fontWeight: '600' },
  weightInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACE.md },

  // Calc section
  calcContainer: { padding: SPACE.md },
  calcInput: {
    backgroundColor: '#2d2d2d',
    borderColor: '#333',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    color: '#d4d4d4',
    fontSize: FONT.base,
  },
  activityRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  activityBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  activityBtnActive: {
    backgroundColor: '#1a2a3a',
    borderColor: '#2196F3',
  },
  activityBtnInactive: {
    backgroundColor: '#2d2d2d',
    borderColor: '#333',
  },
  activityBtnText: { fontSize: FONT.xs, fontWeight: '600' },
  resultCard: {
    backgroundColor: '#1a2a3a',
    borderColor: '#2196F3',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACE.md,
    marginTop: SPACE.lg,
    alignItems: 'center',
  },
  resultTitle: { color: '#2196F3', fontSize: FONT.xs, fontWeight: '700', marginBottom: 4 },
  resultValue: { color: '#2196F3', fontSize: 32, fontWeight: '900' },
  resultCups: { color: '#858585', fontSize: FONT.sm, marginTop: 4 },
  formulaText: { color: '#555', fontSize: 10, marginTop: 8 },
  applyBtn: {
    backgroundColor: '#2196F3',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: SPACE.md,
  },
  applyBtnText: { color: '#fff', fontSize: FONT.base, fontWeight: '700' },
});
