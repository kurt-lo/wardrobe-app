import { createContext, useContext, type ReactNode } from 'react';
import type { StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';

import type { PhotoService } from '@/services/photo-service';
import type { ClosetState } from '@/state/closet-store';
import type { FeedbackState } from '@/state/feedback-store';

export interface AppServices {
  closet: StoreApi<ClosetState>;
  feedback: StoreApi<FeedbackState>;
  photos: PhotoService;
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

export function useFeedbackStore<T>(selector: (state: FeedbackState) => T): T {
  return useStore(useServices().feedback, selector);
}

export function usePhotos(): PhotoService {
  return useServices().photos;
}
