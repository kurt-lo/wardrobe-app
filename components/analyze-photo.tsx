import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import type { ItemSuggestion } from '@/domain/photo-analysis';

import { ActionButton } from './action-button';
import { useAiService, useAiStore, useNetwork } from './app-context';
import { Text } from './themed';

export const PHOTO_NOTICE_TITLE = 'Send this photo to a third party?';
export const PHOTO_NOTICE_BODY =
  'This photo will be sent to a third-party AI provider, using the key you added in Settings, so it can describe the item. Nothing is sent until you confirm. You can also skip this and fill in the fields yourself.';
export const OFFLINE_MESSAGE =
  'Analyzing a photo needs an internet connection. You can still fill in the fields yourself.';
export const DECLINED_MESSAGE = 'The photo was not sent. You can fill in the fields yourself.';

interface AnalyzePhotoProps {
  /** The stored photo of the item being edited, or null when there is none. */
  photoPath: string | null;
  /** Receives editable suggestions to prefill the form with. */
  onSuggestion: (suggestion: ItemSuggestion) => void;
}

/**
 * The "Analyze photo" action. Shown only when the user has added an AI key and the item has a photo.
 * Nothing is sent until the user taps it, and the first time only after they confirm the notice.
 */
export function AnalyzePhoto({ photoPath, onSuggestion }: AnalyzePhotoProps) {
  const enabled = useAiStore((state) => state.enabled);
  const hasAcceptedPhotoNotice = useAiStore((state) => state.hasAcceptedPhotoNotice);
  const acceptPhotoNotice = useAiStore((state) => state.acceptPhotoNotice);
  const ai = useAiService();
  const network = useNetwork();

  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    network.isOnline().then(
      (value) => active && setOnline(value),
      () => active && setOnline(false),
    );
    // The connection can come back (or go) while the editor is open.
    const unsubscribe = network.subscribe((value) => active && setOnline(value));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [network, photoPath, enabled]);

  if (!enabled || photoPath === null) return null;

  async function send(path: string) {
    setBusy(true);
    setMessage(null);
    const outcome = await ai.analyzePhoto(path);
    setBusy(false);
    if (outcome.status === 'ok') {
      onSuggestion(outcome.suggestion);
      setMessage('Suggestions filled in. Check them and change anything that is not right.');
    } else if (outcome.status === 'skipped' && outcome.reason === 'cap_reached') {
      setMessage('The daily AI limit was reached. You can fill in the fields yourself.');
    } else {
      setMessage('Photo analysis was unavailable. You can fill in the fields yourself.');
    }
  }

  async function analyze() {
    if (photoPath === null) return;
    setMessage(null);
    if (!(await network.isOnline())) {
      setOnline(false);
      return;
    }
    setOnline(true);
    if (await hasAcceptedPhotoNotice()) {
      await send(photoPath);
      return;
    }
    const declined = () => setMessage(DECLINED_MESSAGE);
    Alert.alert(
      PHOTO_NOTICE_TITLE,
      PHOTO_NOTICE_BODY,
      [
        { text: 'Cancel', style: 'cancel', onPress: declined },
        {
          text: 'Send photo',
          onPress: async () => {
            await acceptPhotoNotice();
            await send(photoPath);
          },
        },
      ],
      { cancelable: true, onDismiss: declined },
    );
  }

  return (
    <View style={styles.container}>
      <ActionButton
        label="Analyze photo"
        onPress={analyze}
        variant="secondary"
        disabled={!online || busy}
      />
      {!online ? <Text style={styles.note}>{OFFLINE_MESSAGE}</Text> : null}
      {busy ? <Text style={styles.note}>Analyzing photo...</Text> : null}
      {message ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  note: { fontStyle: 'italic', marginBottom: 4 },
});
