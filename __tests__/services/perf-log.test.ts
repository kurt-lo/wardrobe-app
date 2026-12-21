describe('performance log', () => {
  const load = (setting: string | undefined) => {
    jest.resetModules();
    if (setting === undefined) delete process.env.EXPO_PUBLIC_PERF_SEED;
    else process.env.EXPO_PUBLIC_PERF_SEED = setting;
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh copy per test
    return require('@/services/perf-log') as typeof import('@/services/perf-log');
  };

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_PERF_SEED;
    jest.restoreAllMocks();
  });

  it('writes nothing in a normal build', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const { logPerf, PERF_BUILD } = load(undefined);
    logPerf('closet_ready');
    expect(PERF_BUILD).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it('writes a timestamped PERF line in a performance build', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const { logPerf, PERF_BUILD } = load('1000');
    logPerf('closet_ready');
    expect(PERF_BUILD).toBe(true);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^PERF closet_ready \d+$/));
  });
});
