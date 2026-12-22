import '@testing-library/react-native/matchers';

// Screens read the safe area. Tests have no device, so there are no insets.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

// Icons are decorative and load a font file, which tests do not need.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: () => null,
}));

// Font files are not read in tests. The names still reach the styles.
jest.mock('expo-font', () => ({ loadAsync: jest.fn(async () => undefined) }));
