import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

describe('placeholder home screen', () => {
  it('renders the app title', async () => {
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Wardrobe' })).toBeTruthy();
  });
});
