import { UserProfile, VerifiedProfileThemeId } from '../types';

export interface VerifiedProfileTheme {
  id: VerifiedProfileThemeId;
  name: string;
  subtitle: string;
  badgeText: string;
  coverGradient: string;
  coverOverlayClass: string;
  cardSurfaceClass: string;
  cardBorderClass: string;
  avatarRingClass: string;
  handleTextClass: string;
  accentChipClass: string;
  previewSwatchClass: string;
  isPremiumExclusive: boolean;
}

export const VERIFIED_PROFILE_THEME_IDS: VerifiedProfileThemeId[] = [
  'default',
  'royal_gold',
  'sapphire_crown',
  'emerald_aurora',
  'crimson_velvet',
  'obsidian_luxe',
];

export const VERIFIED_PROFILE_THEMES: VerifiedProfileTheme[] = [
  {
    id: 'default',
    name: 'Classic Ethio Purple',
    subtitle: 'Standard Ethio Chat profile design',
    badgeText: 'Standard',
    coverGradient: 'from-[#503cb3] via-[#7560DF] to-[#9986fa]',
    coverOverlayClass: 'opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]',
    cardSurfaceClass: 'bg-white dark:bg-[#16132b]',
    cardBorderClass: 'border-t border-slate-200/80 dark:border-purple-950/40',
    avatarRingClass: 'ring-4 ring-white dark:ring-[#16132b]',
    handleTextClass: 'text-[#7560DF] dark:text-[#A798F8]',
    accentChipClass: 'bg-[#7560DF]/15 text-[#7560DF] dark:text-[#B09EFC] border-[#7560DF]/30',
    previewSwatchClass: 'from-[#503cb3] via-[#7560DF] to-[#9986fa]',
    isPremiumExclusive: false,
  },
  {
    id: 'royal_gold',
    name: 'Royal Gold Prestige',
    subtitle: 'Champagne & gilded crown aura for Verified creators',
    badgeText: 'Exclusive',
    coverGradient: 'from-amber-700 via-amber-500 to-yellow-300',
    coverOverlayClass: 'opacity-25 bg-[radial-gradient(#fff7d6_1.2px,transparent_1.2px)] [background-size:14px_14px]',
    cardSurfaceClass: 'bg-gradient-to-b from-amber-50/90 via-white to-white dark:from-[#261e10] dark:via-[#17132b] dark:to-[#16132b]',
    cardBorderClass: 'border-t-2 border-amber-400/70 dark:border-amber-500/50',
    avatarRingClass: 'ring-4 ring-amber-400 dark:ring-amber-400',
    handleTextClass: 'text-amber-700 dark:text-amber-300',
    accentChipClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40',
    previewSwatchClass: 'from-amber-600 via-amber-400 to-yellow-300',
    isPremiumExclusive: true,
  },
  {
    id: 'sapphire_crown',
    name: 'Sapphire Crown',
    subtitle: 'Deep cobalt & verified blue radiance',
    badgeText: 'Exclusive',
    coverGradient: 'from-slate-900 via-blue-700 to-cyan-400',
    coverOverlayClass: 'opacity-25 bg-[radial-gradient(#e0f2fe_1px,transparent_1px)] [background-size:16px_16px]',
    cardSurfaceClass: 'bg-gradient-to-b from-sky-50/85 via-white to-white dark:from-[#121f38] dark:via-[#15152c] dark:to-[#16132b]',
    cardBorderClass: 'border-t-2 border-sky-400/70 dark:border-sky-500/50',
    avatarRingClass: 'ring-4 ring-sky-400 dark:ring-cyan-400',
    handleTextClass: 'text-blue-600 dark:text-sky-300',
    accentChipClass: 'bg-sky-500/15 text-blue-700 dark:text-sky-300 border-sky-400/40',
    previewSwatchClass: 'from-blue-800 via-blue-500 to-cyan-400',
    isPremiumExclusive: true,
  },
  {
    id: 'emerald_aurora',
    name: 'Emerald Aurora',
    subtitle: 'Vibrant emerald silk & luminous jade accents',
    badgeText: 'Exclusive',
    coverGradient: 'from-emerald-900 via-emerald-600 to-teal-300',
    coverOverlayClass: 'opacity-20 bg-[radial-gradient(#d1fae5_1.2px,transparent_1.2px)] [background-size:15px_15px]',
    cardSurfaceClass: 'bg-gradient-to-b from-emerald-50/80 via-white to-white dark:from-[#102622] dark:via-[#141a29] dark:to-[#16132b]',
    cardBorderClass: 'border-t-2 border-emerald-400/70 dark:border-emerald-500/50',
    avatarRingClass: 'ring-4 ring-emerald-400 dark:ring-emerald-400',
    handleTextClass: 'text-emerald-700 dark:text-emerald-300',
    accentChipClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
    previewSwatchClass: 'from-emerald-700 via-emerald-500 to-teal-300',
    isPremiumExclusive: true,
  },
  {
    id: 'crimson_velvet',
    name: 'Crimson Velvet',
    subtitle: 'Imperial ruby & rose-gold executive frame',
    badgeText: 'Exclusive',
    coverGradient: 'from-rose-900 via-rose-600 to-orange-400',
    coverOverlayClass: 'opacity-20 bg-[radial-gradient(#ffe4e6_1.2px,transparent_1.2px)] [background-size:16px_16px]',
    cardSurfaceClass: 'bg-gradient-to-b from-rose-50/80 via-white to-white dark:from-[#291220] dark:via-[#19142b] dark:to-[#16132b]',
    cardBorderClass: 'border-t-2 border-rose-400/70 dark:border-rose-500/50',
    avatarRingClass: 'ring-4 ring-rose-400 dark:ring-rose-400',
    handleTextClass: 'text-rose-600 dark:text-rose-300',
    accentChipClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40',
    previewSwatchClass: 'from-rose-800 via-rose-500 to-amber-400',
    isPremiumExclusive: true,
  },
  {
    id: 'obsidian_luxe',
    name: 'Obsidian Luxe',
    subtitle: 'Midnight carbon surface with platinum trim',
    badgeText: 'Exclusive',
    coverGradient: 'from-slate-950 via-indigo-950 to-slate-800',
    coverOverlayClass: 'opacity-30 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px]',
    cardSurfaceClass: 'bg-gradient-to-b from-slate-100 via-white to-white dark:from-[#12131f] dark:via-[#141326] dark:to-[#121022]',
    cardBorderClass: 'border-t-2 border-slate-400/80 dark:border-indigo-400/50',
    avatarRingClass: 'ring-4 ring-slate-700 dark:ring-indigo-300',
    handleTextClass: 'text-slate-700 dark:text-indigo-300',
    accentChipClass: 'bg-slate-900/10 text-slate-800 dark:bg-indigo-400/15 dark:text-indigo-200 border-slate-400/40',
    previewSwatchClass: 'from-slate-950 via-indigo-900 to-slate-600',
    isPremiumExclusive: true,
  },
];

