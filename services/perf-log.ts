import { perfSeedCount } from './perf-seed';

/** True only in a performance-test build (one built with EXPO_PUBLIC_PERF_SEED). */
export const PERF_BUILD = perfSeedCount(process.env.EXPO_PUBLIC_PERF_SEED) > 0;

/**
 * Writes a timing line to the device log in a performance-test build, so a cold start can be timed
 * from `adb logcat`. Does nothing in a normal build.
 */
export function logPerf(event: string): void {
  if (PERF_BUILD) console.log(`PERF ${event} ${Date.now()}`);
}
