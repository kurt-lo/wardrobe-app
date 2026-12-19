import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import { File } from 'expo-file-system';

import type { AiKeyStore, PhotoReader } from './ai-service';

export const AI_KEY_STORAGE_NAME = 'ai_api_key';
const BASE64_CHUNK = 0x8000;

/** The user's AI key, in the platform's secure storage (Keychain on iOS, Keystore on Android). */
export function createExpoAiKeyStore(): AiKeyStore {
  return {
    async get() {
      const key = await SecureStore.getItemAsync(AI_KEY_STORAGE_NAME);
      return key === null || key === '' ? null : key;
    },
    async set(key) {
      await SecureStore.setItemAsync(AI_KEY_STORAGE_NAME, key);
    },
    async remove() {
      await SecureStore.deleteItemAsync(AI_KEY_STORAGE_NAME);
    },
  };
}

/** Encodes in slices, because spreading a whole photo into one call overflows the stack. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let start = 0; start < bytes.length; start += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(start, start + BASE64_CHUNK));
  }
  return btoa(binary);
}

export function createExpoPhotoReader(): PhotoReader {
  return {
    async readBase64(path) {
      return bytesToBase64(await new File(path).bytes());
    },
  };
}

/** Whether the device can reach the internet. */
export interface NetworkStatus {
  isOnline(): Promise<boolean>;
  /** Calls `listener` whenever the connection changes. Returns a function that stops listening. */
  subscribe(listener: (online: boolean) => void): () => void;
}

// `isInternetReachable` is undefined until the system knows, so only an explicit false counts.
const isReachable = (state: NetworkState) =>
  state.isConnected === true && state.isInternetReachable !== false;

export function createExpoNetworkStatus(): NetworkStatus {
  return {
    async isOnline() {
      return isReachable(await getNetworkStateAsync());
    },
    subscribe(listener) {
      const subscription = addNetworkStateListener((state) => listener(isReachable(state)));
      return () => subscription.remove();
    },
  };
}
