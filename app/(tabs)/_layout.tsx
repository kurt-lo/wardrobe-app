import { BlurTargetView } from 'expo-blur';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, type View } from 'react-native';

import { Backdrop } from '@/components/backdrop';
import { BarClearanceContext } from '@/components/bar-clearance';
import { FloatingBar, type BarTab } from '@/components/floating-bar';

const TABS: readonly BarTab[] = [
  { name: 'index', label: 'Today', icon: 'today' },
  { name: 'closet', label: 'Closet', icon: 'closet' },
  { name: 'outfits', label: 'Outfits', icon: 'outfits' },
];

/** The three main screens under a floating bar. The app opens on Today, the `/` route. */
export default function TabsLayout() {
  // Android blurs only what is inside a blur target, so all screens share one.
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null);
  const [clearance, setClearance] = useState(0);
  return (
    <BarClearanceContext.Provider value={clearance}>
      {/* Back retraces the tabs the user visited. */}
      <Tabs style={styles.fill} options={{ backBehavior: 'history' }}>
        <BlurTargetView ref={blurTarget} style={styles.fill}>
          <Backdrop />
          <TabSlot style={styles.slot} />
        </BlurTargetView>
        <FloatingBar tabs={TABS} blurTarget={blurTarget} onClearanceChange={setClearance} />
        {/* Declares the routes. The bar above is what the user sees. */}
        <TabList style={styles.routes}>
          <TabTrigger name="index" href="/" />
          <TabTrigger name="closet" href="/closet" />
          <TabTrigger name="outfits" href="/outfits" />
        </TabList>
      </Tabs>
    </BarClearanceContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  slot: { flex: 1, backgroundColor: 'transparent' },
  routes: { display: 'none' },
});
