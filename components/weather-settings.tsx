import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatCity } from '@/domain/city';

import { ActionButton } from './action-button';
import { useWeatherStore } from './app-context';
import { CitySearch } from './city-search';
import { Text } from './themed';

/** Settings section: where weather comes from, with a way to change the city. */
export function WeatherSettings() {
  const city = useWeatherStore((state) => state.city);
  const selectDeviceLocation = useWeatherStore((state) => state.selectDeviceLocation);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        Weather location
      </Text>
      <Text>
        {city ? `Weather uses ${formatCity(city)}.` : 'Weather uses your device location.'}
      </Text>

      <CitySearch
        onChosen={(chosen) =>
          setNotice(`Later suggestions will use the weather for ${formatCity(chosen)}.`)
        }
      />
      {city ? (
        <ActionButton
          label="Use device location"
          variant="secondary"
          onPress={async () => {
            await selectDeviceLocation();
            setNotice('Later suggestions will use your device location.');
          }}
        />
      ) : null}

      {notice ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {notice}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  note: { marginTop: 8, fontStyle: 'italic' },
});
