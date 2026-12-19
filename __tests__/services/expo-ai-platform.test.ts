import { File } from 'expo-file-system';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import * as SecureStore from 'expo-secure-store';

import {
  AI_KEY_STORAGE_NAME,
  bytesToBase64,
  createExpoAiKeyStore,
  createExpoNetworkStatus,
  createExpoPhotoReader,
} from '@/services/expo-ai-platform';

// Everything native is replaced by fakes: no keychain, no files and no network.
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
  addNetworkStateListener: jest.fn(),
}));
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((path: string) => ({
    bytes: async () => new Uint8Array([72, 105, path.length]),
  })),
}));

const store = jest.mocked(SecureStore);

describe('expo AI key store', () => {
  beforeEach(() => jest.clearAllMocks());

  it('Key saved: stores the key in secure storage under one name', async () => {
    await createExpoAiKeyStore().set('abc');
    expect(store.setItemAsync).toHaveBeenCalledWith(AI_KEY_STORAGE_NAME, 'abc');
  });

  it('reads the stored key, and treats nothing or an empty value as no key', async () => {
    store.getItemAsync.mockResolvedValueOnce('abc');
    expect(await createExpoAiKeyStore().get()).toBe('abc');
    store.getItemAsync.mockResolvedValueOnce(null);
    expect(await createExpoAiKeyStore().get()).toBeNull();
    store.getItemAsync.mockResolvedValueOnce('');
    expect(await createExpoAiKeyStore().get()).toBeNull();
  });

  it('Key removed: deletes the key from secure storage', async () => {
    await createExpoAiKeyStore().remove();
    expect(store.deleteItemAsync).toHaveBeenCalledWith(AI_KEY_STORAGE_NAME);
  });
});

describe('expo photo reader', () => {
  it('encodes a whole photo as base64', async () => {
    expect(await createExpoPhotoReader().readBase64('ab')).toBe(btoa('Hi\u0002'));
    expect(File).toHaveBeenCalledWith('ab');
  });

  it('encodes a large photo without overflowing the stack', () => {
    const bytes = new Uint8Array(300_000).fill(65);
    expect(bytesToBase64(bytes)).toBe(btoa('A'.repeat(300_000)));
  });
});

describe('expo network status', () => {
  const state = jest.mocked(getNetworkStateAsync);

  it.each([
    [{ isConnected: true, isInternetReachable: true }, true],
    [{ isConnected: true, isInternetReachable: undefined }, true],
    [{ isConnected: true, isInternetReachable: false }, false],
    [{ isConnected: false, isInternetReachable: false }, false],
    [{ isConnected: undefined }, false],
  ])('%j means online is %s', async (reported, online) => {
    state.mockResolvedValue(reported as never);
    expect(await createExpoNetworkStatus().isOnline()).toBe(online);
  });

  it('reports changes of the connection and stops listening when asked', () => {
    const remove = jest.fn();
    let notify: (state: unknown) => void = () => undefined;
    jest.mocked(addNetworkStateListener).mockImplementation(((
      callback: (state: unknown) => void,
    ) => {
      notify = callback;
      return { remove };
    }) as never);
    const listener = jest.fn();

    const stop = createExpoNetworkStatus().subscribe(listener);
    notify({ isConnected: false, isInternetReachable: false });
    notify({ isConnected: true, isInternetReachable: true });
    stop();

    expect(listener.mock.calls).toEqual([[false], [true]]);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
