import { Tabs } from 'expo-router';

import { SettingsLink } from '@/components/settings-link';
import { TabLabel } from '@/components/tab-label';
import { useMinTarget, useTheme } from '@/components/theme';

/** The four top-level screens, in a bottom tab bar. Settings is reached from the header. */
export default function TabsLayout() {
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <Tabs
      screenOptions={{
        headerRight: () => <SettingsLink />,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.text,
        // No fixed height: the bar grows when large system text wraps a label to a second line.
        tabBarStyle: {
          height: undefined,
          minHeight: minTarget,
          backgroundColor: theme.background,
          borderTopColor: theme.border,
        },
        tabBarItemStyle: { minHeight: minTarget, justifyContent: 'center' },
        // Text-only tabs: there is no icon, so hide the icon slot.
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        tabBarLabel: ({ focused, color, children }) => (
          <TabLabel focused={focused} color={color}>
            {children}
          </TabLabel>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Closet', tabBarAccessibilityLabel: 'Closet' }} />
      <Tabs.Screen
        name="outfit"
        options={{ title: 'Suggest outfit', tabBarAccessibilityLabel: 'Suggest outfit' }}
      />
      <Tabs.Screen
        name="favorites"
        options={{ title: 'Favorites', tabBarAccessibilityLabel: 'Favorites' }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'History', tabBarAccessibilityLabel: 'History' }}
      />
    </Tabs>
  );
}
