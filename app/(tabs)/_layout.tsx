import { getColors } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  const { darkMode } = useApp();
  const C = getColors(darkMode);
  return (
    <View style={styles.tabItem}>
      <View style={[styles.tabIconWrap, focused && { backgroundColor: C.primary + '22' }]}>
        <Text style={{ fontSize: 20 }}>{emoji}</Text>
      </View>
      <Text style={[styles.tabLabel, { color: focused ? C.tabBarActive : C.tabBarInactive }]}>
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const { darkMode } = useApp();
  const C = getColors(darkMode);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.tabBarBg,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 80 : 62,
          paddingBottom: Platform.OS === 'ios' ? 20 : 6,
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="início" focused={focused} /> }}
      />
      <Tabs.Screen
        name="history"
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="📊" label="histórico" focused={focused} /> }}
      />
      <Tabs.Screen
        name="reminders"
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🔔" label="lembretes" focused={focused} /> }}
      />
      <Tabs.Screen
        name="conquistas"
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🏅" label="conquistas" focused={focused} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" label="config." focused={focused} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: { alignItems: 'center', gap: 2 },
  tabIconWrap: { width: 42, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 10, fontWeight: '600' },
});
