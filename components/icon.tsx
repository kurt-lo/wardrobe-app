import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

/** The icons the app uses, by meaning, so one can be swapped in one place. */
const GLYPHS = {
  add: 'plus',
  back: 'arrow-left',
  closet: 'hanger',
  filters: 'tune-variant',
  favorite: 'heart',
  heart: 'heart-outline',
  outfits: 'view-grid-outline',
  refresh: 'refresh',
  reject: 'thumb-down-outline',
  settings: 'cog-outline',
  today: 'white-balance-sunny',
} as const;

export type IconName = keyof typeof GLYPHS;

/** Decorative: the control around it carries the accessible name. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <MaterialCommunityIcons
      name={GLYPHS[name]}
      size={size}
      color={color}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
