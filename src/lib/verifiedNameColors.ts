import type { CSSProperties } from 'react';

export interface VerifiedColorOption {
  id: string;
  name: string;
  kind: 'solid' | 'gradient';
  /** Solid hex color or gradient CSS string */
  value: string;
  /** Preview swatch background */
  swatch: string;
}

export const VERIFIED_NAME_COLORS: VerifiedColorOption[] = [
  // 20 Rich Solid Colors (nc_01 .. nc_20)
  { id: 'nc_01', name: 'Royal Gold', kind: 'solid', value: '#D97706', swatch: '#D97706' },
  { id: 'nc_02', name: 'Imperial Purple', kind: 'solid', value: '#7C3AED', swatch: '#7C3AED' },
  { id: 'nc_03', name: 'Sapphire Blue', kind: 'solid', value: '#2563EB', swatch: '#2563EB' },
  { id: 'nc_04', name: 'Crimson Ruby', kind: 'solid', value: '#DC2626', swatch: '#DC2626' },
  { id: 'nc_05', name: 'Emerald Jade', kind: 'solid', value: '#059669', swatch: '#059669' },
  { id: 'nc_06', name: 'Rose Pink', kind: 'solid', value: '#DB2777', swatch: '#DB2777' },
  { id: 'nc_07', name: 'Cyan Electric', kind: 'solid', value: '#0891B2', swatch: '#0891B2' },
  { id: 'nc_08', name: 'Sunset Orange', kind: 'solid', value: '#EA580C', swatch: '#EA580C' },
  { id: 'nc_09', name: 'Indigo Velvet', kind: 'solid', value: '#4F46E5', swatch: '#4F46E5' },
  { id: 'nc_10', name: 'Magenta Neon', kind: 'solid', value: '#C026D3', swatch: '#C026D3' },
  { id: 'nc_11', name: 'Teal Oasis', kind: 'solid', value: '#0D9488', swatch: '#0D9488' },
  { id: 'nc_12', name: 'Coral Flame', kind: 'solid', value: '#F43F5E', swatch: '#F43F5E' },
  { id: 'nc_13', name: 'Lime Spark', kind: 'solid', value: '#65A30D', swatch: '#65A30D' },
  { id: 'nc_14', name: 'Cobalt Sky', kind: 'solid', value: '#0284C7', swatch: '#0284C7' },
  { id: 'nc_15', name: 'Amber Honey', kind: 'solid', value: '#F59E0B', swatch: '#F59E0B' },
  { id: 'nc_16', name: 'Plum Berry', kind: 'solid', value: '#9333EA', swatch: '#9333EA' },
  { id: 'nc_17', name: 'Forest Mint', kind: 'solid', value: '#10B981', swatch: '#10B981' },
  { id: 'nc_18', name: 'Scarlet Fire', kind: 'solid', value: '#EF4444', swatch: '#EF4444' },
  { id: 'nc_19', name: 'Bronze Copper', kind: 'solid', value: '#B45309', swatch: '#B45309' },
  { id: 'nc_20', name: 'Electric Violet', kind: 'solid', value: '#8B5CF6', swatch: '#8B5CF6' },

  // 30 Exclusive Multi-Stop Gradients (nc_21 .. nc_50)
  {
    id: 'nc_21',
    name: 'Ethio Sunrise',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #10B981 0%, #F59E0B 50%, #EF4444 100%)',
    swatch: 'linear-gradient(135deg, #10B981 0%, #F59E0B 50%, #EF4444 100%)',
  },
  {
    id: 'nc_22',
    name: 'Royal Champagne',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #B45309 0%, #F59E0B 50%, #FDE047 100%)',
    swatch: 'linear-gradient(135deg, #B45309 0%, #F59E0B 50%, #FDE047 100%)',
  },
  {
    id: 'nc_23',
    name: 'Violet Crown',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #5B21B6 0%, #7C3AED 50%, #EC4899 100%)',
    swatch: 'linear-gradient(135deg, #5B21B6 0%, #7C3AED 50%, #EC4899 100%)',
  },
  {
    id: 'nc_24',
    name: 'Blue Nile',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #1D4ED8 0%, #0EA5E9 55%, #22D3EE 100%)',
    swatch: 'linear-gradient(135deg, #1D4ED8 0%, #0EA5E9 55%, #22D3EE 100%)',
  },
  {
    id: 'nc_25',
    name: 'Aurora Borealis',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #059669 0%, #06B6D4 50%, #6366F1 100%)',
    swatch: 'linear-gradient(135deg, #059669 0%, #06B6D4 50%, #6366F1 100%)',
  },
  {
    id: 'nc_26',
    name: 'Rose Gold',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #BE185D 0%, #F43F5E 50%, #FBBF24 100%)',
    swatch: 'linear-gradient(135deg, #BE185D 0%, #F43F5E 50%, #FBBF24 100%)',
  },
  {
    id: 'nc_27',
    name: 'Cyber Neon',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 50%, #06B6D4 100%)',
    swatch: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 50%, #06B6D4 100%)',
  },
  {
    id: 'nc_28',
    name: 'Volcano Ember',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #991B1B 0%, #EA580C 55%, #FACC15 100%)',
    swatch: 'linear-gradient(135deg, #991B1B 0%, #EA580C 55%, #FACC15 100%)',
  },
  {
    id: 'nc_29',
    name: 'Oceanic Pearl',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #0F766E 0%, #0EA5E9 50%, #A855F7 100%)',
    swatch: 'linear-gradient(135deg, #0F766E 0%, #0EA5E9 50%, #A855F7 100%)',
  },
  {
    id: 'nc_30',
    name: 'Rainbow Prism',
    kind: 'gradient',
    value: 'linear-gradient(90deg, #EF4444 0%, #F59E0B 25%, #10B981 50%, #3B82F6 75%, #A855F7 100%)',
    swatch: 'linear-gradient(90deg, #EF4444 0%, #F59E0B 25%, #10B981 50%, #3B82F6 75%, #A855F7 100%)',
  },
  {
    id: 'nc_31',
    name: 'Flamingo Dusk',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #DB2777 0%, #FB7185 50%, #FDBA74 100%)',
    swatch: 'linear-gradient(135deg, #DB2777 0%, #FB7185 50%, #FDBA74 100%)',
  },
  {
    id: 'nc_32',
    name: 'Galaxy Pulse',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #312E81 0%, #7C3AED 50%, #38BDF8 100%)',
    swatch: 'linear-gradient(135deg, #312E81 0%, #7C3AED 50%, #38BDF8 100%)',
  },
  {
    id: 'nc_33',
    name: 'Jade Dragon',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #047857 0%, #10B981 50%, #A3E635 100%)',
    swatch: 'linear-gradient(135deg, #047857 0%, #10B981 50%, #A3E635 100%)',
  },
  {
    id: 'nc_34',
    name: 'Peach Sorbet',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #EA580C 0%, #F43F5E 55%, #D946EF 100%)',
    swatch: 'linear-gradient(135deg, #EA580C 0%, #F43F5E 55%, #D946EF 100%)',
  },
  {
    id: 'nc_35',
    name: 'Diamond Ice',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 50%, #818CF8 100%)',
    swatch: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 50%, #818CF8 100%)',
  },
  {
    id: 'nc_36',
    name: 'Orchid Silk',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #A21CAF 0%, #EC4899 55%, #A855F7 100%)',
    swatch: 'linear-gradient(135deg, #A21CAF 0%, #EC4899 55%, #A855F7 100%)',
  },
  {
    id: 'nc_37',
    name: 'Tangerine Sun',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #C2410C 0%, #F97316 50%, #FDE047 100%)',
    swatch: 'linear-gradient(135deg, #C2410C 0%, #F97316 50%, #FDE047 100%)',
  },
  {
    id: 'nc_38',
    name: 'Midnight Sapphire',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #1E3A8A 0%, #3B82F6 50%, #8B5CF6 100%)',
    swatch: 'linear-gradient(135deg, #1E3A8A 0%, #3B82F6 50%, #8B5CF6 100%)',
  },
  {
    id: 'nc_39',
    name: 'Mint Berry',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #14B8A6 0%, #3B82F6 50%, #EC4899 100%)',
    swatch: 'linear-gradient(135deg, #14B8A6 0%, #3B82F6 50%, #EC4899 100%)',
  },
  {
    id: 'nc_40',
    name: 'Copper Canyon',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #78350F 0%, #D97706 50%, #FB7185 100%)',
    swatch: 'linear-gradient(135deg, #78350F 0%, #D97706 50%, #FB7185 100%)',
  },
  {
    id: 'nc_41',
    name: 'Electric Lime',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #16A34A 0%, #84CC16 55%, #FACC15 100%)',
    swatch: 'linear-gradient(135deg, #16A34A 0%, #84CC16 55%, #FACC15 100%)',
  },
  {
    id: 'nc_42',
    name: 'Velvet Plum',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #581C87 0%, #9333EA 50%, #F472B6 100%)',
    swatch: 'linear-gradient(135deg, #581C87 0%, #9333EA 50%, #F472B6 100%)',
  },
  {
    id: 'nc_43',
    name: 'Tropical Lagoon',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #0D9488 0%, #2DD4BF 50%, #38BDF8 100%)',
    swatch: 'linear-gradient(135deg, #0D9488 0%, #2DD4BF 50%, #38BDF8 100%)',
  },
  {
    id: 'nc_44',
    name: 'Cherry Blossom',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #9F1239 0%, #E11D48 50%, #F9A8D4 100%)',
    swatch: 'linear-gradient(135deg, #9F1239 0%, #E11D48 50%, #F9A8D4 100%)',
  },
  {
    id: 'nc_45',
    name: 'Starlight Silver',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #475569 0%, #94A3B8 50%, #38BDF8 100%)',
    swatch: 'linear-gradient(135deg, #475569 0%, #94A3B8 50%, #38BDF8 100%)',
  },
  {
    id: 'nc_46',
    name: 'Buna Roast',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #7C2D12 0%, #B45309 50%, #F59E0B 100%)',
    swatch: 'linear-gradient(135deg, #7C2D12 0%, #B45309 50%, #F59E0B 100%)',
  },
  {
    id: 'nc_47',
    name: 'Lavender Mist',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #4338CA 0%, #818CF8 50%, #E879F9 100%)',
    swatch: 'linear-gradient(135deg, #4338CA 0%, #818CF8 50%, #E879F9 100%)',
  },
  {
    id: 'nc_48',
    name: 'Neon Coral',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #E11D48 0%, #F97316 50%, #EC4899 100%)',
    swatch: 'linear-gradient(135deg, #E11D48 0%, #F97316 50%, #EC4899 100%)',
  },
  {
    id: 'nc_49',
    name: 'Emerald Crown',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #065F46 0%, #10B981 50%, #FBBF24 100%)',
    swatch: 'linear-gradient(135deg, #065F46 0%, #10B981 50%, #FBBF24 100%)',
  },
  {
    id: 'nc_50',
    name: 'Obsidian Fire',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #7C3AED 0%, #EF4444 50%, #F59E0B 100%)',
    swatch: 'linear-gradient(135deg, #7C3AED 0%, #EF4444 50%, #F59E0B 100%)',
  },

  // 10 Additional Luminous Solids (nc_51 .. nc_60)
  { id: 'nc_51', name: 'Aqua Neon', kind: 'solid', value: '#22D3EE', swatch: '#22D3EE' },
  { id: 'nc_52', name: 'Bubblegum Glow', kind: 'solid', value: '#F472B6', swatch: '#F472B6' },
  { id: 'nc_53', name: 'Champagne Gold', kind: 'solid', value: '#FBBF24', swatch: '#FBBF24' },
  { id: 'nc_54', name: 'Orchid Lilac', kind: 'solid', value: '#E879F9', swatch: '#E879F9' },
  { id: 'nc_55', name: 'Electric Mint', kind: 'solid', value: '#34D399', swatch: '#34D399' },
  { id: 'nc_56', name: 'Sky Azure', kind: 'solid', value: '#38BDF8', swatch: '#38BDF8' },
  { id: 'nc_57', name: 'Ruby Peach', kind: 'solid', value: '#FB7185', swatch: '#FB7185' },
  { id: 'nc_58', name: 'Sunburst Mango', kind: 'solid', value: '#FB923C', swatch: '#FB923C' },
  { id: 'nc_59', name: 'Periwinkle Glow', kind: 'solid', value: '#818CF8', swatch: '#818CF8' },
  { id: 'nc_60', name: 'Citrus Neon', kind: 'solid', value: '#A3E635', swatch: '#A3E635' },

  // 20 Luxury Signature Gradients (nc_61 .. nc_80)
  {
    id: 'nc_61',
    name: 'Holographic Silk',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #F472B6 0%, #A78BFA 45%, #38BDF8 100%)',
    swatch: 'linear-gradient(135deg, #F472B6 0%, #A78BFA 45%, #38BDF8 100%)',
  },
  {
    id: 'nc_62',
    name: 'Golden Sunset',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FDE047 0%, #F97316 50%, #DB2777 100%)',
    swatch: 'linear-gradient(135deg, #FDE047 0%, #F97316 50%, #DB2777 100%)',
  },
  {
    id: 'nc_63',
    name: 'Cyber Lime',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #22D3EE 0%, #34D399 50%, #A3E635 100%)',
    swatch: 'linear-gradient(135deg, #22D3EE 0%, #34D399 50%, #A3E635 100%)',
  },
  {
    id: 'nc_64',
    name: 'Imperial Ruby',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 50%, #9333EA 100%)',
    swatch: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 50%, #9333EA 100%)',
  },
  {
    id: 'nc_65',
    name: 'Northern Lights',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #34D399 0%, #38BDF8 50%, #A855F7 100%)',
    swatch: 'linear-gradient(135deg, #34D399 0%, #38BDF8 50%, #A855F7 100%)',
  },
  {
    id: 'nc_66',
    name: 'Velvet Gold',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FBBF24 0%, #EA580C 50%, #991B1B 100%)',
    swatch: 'linear-gradient(135deg, #FBBF24 0%, #EA580C 50%, #991B1B 100%)',
  },
  {
    id: 'nc_67',
    name: 'Plasma Horizon',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #6366F1 0%, #EC4899 50%, #FBBF24 100%)',
    swatch: 'linear-gradient(135deg, #6366F1 0%, #EC4899 50%, #FBBF24 100%)',
  },
  {
    id: 'nc_68',
    name: 'Peacock Sapphire',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 50%, #6366F1 100%)',
    swatch: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 50%, #6366F1 100%)',
  },
  {
    id: 'nc_69',
    name: 'Berry Frost',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #E879F9 0%, #C026D3 50%, #4F46E5 100%)',
    swatch: 'linear-gradient(135deg, #E879F9 0%, #C026D3 50%, #4F46E5 100%)',
  },
  {
    id: 'nc_70',
    name: 'Oromo Oasis',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #16A34A 0%, #FACC15 50%, #DC2626 100%)',
    swatch: 'linear-gradient(135deg, #16A34A 0%, #FACC15 50%, #DC2626 100%)',
  },
  {
    id: 'nc_71',
    name: 'Mango Berry',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FDE047 0%, #FB7185 50%, #C026D3 100%)',
    swatch: 'linear-gradient(135deg, #FDE047 0%, #FB7185 50%, #C026D3 100%)',
  },
  {
    id: 'nc_72',
    name: 'Diamond Aurora',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #7DD3FC 0%, #818CF8 50%, #F472B6 100%)',
    swatch: 'linear-gradient(135deg, #7DD3FC 0%, #818CF8 50%, #F472B6 100%)',
  },
  {
    id: 'nc_73',
    name: 'Emerald Diamond',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #38BDF8 100%)',
    swatch: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #38BDF8 100%)',
  },
  {
    id: 'nc_74',
    name: 'Fire Opal',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FB923C 0%, #F43F5E 50%, #BE185D 100%)',
    swatch: 'linear-gradient(135deg, #FB923C 0%, #F43F5E 50%, #BE185D 100%)',
  },
  {
    id: 'nc_75',
    name: 'Royal Mirage',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #A855F7 0%, #6366F1 50%, #22D3EE 100%)',
    swatch: 'linear-gradient(135deg, #A855F7 0%, #6366F1 50%, #22D3EE 100%)',
  },
  {
    id: 'nc_76',
    name: 'Sakura Gold',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FBCFE8 0%, #F472B6 50%, #F59E0B 100%)',
    swatch: 'linear-gradient(135deg, #FBCFE8 0%, #F472B6 50%, #F59E0B 100%)',
  },
  {
    id: 'nc_77',
    name: 'Electric Galaxy',
    kind: 'gradient',
    value: 'linear-gradient(90deg, #38BDF8 0%, #8B5CF6 35%, #EC4899 70%, #FBBF24 100%)',
    swatch: 'linear-gradient(90deg, #38BDF8 0%, #8B5CF6 35%, #EC4899 70%, #FBBF24 100%)',
  },
  {
    id: 'nc_78',
    name: 'Gold & Cyan',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #FACC15 0%, #34D399 50%, #06B6D4 100%)',
    swatch: 'linear-gradient(135deg, #FACC15 0%, #34D399 50%, #06B6D4 100%)',
  },
  {
    id: 'nc_79',
    name: 'Crimson Crown',
    kind: 'gradient',
    value: 'linear-gradient(135deg, #EF4444 0%, #EC4899 50%, #FBBF24 100%)',
    swatch: 'linear-gradient(135deg, #EF4444 0%, #EC4899 50%, #FBBF24 100%)',
  },
  {
    id: 'nc_80',
    name: 'Platinum Prism',
    kind: 'gradient',
    value: 'linear-gradient(90deg, #F472B6 0%, #FBBF24 25%, #34D399 50%, #38BDF8 75%, #A78BFA 100%)',
    swatch: 'linear-gradient(90deg, #F472B6 0%, #FBBF24 25%, #34D399 50%, #38BDF8 75%, #A78BFA 100%)',
  },
];

