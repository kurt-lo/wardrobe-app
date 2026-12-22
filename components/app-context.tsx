import { createContext, useContext, type ReactNode } from 'react';
import type { StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';

import type { NetworkStatus } from '@/services/expo-ai-platform';
import type { AiService } from '@/services/ai-service';
import type { PhotoService } from '@/services/photo-service';
import type { AiState } from '@/state/ai-store';
import type { AppearanceState } from '@/state/appearance-store';
import type { ClosetState } from '@/state/closet-store';
import type { ExportState } from '@/state/export-store';
import type { FeedbackState } from '@/state/feedback-store';
import type { WeatherState } from '@/state/weather-store';

export interface AppServices {
  /** AI settings: whether a key is stored and the daily cap. */
  ai: StoreApi<AiState>;
  aiService: AiService;
  appearance: StoreApi<AppearanceState>;
  network: NetworkStatus;
  closet: StoreApi<ClosetState>;
  exporter: StoreApi<ExportState>;
  feedback: StoreApi<FeedbackState>;
  photos: PhotoService;
  weather: StoreApi<WeatherState>;
}

const AppServicesContext = createContext<AppServices | null>(null);

export function AppServicesProvider({
  services,
  children,
}: {
  services: AppServices;
  children: ReactNode;
}) {
  return <AppServicesContext.Provider value={services}>{children}</AppServicesContext.Provider>;
}

function useServices(): AppServices {
  const services = useContext(AppServicesContext);
  if (!services) throw new Error('AppServicesProvider is missing');
  return services;
}

export function useClosetStore<T>(selector: (state: ClosetState) => T): T {
  return useStore(useServices().closet, selector);
}

export function useExportStore<T>(selector: (state: ExportState) => T): T {
  return useStore(useServices().exporter, selector);
}

export function useFeedbackStore<T>(selector: (state: FeedbackState) => T): T {
  return useStore(useServices().feedback, selector);
}

export function useAiStore<T>(selector: (state: AiState) => T): T {
  return useStore(useServices().ai, selector);
}

export function useAppearanceStore<T>(selector: (state: AppearanceState) => T): T {
  return useStore(useServices().appearance, selector);
}

export function useAiService(): AiService {
  return useServices().aiService;
}

export function useNetwork(): NetworkStatus {
  return useServices().network;
}

export function useWeatherStore<T>(selector: (state: WeatherState) => T): T {
  return useStore(useServices().weather, selector);
}

export function usePhotos(): PhotoService {
  return useServices().photos;
}
