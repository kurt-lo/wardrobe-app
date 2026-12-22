import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Card } from './card';
import { SPACING } from './theme';
import { Text } from './themed';

/** One titled group on the Settings screen. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card style={styles.section}>
      <Text accessibilityRole="header" variant="display" style={styles.heading}>
        {title}
      </Text>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { marginHorizontal: SPACING.lg, marginBottom: SPACING.md },
  heading: { fontSize: 21, fontWeight: '600', marginBottom: SPACING.sm },
});
