import { formatCity, isCity, locationKey, type City } from '@/domain/city';

const berlin: City = {
  name: 'Berlin',
  region: 'Berlin',
  country: 'Germany',
  latitude: 52.52,
  longitude: 13.405,
};

describe('city helpers', () => {
  it('names a city with its region and country, without repeating itself', () => {
    expect(formatCity(berlin)).toBe('Berlin, Germany');
    expect(
      formatCity({ ...berlin, name: 'Paris', region: 'Île-de-France', country: 'France' }),
    ).toBe('Paris, Île-de-France, France');
    expect(formatCity({ ...berlin, region: null, country: null })).toBe('Berlin');
  });

  it('keys a location by coordinates rounded to about a kilometre', () => {
    expect(locationKey({ latitude: 52.5200066, longitude: 13.404954 })).toBe('52.52,13.40');
    expect(locationKey({ latitude: 52.5249, longitude: 13.4049 })).toBe('52.52,13.40');
    expect(locationKey({ latitude: -33.8688, longitude: 151.2093 })).toBe('-33.87,151.21');
  });

  it('never writes a negative zero, so places just either side of the equator share a key', () => {
    expect(locationKey({ latitude: -0.001, longitude: 0.004 })).toBe('0.00,0.00');
    expect(locationKey({ latitude: 0.001, longitude: -0.004 })).toBe('0.00,0.00');
  });

  it('recognises a stored city and rejects anything else', () => {
    expect(isCity(berlin)).toBe(true);
    expect(isCity({ ...berlin, region: null, country: null })).toBe(true);
    expect(isCity(null)).toBe(false);
    expect(isCity('Berlin')).toBe(false);
    expect(isCity({ name: 'Berlin' })).toBe(false);
    expect(isCity({ ...berlin, latitude: '52.5' })).toBe(false);
    expect(isCity({ ...berlin, latitude: 95 })).toBe(false);
    expect(isCity({ ...berlin, longitude: Number.NaN })).toBe(false);
    expect(isCity({ ...berlin, name: '' })).toBe(false);
  });
});
