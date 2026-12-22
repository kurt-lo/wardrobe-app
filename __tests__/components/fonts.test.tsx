import { render, screen } from '@testing-library/react-native';
import { loadAsync } from 'expo-font';
import { StyleSheet } from 'react-native';

import { fontFamilyFor, loadFonts } from '@/components/fonts';
import { Text } from '@/components/themed';

describe('App fonts', () => {
  it.each([
    ['body', {}, 'Figtree_400Regular'],
    ['body', { fontStyle: 'italic' }, 'Figtree_400Regular_Italic'],
    ['body', { fontWeight: '600' }, 'Figtree_600SemiBold'],
    ['body', { fontWeight: 'bold' }, 'Figtree_700Bold'],
    ['display', {}, 'Fraunces_500Medium'],
    ['display', { fontWeight: '600' }, 'Fraunces_600SemiBold'],
  ] as const)('%s text with %j uses %s', (variant, style, family) => {
    expect(fontFamilyFor(variant, style)).toBe(family);
  });

  it('loads every font file that text can ask for', async () => {
    await loadFonts();
    const loaded = Object.keys(jest.mocked(loadAsync).mock.calls[0][0] as object);
    const asked = (['body', 'display'] as const).flatMap((variant) =>
      (['400', '600', '700'] as const).flatMap((fontWeight) =>
        (['normal', 'italic'] as const).map((fontStyle) =>
          fontFamilyFor(variant, { fontWeight, fontStyle }),
        ),
      ),
    );
    expect(loaded).toEqual(expect.arrayContaining(asked));
  });

  it('opens without the fonts when they cannot be read', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.mocked(loadAsync).mockRejectedValueOnce(new Error('unreadable'));
    await expect(loadFonts()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('does not ask the system to embolden a font that is already bold', async () => {
    await render(<Text style={{ fontWeight: '700' }}>Closet</Text>);
    expect(StyleSheet.flatten(screen.getByText('Closet').props.style)).toMatchObject({
      fontFamily: 'Figtree_700Bold',
      fontWeight: 'normal',
    });
  });
});
