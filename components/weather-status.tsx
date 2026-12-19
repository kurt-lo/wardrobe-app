import { StyleSheet, View } from 'react-native';

import { describeWeather } from '@/domain/weather-status';

import { useWeatherStore } from './app-context';
import { CitySearch } from './city-search';
import { Text } from './themed';

/**
 * What weather the last suggestion used, why it was skipped, or, when there is no location, the
 * city search that fixes it. Shows nothing before the first request.
 */
export function WeatherStatus({ onCityChosen }: { onCityChosen: () => void | Promise<void> }) {
  const outcome = useWeatherStore((state) => state.outcome);
  if (outcome === null) return null;

  return (
    <View style={styles.container}>
      <Text
        accessibilityRole={outcome.status === 'ok' ? undefined : 'alert'}
        style={outcome.status === 'ok' && outcome.source === 'live' ? undefined : styles.note}
      >
        {describeWeather(outcome)}
      </Text>
      {outcome.status === 'needs_city' ? <CitySearch onChosen={onCityChosen} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 12 },
  note: { fontStyle: 'italic' },
});
