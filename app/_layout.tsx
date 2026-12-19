import { Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { AppProviders } from '@/components/app-providers';
import { navigationTheme } from '@/components/navigation-theme';
import { useReducedMotion } from '@/components/theme';

export default function RootLayout() {
  const scheme = useColorScheme();
  // Screen transitions are not essential, so they are off when the system asks for less motion.
  const reducedMotion = useReducedMotion();
  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <AppProviders>
        <Stack screenOptions={{ animation: reducedMotion ? 'none' : 'default' }}>
          <Stack.Screen name="index" options={{ title: 'Closet' }} />
          <Stack.Screen name="item/new" options={{ title: 'Add item' }} />
          <Stack.Screen name="item/[id]" options={{ title: 'Edit item' }} />
          <Stack.Screen name="outfit" options={{ title: 'Suggest outfit' }} />
          <Stack.Screen name="favorites" options={{ title: 'Favorites' }} />
          <Stack.Screen name="history" options={{ title: 'History' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
      </AppProviders>
    </ThemeProvider>
  );
}
