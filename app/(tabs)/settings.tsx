import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, TextInput, Modal, Pressable, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp, UserProfile } from '@/contexts/AppContext';
import { getColors, FONT, SPACE, RADIUS } from '@/constants/theme';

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
  const { profile, setProfile, darkMode, toggleDarkMode } = useApp();
  const C = getColors(darkMode);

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

  function saveProfile() {
    if (!editName.trim()) { Alert.alert('Nome inválido', 'Digite um nome.'); return; }
    setProfile({ ...profile, name: editName.trim(), email: editEmail.trim() });
    setEditModal(false);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <Text style={[styles.screenTitle, { color: C.textPrimary }]}>Configurações</Text>

        {/* Profile card */}
        <TouchableOpacity
          style={[styles.profileCard, { backgroundColor: C.primary }]}
          onPress={() => { setEditName(profile.name); setEditEmail(profile.email); setEditModal(true); }}
          activeOpacity={0.85}
        >
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>{profile.name[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{profile.name}</Text>
            <Text style={styles.profileEmail}>{profile.email}</Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }}>✏️</Text>
        </TouchableOpacity>

        {/* Profile & Meta */}
        <SectionCard title="PERFIL & META" C={C}>
          <RowItem icon="⚖️" label="Peso" value={`${profile.weight} kg`} C={C}
            onPress={() => setWeightModal(true)} />
          <RowItem icon="🎯" label="Meta diária" value={`${(profile.dailyGoal / 1000).toFixed(1)} L`} C={C}
            onPress={() => setGoalModal(true)} />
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
        </SectionCard>

        {/* Danger zone */}
        <TouchableOpacity
          style={[styles.dangerBtn, { borderColor: C.danger }]}
          onPress={() =>
            Alert.alert('Limpar dados', 'Isso apagará todo o histórico. Tem certeza?', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Limpar', style: 'destructive', onPress: () => {} },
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
});
