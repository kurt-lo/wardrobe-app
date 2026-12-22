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
          {/* Every screen draws its own header. The later ones open above the tabs. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="item/new" options={{ headerShown: false }} />
          <Stack.Screen name="item/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="outfit/[key]" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
        </Stack>
      </AppProviders>
    </ThemeProvider>
  );
}
