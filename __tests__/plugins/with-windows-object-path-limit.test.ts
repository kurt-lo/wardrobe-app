import { addObjectPathLimit } from '../../plugins/with-windows-object-path-limit';

const GRADLE = `android {
    defaultConfig {
        applicationId 'com.wardrobe.app'
    }
}
`;

describe('Windows object path limit (config plugin)', () => {
  it('adds the CMake limit inside defaultConfig', () => {
    expect(addObjectPathLimit(GRADLE)).toBe(`android {
    defaultConfig {
        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=250" } }
        applicationId 'com.wardrobe.app'
    }
}
`);
  });

  it('changes nothing when the limit is already there', () => {
    const once = addObjectPathLimit(GRADLE);
    expect(addObjectPathLimit(once)).toBe(once);
  });

  it('fails clearly when the template has no defaultConfig', () => {
    expect(() => addObjectPathLimit('android {}')).toThrow('no defaultConfig');
  });
});
