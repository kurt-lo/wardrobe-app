import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatCity, type City } from '@/domain/city';

import { ActionButton } from './action-button';
import { useWeatherStore } from './app-context';
import { TextField } from './text-field';
import { useTheme } from './theme';
import { Text } from './themed';

type SearchState =
  | { status: 'idle' }
  | { status: 'too_short' }
  | { status: 'searching' }
  | { status: 'failed' }
  | { status: 'done'; query: string; cities: City[] };

interface CitySearchProps {
  /** Called after the chosen city has been saved. */
  onChosen?: (city: City) => void | Promise<void>;
}

/** Search for a city by name and choose it as the place weather is fetched for. */
export function CitySearch({ onChosen }: CitySearchProps) {
  const theme = useTheme();
  const searchCities = useWeatherStore((state) => state.searchCities);
  const chooseCity = useWeatherStore((state) => state.chooseCity);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });

  async function search() {
    const text = query.trim();
    if (text.length < 2) {
      setState({ status: 'too_short' });
      return;
    }
    setState({ status: 'searching' });
    const result = await searchCities(text);
    setState(
      result.status === 'ok'
        ? { status: 'done', query: text, cities: result.cities }
        : { status: 'failed' },
    );
  }

  async function choose(city: City) {
    await chooseCity(city);
    setState({ status: 'idle' });
    setQuery('');
    await onChosen?.(city);
  }

  return (
    <View style={styles.container}>
      <TextField
        label="Search for a city"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        onSubmitEditing={search}
        autoCapitalize="words"
        autoCorrect={false}
      />
      <ActionButton label="Search cities" onPress={search} variant="secondary" />

      {state.status === 'searching' ? <Text style={styles.note}>Searching...</Text> : null}
      {state.status === 'too_short' ? (
        <Text accessibilityRole="alert" style={styles.note}>
          Type at least two letters of the city name.
        </Text>
      ) : null}
      {state.status === 'failed' ? (
        <Text accessibilityRole="alert" style={[styles.problem, { color: theme.dangerText }]}>
          Could not search for cities. Check your internet connection and try again.
        </Text>
      ) : null}
      {state.status === 'done' && state.cities.length === 0 ? (
        <Text style={styles.note}>{`No cities match "${state.query}".`}</Text>
      ) : null}
      {state.status === 'done'
        ? state.cities.map((city) => (
            <ActionButton
              key={`${city.latitude},${city.longitude},${city.name}`}
              label={`Use ${formatCity(city)}`}
              onPress={() => choose(city)}
              variant="secondary"
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 8 },
  note: { marginBottom: 8, fontStyle: 'italic' },
  problem: { marginBottom: 8, fontWeight: '600' },
});
