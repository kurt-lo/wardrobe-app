import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { formatCity } from '@/domain/city';

import { ActionButton } from './action-button';
import { useWeatherStore } from './app-context';
import { CitySearch } from './city-search';
import { SettingsSection } from './settings-section';
import { Text } from './themed';

/** Settings section: where weather comes from, with a way to change the city. */
export function WeatherSettings() {
  const city = useWeatherStore((state) => state.city);
  const selectDeviceLocation = useWeatherStore((state) => state.selectDeviceLocation);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <SettingsSection title="Weather location">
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
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: 8, fontStyle: 'italic' },
});
