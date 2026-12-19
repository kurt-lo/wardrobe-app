import { StyleSheet, View } from 'react-native';

import { ActionButton } from './action-button';

interface HomeNavigationProps {
  onSuggest: () => void;
  onFavorites: () => void;
  onHistory: () => void;
  onSettings: () => void;
}

export function HomeNavigation({
  onSuggest,
  onFavorites,
  onHistory,
  onSettings,
}: HomeNavigationProps) {
  return (
    <View style={styles.bar}>
      <ActionButton label="Suggest outfit" onPress={onSuggest} />
      <ActionButton label="Favorites" onPress={onFavorites} variant="secondary" />
      <ActionButton label="History" onPress={onHistory} variant="secondary" />
      <ActionButton label="Settings" onPress={onSettings} variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 12 },
});
