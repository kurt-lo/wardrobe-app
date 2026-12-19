import { StyleSheet, View } from 'react-native';

import { ActionButton } from './action-button';

interface HomeNavigationProps {
  onSuggest: () => void;
  onFavorites: () => void;
  onHistory: () => void;
}

export function HomeNavigation({ onSuggest, onFavorites, onHistory }: HomeNavigationProps) {
  return (
    <View style={styles.bar}>
      <ActionButton label="Suggest outfit" onPress={onSuggest} />
      <ActionButton label="Favorites" onPress={onFavorites} variant="secondary" />
      <ActionButton label="History" onPress={onHistory} variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 12 },
});