export function isValidVerifiedProfileThemeId(value: unknown): value is VerifiedProfileThemeId {
  return (
    typeof value === 'string' &&
    VERIFIED_PROFILE_THEME_IDS.includes(value as VerifiedProfileThemeId)
  );
}

export function getVerifiedProfileThemeById(themeId?: string | null): VerifiedProfileTheme {
  return (
    VERIFIED_PROFILE_THEMES.find((t) => t.id === themeId) || VERIFIED_PROFILE_THEMES[0]
  );
}

/**
 * Enforces Verified subscription access control:
 * - Only returns an exclusive profile theme when `isVerifiedActive` is true.
 * - Automatically falls back to the standard theme when the subscription expires.
 * - Automatically restores the user's saved theme when renewed.
 */
export function resolveActiveVerifiedProfileTheme(
  user: Pick<UserProfile, 'verifiedProfileTheme'> | null | undefined,
  isVerifiedActive: boolean
): VerifiedProfileTheme {
  if (!isVerifiedActive) {
    return VERIFIED_PROFILE_THEMES[0];
  }
  return getVerifiedProfileThemeById(user?.verifiedProfileTheme || 'royal_gold');
}

export function isSearchPriorityActiveForUser(
  user: Pick<UserProfile, 'verifiedSearchPriority'> | null | undefined,
  isVerifiedActive: boolean
): boolean {
  if (!isVerifiedActive) return false;
  return user?.verifiedSearchPriority !== false;
}

export function isFeaturedProfileActiveForUser(
  user: Pick<UserProfile, 'verifiedFeaturedProfile'> | null | undefined,
  isVerifiedActive: boolean
): boolean {
  if (!isVerifiedActive) return false;
  return user?.verifiedFeaturedProfile !== false;
}
