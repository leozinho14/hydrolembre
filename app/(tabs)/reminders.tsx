import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { getColors, FONT, SPACE, RADIUS } from '@/constants/theme';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function RemindersScreen() {
  const { reminders, addReminder, removeReminder, toggleReminder, hasPermission, darkMode } = useApp();
  const C = getColors(darkMode);

  const [showPicker, setShowPicker] = useState(false);
  const [pickerTime, setPickerTime] = useState(new Date());
  const [editingId, setEditingId] = useState<string | null>(null);

  const onPickerChange = (event: any, selectedDate?: Date) => {
    // On Android, the picker is a dialog. If user clicks OK (set), we save.
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (event.type === 'set' && selectedDate) {
        handleSave(selectedDate);
      } else {
        setEditingId(null);
      }
    } else {
      // On iOS, we just update the state as they scroll
      if (selectedDate) {
        setPickerTime(selectedDate);
      }
    }
  };

  const handleSave = async (date: Date) => {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    const timeStr = `${h}:${m}`;

    if (editingId) {
      await handleUpdateReminder(editingId, timeStr);
    } else {
      await handleAddNew(timeStr);
    }
    setShowPicker(false);
  };

  const handleAddNew = async (time: string) => {
    const exists = reminders.find(r => r.time === time);
    if (exists) {
      Alert.alert('Aviso', 'Este horário já existe.');
      return;
    }
    await addReminder(time);
    setEditingId(null);
  };

  const handleUpdateReminder = async (id: string, time: string) => {
    await removeReminder(id);
    await addReminder(time);
    setEditingId(null);
  };

  const confirmDelete = (id: string, time: string) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Deseja remover o lembrete das ${time}?`);
      if (confirmed) removeReminder(id);
    } else {
      Alert.alert(
        'Excluir lembrete',
        `Deseja remover o lembrete das ${time}?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Excluir', style: 'destructive', onPress: () => removeReminder(id) }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.screenTitle, { color: C.textPrimary }]}>Lembretes</Text>

        {!hasPermission && (
          <View style={[styles.permBanner, { backgroundColor: C.accent + '22', borderColor: C.accent }]}>
            <Text style={{ fontSize: 18 }}>⚠️</Text>
            <Text style={[styles.permText, { color: C.textPrimary }]}>
              Notificações desativadas. Ative-as nas configurações para receber os alertas.
            </Text>
          </View>
        )}

        <Text style={[styles.sectionLabel, { color: C.textMuted }]}>SEUS HORÁRIOS</Text>

        {reminders.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
            <Text style={{ fontSize: 40, marginBottom: 10 }}>🔔</Text>
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>Nenhum lembrete</Text>
            <Text style={[styles.emptySubtext, { color: C.textMuted }]}>Toque no botão abaixo para adicionar</Text>
          </View>
        ) : (
          reminders.sort((a, b) => a.time.localeCompare(b.time)).map(r => (
            <View key={r.id} style={[styles.reminderCard, { backgroundColor: C.bgCard, borderColor: C.border }]}>
              <TouchableOpacity 
                style={styles.timeInfo} 
                onPress={() => {
                  const [h, m] = r.time.split(':').map(Number);
                  const d = new Date();
                  d.setHours(h, m, 0, 0);
                  setPickerTime(d);
                  setEditingId(r.id);
                  setShowPicker(true);
                }}
              >
                <Text style={[styles.timeText, { color: darkMode ? C.textPrimary : '#000000' }]}>{r.time}</Text>
                <Text style={[styles.editText, { color: C.primary }]}>Editar</Text>
              </TouchableOpacity>

              <View style={styles.actions}>
                <Switch
                  value={r.enabled}
                  onValueChange={() => toggleReminder(r.id)}
                  trackColor={{ false: C.border, true: C.primary + '88' }}
                  thumbColor={r.enabled ? C.primary : '#ccc'}
                />
                <TouchableOpacity 
                  style={[styles.deleteBtn, { backgroundColor: C.danger + '15' }]} 
                  onPress={() => confirmDelete(r.id, r.time)}
                >
                  <Text style={{ color: C.danger, fontWeight: '700' }}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity 
          style={[styles.fab, { backgroundColor: C.primary, shadowColor: C.primary }]}
          onPress={() => {
            setEditingId(null);
            setPickerTime(new Date());
            setShowPicker(true);
          }}
        >
          <Text style={styles.fabText}>+ Adicionar Novo Horário</Text>
        </TouchableOpacity>

        {showPicker && (
          <DateTimePicker
            value={pickerTime}
            mode="time"
            is24Hour={true}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onPickerChange}
            textColor={darkMode ? '#FFFFFF' : '#000000'}
          />
        )}
        
        {Platform.OS === 'ios' && showPicker && (
          <TouchableOpacity 
            style={[styles.iosConfirm, { backgroundColor: C.success }]}
            onPress={() => handleSave(pickerTime)}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Confirmar Horário</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACE.md, paddingBottom: 100 },
  screenTitle: { fontSize: FONT.xl, fontWeight: '800', marginBottom: SPACE.lg },
  
  permBanner: {
    flexDirection: 'row', gap: SPACE.sm, alignItems: 'center',
    padding: SPACE.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: SPACE.lg,
  },
  permText: { flex: 1, fontSize: FONT.sm, fontWeight: '500' },
  
  sectionLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.2, marginBottom: SPACE.md },
  
  emptyCard: {
    borderRadius: RADIUS.lg, padding: 40, alignItems: 'center',
    borderWidth: 1, borderStyle: 'dashed', marginBottom: SPACE.md,
  },
  emptyText: { fontSize: FONT.md, fontWeight: '700', marginBottom: 4 },
  emptySubtext: { fontSize: FONT.sm, textAlign: 'center' },
  
  reminderCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: SPACE.md, borderRadius: RADIUS.lg, marginBottom: SPACE.sm, borderWidth: 1,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  timeInfo: { flex: 1 },
  timeText: { fontSize: 28, fontWeight: '900' },
  editText: { fontSize: 12, fontWeight: '600', marginTop: -2 },
  
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.md },
  
  fab: {
    marginTop: SPACE.md, padding: 18, borderRadius: RADIUS.full, alignItems: 'center',
    elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  fabText: { color: '#fff', fontSize: FONT.md, fontWeight: '700' },
  
  iosConfirm: { margin: SPACE.md, padding: 15, borderRadius: RADIUS.md, alignItems: 'center' },
});