const COLOR_MAP = new Map<string, VerifiedColorOption>(
  VERIFIED_NAME_COLORS.map((c) => [c.id, c])
);

export function isValidVerifiedNameColorId(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return value === 'default' || COLOR_MAP.has(value);
}

export function getVerifiedNameColorOption(colorId?: string | null): VerifiedColorOption | null {
  if (!colorId || colorId === 'default') return null;
  return COLOR_MAP.get(colorId) || null;
}

export function buildTextStyleFromColorOption(
  option: VerifiedColorOption | null,
  options?: { onColoredSurface?: boolean }
): CSSProperties {
  if (!option) return {};
  if (option.kind === 'gradient') {
    return {
      backgroundImage: option.value,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      ...(options?.onColoredSurface
        ? { filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45))' }
        : {}),
    };
  }
  return {
    color: option.value,
    ...(options?.onColoredSurface
      ? { textShadow: '0 1px 2px rgba(0, 0, 0, 0.35)' }
      : {}),
  };
}

/**
 * Strictly applies Verified Name Color only when `isVerifiedActive` is true.
 * Automatically reverts to default styling if subscription expires, and restores upon renewal.
 */
export function resolveActiveNameColorStyle(
  colorId: string | null | undefined,
  isVerifiedActive: boolean,
  options?: { onColoredSurface?: boolean }
): CSSProperties {
  if (!isVerifiedActive) return {};
  const opt = getVerifiedNameColorOption(colorId);
  return buildTextStyleFromColorOption(opt, options);
}

/**
 * Resolves styling for a Post's custom text color (`nc_01`..`nc_80`).
 */
export function resolvePostTextColorStyle(colorId?: string | null): CSSProperties {
  const opt = getVerifiedNameColorOption(colorId);
  return buildTextStyleFromColorOption(opt);
}
