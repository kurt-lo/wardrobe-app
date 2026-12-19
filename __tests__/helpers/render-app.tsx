import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { AppServicesProvider } from '@/components/app-context';

import { createTestApp, type FakePhotos } from './test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

/** Renders `ui` against an app that already exists, for tests that set data up first. */
export async function renderWithApp(ui: ReactElement, app: TestApp) {
  const view = await render(
    <AppServicesProvider services={app.services}>{ui}</AppServicesProvider>,
  );
  return { ...app, ...view };
}

/** Renders `ui` inside the app's services: an in-memory database and a fake photo service. */
export async function renderApp(ui: ReactElement, photos?: FakePhotos) {
  return renderWithApp(ui, await createTestApp(photos));
}
