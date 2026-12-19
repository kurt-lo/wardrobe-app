import { Stack } from 'expo-router';

import { AppProviders } from '@/components/app-providers';

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Closet' }} />
        <Stack.Screen name="item/new" options={{ title: 'Add item' }} />
        <Stack.Screen name="item/[id]" options={{ title: 'Edit item' }} />
        <Stack.Screen name="outfit" options={{ title: 'Suggest outfit' }} />
        <Stack.Screen name="favorites" options={{ title: 'Favorites' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
      </Stack>
    </AppProviders>
  );
}
