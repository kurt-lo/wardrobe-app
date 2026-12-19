import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton } from './action-button';
import { useAiStore } from './app-context';
import { TextField } from './text-field';
import { Text } from './themed';

export const AI_PRIVACY_NOTE =
  'Outfit ranking sends only item attributes (category, color, season, tags, formality), the weather and your occasion. Photos are sent only when you tap Analyze photo.';

/** Settings section: enter, replace or remove the AI key and set the daily call limit. */
export function AiSettings() {
  const enabled = useAiStore((state) => state.enabled);
  const dailyCap = useAiStore((state) => state.dailyCap);
  const saveKey = useAiStore((state) => state.saveKey);
  const removeKey = useAiStore((state) => state.removeKey);
  const saveDailyCap = useAiStore((state) => state.saveDailyCap);

  const [key, setKey] = useState('');
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const [capText, setCapText] = useState(String(dailyCap));
  const [capMessage, setCapMessage] = useState<string | null>(null);
  const [capError, setCapError] = useState<string | undefined>(undefined);

  async function submitKey() {
    const result = await saveKey(key);
    if (!result.ok) {
      setKeyMessage(result.message);
      return;
    }
    setKey(''); // the key is never shown again once it is saved
    setKeyMessage('AI key saved. AI is on.');
  }

  async function deleteKey() {
    await removeKey();
    setKeyMessage('AI key removed. AI is off.');
  }

  async function submitCap() {
    const result = await saveDailyCap(capText);
    if (!result.valid) {
      setCapError(result.message);
      setCapMessage(null);
      return;
    }
    setCapError(undefined);
    setCapText(String(result.cap));
    setCapMessage(`Daily limit saved: ${result.cap} AI calls a day.`);
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        AI assistance
      </Text>
      <Text>
        {enabled
          ? 'AI is on. Outfit ranking and photo analysis can use your key.'
          : 'AI is off. Add a key to turn it on. The app works fully without it.'}
      </Text>
      <Text style={styles.note}>{AI_PRIVACY_NOTE}</Text>

      <TextField
        label="AI key"
        value={key}
        onChangeText={setKey}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={enabled ? 'Enter a new key to replace the saved one' : 'Paste your AI key'}
      />
      <ActionButton label="Save AI key" onPress={submitKey} />
      {enabled ? <ActionButton label="Remove AI key" onPress={deleteKey} variant="danger" /> : null}
      {keyMessage ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {keyMessage}
        </Text>
      ) : null}

      <TextField
        label="Daily AI call limit"
        value={capText}
        onChangeText={setCapText}
        keyboardType="number-pad"
        error={capError}
      />
      <ActionButton label="Save daily limit" onPress={submitCap} variant="secondary" />
      {capMessage ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {capMessage}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  note: { marginVertical: 8, fontStyle: 'italic' },
});
