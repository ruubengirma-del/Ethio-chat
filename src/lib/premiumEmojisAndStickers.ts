export type EmojiCategoryId =
  | 'all'
  | 'expressions'
  | 'love_gestures'
  | 'flags'
  | 'animals_nature'
  | 'food_party'
  | 'symbols_vip';

export interface PremiumInlineEmoji {
  id: string;
  label: string;
  emoji: string;
  category: Exclude<EmojiCategoryId, 'all'>;
  gradient: string;
  glow: string;
  anim: 'pulse' | 'bounce' | 'float' | 'spin' | 'wiggle';
}

export type StickerCategoryId =
  | 'vip'
  | 'reactions'
  | 'love'
  | 'vibe'
  | 'pride'
  | 'fun'
  | 'greetings'
  | 'animals';

export interface PremiumSticker {
  id: string;
  label: string;
  caption: string;
  emoji: string;
  accentEmoji?: string;
  category: StickerCategoryId;
  bgFrom: string;
  bgTo: string;
  borderColor: string;
  badgeColor: string;
}

export const EMOJI_CATEGORIES: Array<{ id: EmojiCategoryId; label: string; icon: string }> = [
  { id: 'all', label: 'All', icon: '✨' },
  { id: 'expressions', label: 'Faces', icon: '😎' },
  { id: 'love_gestures', label: 'Love', icon: '💖' },
  { id: 'flags', label: 'Flags', icon: '🌍' },
  { id: 'animals_nature', label: 'Nature', icon: '🦁' },
  { id: 'food_party', label: 'Food & Fun', icon: '☕' },
  { id: 'symbols_vip', label: 'VIP', icon: '👑' },
];

export const STICKER_CATEGORIES: Array<{ id: StickerCategoryId; label: string; icon: string }> = [
  { id: 'vip', label: 'VIP', icon: '👑' },
  { id: 'reactions', label: 'Reactions', icon: '🔥' },
  { id: 'love', label: 'Love', icon: '💖' },
  { id: 'vibe', label: 'Vibe', icon: '☕' },
  { id: 'pride', label: 'Ethio & World', icon: '🌍' },
  { id: 'greetings', label: 'Greetings', icon: '👋' },
  { id: 'animals', label: 'Animals', icon: '🦁' },
  { id: 'fun', label: 'Fun', icon: '😎' },
];

export const VERIFIED_PREMIUM_EMOJIS: PremiumInlineEmoji[] = [
  // VIP & Symbols (18)
  { id: 'pe_crown', label: 'Royal Crown', emoji: '👑', category: 'symbols_vip', gradient: 'from-amber-400 via-yellow-300 to-orange-500', glow: 'rgba(245,158,11,0.55)', anim: 'float' },
  { id: 'pe_fire', label: 'VIP Fire', emoji: '🔥', category: 'symbols_vip', gradient: 'from-orange-500 via-rose-500 to-amber-400', glow: 'rgba(249,115,22,0.55)', anim: 'pulse' },
  { id: 'pe_star', label: 'Star Glow', emoji: '🌟', category: 'symbols_vip', gradient: 'from-yellow-400 via-amber-300 to-orange-400', glow: 'rgba(250,204,21,0.55)', anim: 'spin' },
  { id: 'pe_diamond', label: 'Diamond', emoji: '💎', category: 'symbols_vip', gradient: 'from-cyan-400 via-sky-400 to-blue-600', glow: 'rgba(56,189,248,0.55)', anim: 'float' },
  { id: 'pe_rocket', label: 'Rocket', emoji: '🚀', category: 'symbols_vip', gradient: 'from-indigo-500 via-violet-500 to-rose-500', glow: 'rgba(139,92,246,0.55)', anim: 'bounce' },
  { id: 'pe_spark', label: 'Magic Spark', emoji: '✨', category: 'symbols_vip', gradient: 'from-violet-400 via-fuchsia-400 to-amber-300', glow: 'rgba(192,132,252,0.55)', anim: 'pulse' },
  { id: 'pe_bolt', label: 'Flash Bolt', emoji: '⚡', category: 'symbols_vip', gradient: 'from-amber-400 via-yellow-300 to-sky-400', glow: 'rgba(251,191,36,0.55)', anim: 'wiggle' },
  { id: 'pe_100', label: '100 Pure', emoji: '💯', category: 'symbols_vip', gradient: 'from-red-500 via-rose-500 to-orange-500', glow: 'rgba(239,68,68,0.5)', anim: 'bounce' },
  { id: 'pe_trophy', label: 'Trophy', emoji: '🏆', category: 'symbols_vip', gradient: 'from-amber-500 via-yellow-400 to-amber-600', glow: 'rgba(245,158,11,0.55)', anim: 'float' },
  { id: 'pe_gem', label: 'Blue Badge', emoji: '💠', category: 'symbols_vip', gradient: 'from-blue-500 via-cyan-400 to-indigo-500', glow: 'rgba(59,130,246,0.55)', anim: 'spin' },
  { id: 'pe_check', label: 'Verified Star', emoji: '☑️', category: 'symbols_vip', gradient: 'from-sky-500 via-blue-500 to-indigo-500', glow: 'rgba(14,165,233,0.55)', anim: 'pulse' },
  { id: 'pe_medal', label: 'Gold Medal', emoji: '🥇', category: 'symbols_vip', gradient: 'from-amber-400 via-yellow-400 to-orange-500', glow: 'rgba(245,158,11,0.55)', anim: 'bounce' },
  { id: 'pe_money_bag', label: 'Prosperity', emoji: '💰', category: 'symbols_vip', gradient: 'from-emerald-500 via-amber-400 to-yellow-500', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_key', label: 'VIP Key', emoji: '🔑', category: 'symbols_vip', gradient: 'from-amber-500 via-yellow-300 to-amber-600', glow: 'rgba(245,158,11,0.5)', anim: 'wiggle' },
  { id: 'pe_shield', label: 'Royal Shield', emoji: '🛡️', category: 'symbols_vip', gradient: 'from-sky-500 via-indigo-500 to-slate-600', glow: 'rgba(59,130,246,0.5)', anim: 'pulse' },
  { id: 'pe_globe', label: 'Global VIP', emoji: '🌍', category: 'symbols_vip', gradient: 'from-emerald-500 via-sky-500 to-indigo-500', glow: 'rgba(14,165,233,0.5)', anim: 'spin' },
  { id: 'pe_boom', label: 'Big Impact', emoji: '💥', category: 'symbols_vip', gradient: 'from-red-500 via-orange-500 to-yellow-400', glow: 'rgba(239,68,68,0.55)', anim: 'pulse' },
  { id: 'pe_megaphone', label: 'Alert', emoji: '📢', category: 'symbols_vip', gradient: 'from-rose-500 via-purple-500 to-indigo-500', glow: 'rgba(244,63,94,0.5)', anim: 'wiggle' },

  // Expressions & Faces (22)
  { id: 'pe_lol', label: 'Cry Laugh', emoji: '😂', category: 'expressions', gradient: 'from-amber-400 via-sky-400 to-indigo-500', glow: 'rgba(59,130,246,0.5)', anim: 'bounce' },
  { id: 'pe_rofl', label: 'Rolling Laugh', emoji: '🤣', category: 'expressions', gradient: 'from-amber-400 via-orange-400 to-pink-500', glow: 'rgba(249,115,22,0.5)', anim: 'wiggle' },
  { id: 'pe_kiss', label: 'Sweet Kiss', emoji: '😘', category: 'expressions', gradient: 'from-rose-500 via-pink-400 to-purple-500', glow: 'rgba(244,63,94,0.5)', anim: 'wiggle' },
  { id: 'pe_heart_eyes', label: 'Heart Eyes', emoji: '😍', category: 'expressions', gradient: 'from-pink-500 via-rose-500 to-amber-400', glow: 'rgba(236,72,153,0.55)', anim: 'pulse' },
  { id: 'pe_star_eyes', label: 'Star Struck', emoji: '🤩', category: 'expressions', gradient: 'from-amber-400 via-fuchsia-500 to-indigo-500', glow: 'rgba(217,70,239,0.5)', anim: 'bounce' },
  { id: 'pe_party', label: 'Party Pop', emoji: '🥳', category: 'expressions', gradient: 'from-fuchsia-500 via-amber-400 to-emerald-400', glow: 'rgba(217,70,239,0.5)', anim: 'wiggle' },
  { id: 'pe_angel', label: 'Angel Halo', emoji: '😇', category: 'expressions', gradient: 'from-sky-300 via-amber-200 to-indigo-400', glow: 'rgba(125,211,252,0.55)', anim: 'float' },
  { id: 'pe_cool', label: 'VIP Shades', emoji: '😎', category: 'expressions', gradient: 'from-slate-800 via-violet-500 to-cyan-400', glow: 'rgba(139,92,246,0.5)', anim: 'wiggle' },
  { id: 'pe_mindblown', label: 'Mind Blown', emoji: '🤯', category: 'expressions', gradient: 'from-orange-500 via-pink-500 to-purple-600', glow: 'rgba(236,72,153,0.55)', anim: 'pulse' },
  { id: 'pe_wink', label: 'Playful Wink', emoji: '😉', category: 'expressions', gradient: 'from-amber-400 via-pink-400 to-purple-500', glow: 'rgba(244,114,182,0.5)', anim: 'wiggle' },
  { id: 'pe_smiling', label: 'Warm Smile', emoji: '😊', category: 'expressions', gradient: 'from-rose-400 via-amber-300 to-pink-500', glow: 'rgba(251,113,133,0.5)', anim: 'float' },
  { id: 'pe_pleading', label: 'Cute Eyes', emoji: '🥺', category: 'expressions', gradient: 'from-sky-400 via-purple-400 to-pink-400', glow: 'rgba(168,85,247,0.5)', anim: 'pulse' },
  { id: 'pe_cry', label: 'Emotional', emoji: '😭', category: 'expressions', gradient: 'from-sky-500 via-blue-500 to-indigo-600', glow: 'rgba(59,130,246,0.5)', anim: 'bounce' },
  { id: 'pe_thinking', label: 'Thinking', emoji: '🤔', category: 'expressions', gradient: 'from-amber-500 via-teal-400 to-sky-500', glow: 'rgba(20,184,166,0.5)', anim: 'wiggle' },
  { id: 'pe_shh', label: 'Secret', emoji: '🤫', category: 'expressions', gradient: 'from-purple-500 via-indigo-500 to-slate-600', glow: 'rgba(139,92,246,0.5)', anim: 'float' },
  { id: 'pe_nerd', label: 'Smart Mode', emoji: '🤓', category: 'expressions', gradient: 'from-cyan-500 via-blue-500 to-emerald-400', glow: 'rgba(6,182,212,0.5)', anim: 'bounce' },
  { id: 'pe_angry', label: 'Fierce', emoji: '😤', category: 'expressions', gradient: 'from-red-600 via-orange-500 to-amber-500', glow: 'rgba(220,38,38,0.5)', anim: 'wiggle' },
  { id: 'pe_sleep', label: 'Sleepy', emoji: '😴', category: 'expressions', gradient: 'from-indigo-500 via-blue-400 to-purple-500', glow: 'rgba(99,102,241,0.45)', anim: 'float' },
  { id: 'pe_crazy', label: 'Goofy Fun', emoji: '🤪', category: 'expressions', gradient: 'from-pink-500 via-amber-400 to-lime-400', glow: 'rgba(236,72,153,0.5)', anim: 'wiggle' },
  { id: 'pe_salute', label: 'Salute', emoji: '🫡', category: 'expressions', gradient: 'from-emerald-500 via-amber-400 to-sky-500', glow: 'rgba(16,185,129,0.5)', anim: 'pulse' },
  { id: 'pe_melting', label: 'Melting Smile', emoji: '🫠', category: 'expressions', gradient: 'from-amber-400 via-orange-400 to-rose-400', glow: 'rgba(251,146,60,0.5)', anim: 'float' },
  { id: 'pe_eyes', label: 'Look Now', emoji: '👀', category: 'expressions', gradient: 'from-sky-400 via-indigo-500 to-purple-500', glow: 'rgba(99,102,241,0.5)', anim: 'wiggle' },

  // Love & Hands / Gestures (18)
  { id: 'pe_heart', label: 'Glowing Heart', emoji: '💖', category: 'love_gestures', gradient: 'from-pink-500 via-rose-400 to-fuchsia-500', glow: 'rgba(236,72,153,0.55)', anim: 'pulse' },
  { id: 'pe_red_heart', label: 'Pure Heart', emoji: '❤️', category: 'love_gestures', gradient: 'from-red-600 via-rose-500 to-pink-500', glow: 'rgba(225,29,72,0.55)', anim: 'pulse' },
  { id: 'pe_heart_fire', label: 'Passionate', emoji: '❤️‍🔥', category: 'love_gestures', gradient: 'from-rose-600 via-orange-500 to-amber-400', glow: 'rgba(244,63,94,0.55)', anim: 'pulse' },
  { id: 'pe_two_hearts', label: 'Twin Hearts', emoji: '💕', category: 'love_gestures', gradient: 'from-pink-400 via-rose-400 to-fuchsia-500', glow: 'rgba(244,114,182,0.5)', anim: 'float' },
  { id: 'pe_purple_heart', label: 'Ethio Purple', emoji: '💜', category: 'love_gestures', gradient: 'from-purple-600 via-violet-500 to-fuchsia-500', glow: 'rgba(139,92,246,0.55)', anim: 'pulse' },
  { id: 'pe_gold_heart', label: 'Gold Heart', emoji: '💛', category: 'love_gestures', gradient: 'from-amber-400 via-yellow-300 to-orange-400', glow: 'rgba(250,204,21,0.5)', anim: 'float' },
  { id: 'pe_green_heart', label: 'Green Heart', emoji: '💚', category: 'love_gestures', gradient: 'from-emerald-500 via-green-400 to-teal-400', glow: 'rgba(16,185,129,0.5)', anim: 'float' },
  { id: 'pe_heart_hands', label: 'Heart Hands', emoji: '🫶', category: 'love_gestures', gradient: 'from-pink-500 via-amber-400 to-purple-500', glow: 'rgba(236,72,153,0.5)', anim: 'bounce' },
  { id: 'pe_hug', label: 'Warm Hug', emoji: '🫂', category: 'love_gestures', gradient: 'from-sky-500 via-indigo-400 to-pink-400', glow: 'rgba(99,102,241,0.5)', anim: 'pulse' },
  { id: 'pe_clap', label: 'Applause', emoji: '👏', category: 'love_gestures', gradient: 'from-amber-400 via-emerald-400 to-teal-500', glow: 'rgba(16,185,129,0.5)', anim: 'bounce' },
  { id: 'pe_pray', label: 'Blessing', emoji: '🙏', category: 'love_gestures', gradient: 'from-violet-400 via-amber-300 to-rose-400', glow: 'rgba(167,139,250,0.5)', anim: 'pulse' },
  { id: 'pe_thumbsup', label: 'Thumbs Up', emoji: '👍', category: 'love_gestures', gradient: 'from-sky-500 via-blue-500 to-indigo-500', glow: 'rgba(59,130,246,0.5)', anim: 'bounce' },
  { id: 'pe_wave', label: 'Hello Wave', emoji: '👋', category: 'love_gestures', gradient: 'from-amber-400 via-orange-400 to-rose-400', glow: 'rgba(251,146,60,0.5)', anim: 'wiggle' },
  { id: 'pe_peace', label: 'Peace Sign', emoji: '✌️', category: 'love_gestures', gradient: 'from-emerald-400 via-sky-400 to-violet-500', glow: 'rgba(56,189,248,0.5)', anim: 'wiggle' },
  { id: 'pe_muscle', label: 'Strong', emoji: '💪', category: 'love_gestures', gradient: 'from-orange-500 via-amber-500 to-red-500', glow: 'rgba(249,115,22,0.5)', anim: 'bounce' },
  { id: 'pe_handshake', label: 'Deal / Unity', emoji: '🤝', category: 'love_gestures', gradient: 'from-emerald-500 via-teal-400 to-amber-400', glow: 'rgba(20,184,166,0.5)', anim: 'pulse' },
  { id: 'pe_raised_hands', label: 'Praise / Yes', emoji: '🙌', category: 'love_gestures', gradient: 'from-amber-400 via-fuchsia-500 to-indigo-500', glow: 'rgba(217,70,239,0.5)', anim: 'bounce' },
  { id: 'pe_kiss_mark', label: 'Kiss Mark', emoji: '💋', category: 'love_gestures', gradient: 'from-rose-600 via-red-500 to-pink-500', glow: 'rgba(225,29,72,0.5)', anim: 'pulse' },

  // World & Country Flags (48 — Ethiopia, East Africa, Africa, Middle East, Europe, Americas, Asia)
  { id: 'pe_ethio', label: 'Ethiopia', emoji: '🇪🇹', category: 'flags', gradient: 'from-emerald-500 via-amber-400 to-red-500', glow: 'rgba(16,185,129,0.55)', anim: 'wiggle' },
  { id: 'pe_flag_ke', label: 'Kenya', emoji: '🇰🇪', category: 'flags', gradient: 'from-slate-800 via-red-600 to-emerald-600', glow: 'rgba(220,38,38,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_er', label: 'Eritrea', emoji: '🇪🇷', category: 'flags', gradient: 'from-emerald-500 via-red-500 to-sky-500', glow: 'rgba(14,165,233,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_so', label: 'Somalia', emoji: '🇸🇴', category: 'flags', gradient: 'from-sky-400 via-blue-500 to-white', glow: 'rgba(56,189,248,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_dj', label: 'Djibouti', emoji: '🇩🇯', category: 'flags', gradient: 'from-sky-400 via-emerald-500 to-red-500', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_sd', label: 'Sudan', emoji: '🇸🇩', category: 'flags', gradient: 'from-red-600 via-emerald-600 to-slate-800', glow: 'rgba(220,38,38,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ss', label: 'South Sudan', emoji: '🇸🇸', category: 'flags', gradient: 'from-sky-500 via-red-600 to-emerald-600', glow: 'rgba(14,165,233,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ug', label: 'Uganda', emoji: '🇺🇬', category: 'flags', gradient: 'from-slate-800 via-amber-400 to-red-600', glow: 'rgba(245,158,11,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_tz', label: 'Tanzania', emoji: '🇹🇿', category: 'flags', gradient: 'from-emerald-500 via-amber-400 to-sky-500', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_rw', label: 'Rwanda', emoji: '🇷🇼', category: 'flags', gradient: 'from-sky-500 via-amber-400 to-emerald-600', glow: 'rgba(56,189,248,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_za', label: 'South Africa', emoji: '🇿🇦', category: 'flags', gradient: 'from-emerald-600 via-amber-400 to-blue-600', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ng', label: 'Nigeria', emoji: '🇳🇬', category: 'flags', gradient: 'from-emerald-600 via-white to-emerald-600', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_gh', label: 'Ghana', emoji: '🇬🇭', category: 'flags', gradient: 'from-red-600 via-amber-400 to-emerald-600', glow: 'rgba(245,158,11,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_eg', label: 'Egypt', emoji: '🇪🇬', category: 'flags', gradient: 'from-red-600 via-amber-400 to-slate-800', glow: 'rgba(220,38,38,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ma', label: 'Morocco', emoji: '🇲🇦', category: 'flags', gradient: 'from-red-600 via-rose-600 to-emerald-600', glow: 'rgba(220,38,38,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_us', label: 'United States', emoji: '🇺🇸', category: 'flags', gradient: 'from-blue-600 via-rose-500 to-red-600', glow: 'rgba(59,130,246,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_ca', label: 'Canada', emoji: '🇨🇦', category: 'flags', gradient: 'from-red-600 via-rose-400 to-red-600', glow: 'rgba(239,68,68,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_gb', label: 'United Kingdom', emoji: '🇬🇧', category: 'flags', gradient: 'from-blue-700 via-rose-500 to-red-600', glow: 'rgba(37,99,235,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_de', label: 'Germany', emoji: '🇩🇪', category: 'flags', gradient: 'from-slate-800 via-red-600 to-amber-400', glow: 'rgba(245,158,11,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_fr', label: 'France', emoji: '🇫🇷', category: 'flags', gradient: 'from-blue-600 via-indigo-400 to-red-600', glow: 'rgba(59,130,246,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_it', label: 'Italy', emoji: '🇮🇹', category: 'flags', gradient: 'from-emerald-600 via-slate-200 to-red-600', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_es', label: 'Spain', emoji: '🇪🇸', category: 'flags', gradient: 'from-red-600 via-amber-400 to-red-600', glow: 'rgba(245,158,11,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_pt', label: 'Portugal', emoji: '🇵🇹', category: 'flags', gradient: 'from-emerald-600 via-amber-400 to-red-600', glow: 'rgba(220,38,38,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_nl', label: 'Netherlands', emoji: '🇳🇱', category: 'flags', gradient: 'from-red-600 via-slate-200 to-blue-700', glow: 'rgba(37,99,235,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_se', label: 'Sweden', emoji: '🇸🇪', category: 'flags', gradient: 'from-blue-600 via-sky-500 to-amber-400', glow: 'rgba(59,130,246,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_no', label: 'Norway', emoji: '🇳🇴', category: 'flags', gradient: 'from-red-600 via-blue-700 to-red-600', glow: 'rgba(239,68,68,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ch', label: 'Switzerland', emoji: '🇨🇭', category: 'flags', gradient: 'from-red-600 via-rose-500 to-red-700', glow: 'rgba(239,68,68,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_ie', label: 'Ireland', emoji: '🇮🇪', category: 'flags', gradient: 'from-emerald-600 via-slate-200 to-orange-500', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_be', label: 'Belgium', emoji: '🇧🇪', category: 'flags', gradient: 'from-slate-800 via-amber-400 to-red-600', glow: 'rgba(245,158,11,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_ae', label: 'UAE', emoji: '🇦🇪', category: 'flags', gradient: 'from-red-600 via-emerald-600 to-slate-800', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_sa', label: 'Saudi Arabia', emoji: '🇸🇦', category: 'flags', gradient: 'from-emerald-700 via-emerald-500 to-teal-500', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_qa', label: 'Qatar', emoji: '🇶🇦', category: 'flags', gradient: 'from-rose-900 via-rose-700 to-pink-500', glow: 'rgba(190,18,60,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_tr', label: 'Turkey', emoji: '🇹🇷', category: 'flags', gradient: 'from-red-600 via-rose-500 to-red-700', glow: 'rgba(239,68,68,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_il', label: 'Israel', emoji: '🇮🇱', category: 'flags', gradient: 'from-blue-600 via-sky-400 to-blue-600', glow: 'rgba(59,130,246,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_ps', label: 'Palestine', emoji: '🇵🇸', category: 'flags', gradient: 'from-slate-800 via-emerald-600 to-red-600', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_lb', label: 'Lebanon', emoji: '🇱🇧', category: 'flags', gradient: 'from-red-600 via-emerald-600 to-red-600', glow: 'rgba(239,68,68,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_in', label: 'India', emoji: '🇮🇳', category: 'flags', gradient: 'from-orange-500 via-blue-600 to-emerald-600', glow: 'rgba(249,115,22,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_cn', label: 'China', emoji: '🇨🇳', category: 'flags', gradient: 'from-red-600 via-amber-400 to-red-700', glow: 'rgba(239,68,68,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_jp', label: 'Japan', emoji: '🇯🇵', category: 'flags', gradient: 'from-rose-500 via-red-600 to-pink-400', glow: 'rgba(244,63,94,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_kr', label: 'South Korea', emoji: '🇰🇷', category: 'flags', gradient: 'from-blue-600 via-rose-500 to-slate-700', glow: 'rgba(59,130,246,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_br', label: 'Brazil', emoji: '🇧🇷', category: 'flags', gradient: 'from-emerald-600 via-amber-400 to-blue-600', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_ar', label: 'Argentina', emoji: '🇦🇷', category: 'flags', gradient: 'from-sky-400 via-amber-300 to-sky-500', glow: 'rgba(56,189,248,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_mx', label: 'Mexico', emoji: '🇲🇽', category: 'flags', gradient: 'from-emerald-600 via-amber-400 to-red-600', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_flag_au', label: 'Australia', emoji: '🇦🇺', category: 'flags', gradient: 'from-blue-700 via-sky-500 to-red-500', glow: 'rgba(37,99,235,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_jm', label: 'Jamaica', emoji: '🇯🇲', category: 'flags', gradient: 'from-emerald-600 via-amber-400 to-slate-900', glow: 'rgba(16,185,129,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_ua', label: 'Ukraine', emoji: '🇺🇦', category: 'flags', gradient: 'from-blue-500 via-sky-400 to-amber-400', glow: 'rgba(59,130,246,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_eu', label: 'Europe', emoji: '🇪🇺', category: 'flags', gradient: 'from-blue-700 via-indigo-600 to-amber-400', glow: 'rgba(37,99,235,0.5)', anim: 'wiggle' },
  { id: 'pe_flag_un', label: 'United Nations', emoji: '🇺🇳', category: 'flags', gradient: 'from-sky-500 via-blue-400 to-cyan-400', glow: 'rgba(56,189,248,0.5)', anim: 'wiggle' },

  // Animals & Nature (14)
  { id: 'pe_lion', label: 'Golden Lion', emoji: '🦁', category: 'animals_nature', gradient: 'from-amber-500 via-orange-500 to-yellow-400', glow: 'rgba(245,158,11,0.55)', anim: 'pulse' },
  { id: 'pe_eagle', label: 'Sky Eagle', emoji: '🦅', category: 'animals_nature', gradient: 'from-slate-600 via-amber-500 to-sky-500', glow: 'rgba(14,165,233,0.45)', anim: 'float' },
  { id: 'pe_butterfly', label: 'Butterfly', emoji: '🦋', category: 'animals_nature', gradient: 'from-sky-400 via-indigo-400 to-purple-500', glow: 'rgba(56,189,248,0.5)', anim: 'float' },
  { id: 'pe_rose', label: 'Red Rose', emoji: '🌹', category: 'animals_nature', gradient: 'from-rose-600 via-red-500 to-emerald-500', glow: 'rgba(225,29,72,0.5)', anim: 'float' },
  { id: 'pe_sunflower', label: 'Sunflower', emoji: '🌻', category: 'animals_nature', gradient: 'from-yellow-400 via-amber-500 to-emerald-500', glow: 'rgba(250,204,21,0.5)', anim: 'spin' },
  { id: 'pe_sun', label: 'Golden Sun', emoji: '☀️', category: 'animals_nature', gradient: 'from-yellow-400 via-orange-400 to-amber-500', glow: 'rgba(251,191,36,0.55)', anim: 'spin' },
  { id: 'pe_moon', label: 'Night Star', emoji: '🌙', category: 'animals_nature', gradient: 'from-indigo-500 via-purple-500 to-amber-300', glow: 'rgba(99,102,241,0.5)', anim: 'float' },
  { id: 'pe_rainbow', label: 'Rainbow', emoji: '🌈', category: 'animals_nature', gradient: 'from-rose-400 via-amber-400 to-sky-400', glow: 'rgba(244,63,94,0.45)', anim: 'float' },
  { id: 'pe_dove', label: 'Peace Dove', emoji: '🕊️', category: 'animals_nature', gradient: 'from-sky-300 via-emerald-400 to-teal-500', glow: 'rgba(56,189,248,0.5)', anim: 'float' },
  { id: 'pe_wolf', label: 'Alpha Wolf', emoji: '🐺', category: 'animals_nature', gradient: 'from-slate-600 via-indigo-500 to-sky-400', glow: 'rgba(99,102,241,0.5)', anim: 'pulse' },
  { id: 'pe_dragon', label: 'Dragon', emoji: '🐉', category: 'animals_nature', gradient: 'from-emerald-600 via-amber-500 to-red-500', glow: 'rgba(16,185,129,0.55)', anim: 'wiggle' },
  { id: 'pe_unicorn', label: 'Unicorn', emoji: '🦄', category: 'animals_nature', gradient: 'from-pink-400 via-purple-400 to-cyan-400', glow: 'rgba(236,72,153,0.5)', anim: 'bounce' },
  { id: 'pe_palm', label: 'Palm Tree', emoji: '🌴', category: 'animals_nature', gradient: 'from-emerald-500 via-teal-400 to-amber-400', glow: 'rgba(16,185,129,0.45)', anim: 'wiggle' },
  { id: 'pe_ocean', label: 'Ocean Wave', emoji: '🌊', category: 'animals_nature', gradient: 'from-sky-500 via-cyan-400 to-blue-600', glow: 'rgba(14,165,233,0.5)', anim: 'float' },

  // Food, Drinks, Music & Party (14)
  { id: 'pe_coffee', label: 'Buna Cup', emoji: '☕', category: 'food_party', gradient: 'from-amber-700 via-amber-500 to-orange-400', glow: 'rgba(180,83,9,0.5)', anim: 'float' },
  { id: 'pe_music', label: 'Vibe Note', emoji: '🎶', category: 'food_party', gradient: 'from-violet-500 via-purple-500 to-cyan-400', glow: 'rgba(139,92,246,0.5)', anim: 'bounce' },
  { id: 'pe_headphones', label: 'Headphones', emoji: '🎧', category: 'food_party', gradient: 'from-indigo-500 via-violet-500 to-pink-500', glow: 'rgba(139,92,246,0.5)', anim: 'pulse' },
  { id: 'pe_gift', label: 'VIP Gift', emoji: '🎁', category: 'food_party', gradient: 'from-rose-500 via-amber-400 to-violet-500', glow: 'rgba(244,63,94,0.5)', anim: 'bounce' },
  { id: 'pe_tada', label: 'Celebration', emoji: '🎉', category: 'food_party', gradient: 'from-fuchsia-500 via-amber-400 to-sky-400', glow: 'rgba(217,70,239,0.5)', anim: 'bounce' },
  { id: 'pe_cake', label: 'Birthday Cake', emoji: '🎂', category: 'food_party', gradient: 'from-pink-500 via-amber-400 to-rose-400', glow: 'rgba(236,72,153,0.5)', anim: 'float' },
  { id: 'pe_pizza', label: 'Pizza Slice', emoji: '🍕', category: 'food_party', gradient: 'from-orange-500 via-amber-400 to-red-500', glow: 'rgba(249,115,22,0.5)', anim: 'wiggle' },
  { id: 'pe_burger', label: 'Burger', emoji: '🍔', category: 'food_party', gradient: 'from-amber-600 via-orange-400 to-emerald-500', glow: 'rgba(217,119,6,0.5)', anim: 'bounce' },
  { id: 'pe_icecream', label: 'Ice Cream', emoji: '🍦', category: 'food_party', gradient: 'from-pink-400 via-amber-200 to-sky-400', glow: 'rgba(244,114,182,0.45)', anim: 'float' },
  { id: 'pe_strawberry', label: 'Strawberry', emoji: '🍓', category: 'food_party', gradient: 'from-rose-600 via-red-500 to-emerald-400', glow: 'rgba(225,29,72,0.5)', anim: 'bounce' },
  { id: 'pe_soccer', label: 'Football', emoji: '⚽', category: 'food_party', gradient: 'from-emerald-500 via-slate-700 to-sky-500', glow: 'rgba(16,185,129,0.5)', anim: 'spin' },
  { id: 'pe_mic', label: 'Stage Mic', emoji: '🎤', category: 'food_party', gradient: 'from-purple-600 via-pink-500 to-amber-400', glow: 'rgba(168,85,247,0.5)', anim: 'wiggle' },
  { id: 'pe_camera', label: 'Flash Cam', emoji: '📸', category: 'food_party', gradient: 'from-sky-500 via-indigo-500 to-purple-500', glow: 'rgba(59,130,246,0.5)', anim: 'pulse' },
  { id: 'pe_balloon', label: 'Party Balloon', emoji: '🎈', category: 'food_party', gradient: 'from-red-500 via-pink-500 to-amber-400', glow: 'rgba(239,68,68,0.5)', anim: 'float' },
];

export const VERIFIED_STICKER_PACK: PremiumSticker[] = [
  // VIP (10)
  { id: 'st_vip_crown', label: 'Royal VIP', caption: 'ROYAL VIP', emoji: '👑', accentEmoji: '✨', category: 'vip', bgFrom: '#B45309', bgTo: '#F59E0B', borderColor: '#FDE047', badgeColor: '#78350F' },
  { id: 'st_vip_verified', label: 'Verified Pro', caption: 'VERIFIED', emoji: '💎', accentEmoji: '💠', category: 'vip', bgFrom: '#1D4ED8', bgTo: '#06B6D4', borderColor: '#7DD3FC', badgeColor: '#1E3A8A' },
  { id: 'st_vip_star', label: 'Super Star', caption: 'SUPER STAR', emoji: '🌟', accentEmoji: '⚡', category: 'vip', bgFrom: '#6D28D9', bgTo: '#EC4899', borderColor: '#F9A8D4', badgeColor: '#4C1D95' },
  { id: 'st_vip_rocket', label: 'To The Moon', caption: 'LAUNCH!', emoji: '🚀', accentEmoji: '🔥', category: 'vip', bgFrom: '#312E81', bgTo: '#7C3AED', borderColor: '#C4B5FD', badgeColor: '#1E1B4B' },
  { id: 'st_vip_boss', label: 'Legend Mode', caption: 'LEGEND', emoji: '🕶️', accentEmoji: '👑', category: 'vip', bgFrom: '#0F172A', bgTo: '#334155', borderColor: '#FBBF24', badgeColor: '#D97706' },
  { id: 'st_vip_money', label: 'Blessed Win', caption: 'PROSPER', emoji: '💸', accentEmoji: '✨', category: 'vip', bgFrom: '#047857', bgTo: '#10B981', borderColor: '#6EE7B7', badgeColor: '#064E3B' },
  { id: 'st_vip_king', label: 'King Status', caption: 'THE KING', emoji: '🤴', accentEmoji: '👑', category: 'vip', bgFrom: '#78350F', bgTo: '#D97706', borderColor: '#FDE68A', badgeColor: '#451A03' },
  { id: 'st_vip_queen', label: 'Queen Status', caption: 'THE QUEEN', emoji: '👸', accentEmoji: '💎', category: 'vip', bgFrom: '#9D174D', bgTo: '#EC4899', borderColor: '#FBCFE8', badgeColor: '#500724' },
  { id: 'st_vip_gold', label: 'Gold Club', caption: 'GOLD CLUB', emoji: '🥇', accentEmoji: '🌟', category: 'vip', bgFrom: '#A16207', bgTo: '#EAB308', borderColor: '#FEF08A', badgeColor: '#713F12' },
  { id: 'st_vip_diamond', label: 'Pure Diamond', caption: 'EXCLUSIVE', emoji: '💠', accentEmoji: '✨', category: 'vip', bgFrom: '#0369A1', bgTo: '#38BDF8', borderColor: '#BAE6FD', badgeColor: '#0C4A6E' },

  // Reactions (10)
  { id: 'st_react_fire', label: 'So Fire', caption: 'FIRE!!', emoji: '🔥', accentEmoji: '💯', category: 'reactions', bgFrom: '#DC2626', bgTo: '#F97316', borderColor: '#FDBA74', badgeColor: '#7F1D1D' },
  { id: 'st_react_lol', label: 'Haha LOL', caption: 'HAHA LOL', emoji: '🤣', accentEmoji: '💥', category: 'reactions', bgFrom: '#0284C7', bgTo: '#6366F1', borderColor: '#BAE6FD', badgeColor: '#1E3A8A' },
  { id: 'st_react_wow', label: 'Mind Blown', caption: 'WOW!!', emoji: '🤯', accentEmoji: '⚡', category: 'reactions', bgFrom: '#9333EA', bgTo: '#F43F5E', borderColor: '#FDA4AF', badgeColor: '#581C87' },
  { id: 'st_react_clap', label: 'Bravo!', caption: 'BRAVO!', emoji: '👏', accentEmoji: '🌟', category: 'reactions', bgFrom: '#059669', bgTo: '#14B8A6', borderColor: '#99F6E4', badgeColor: '#065F46' },
  { id: 'st_react_100', label: '100% Facts', caption: '100% TRUE', emoji: '💯', accentEmoji: '🔥', category: 'reactions', bgFrom: '#B91C1C', bgTo: '#E11D48', borderColor: '#FECDD3', badgeColor: '#881337' },
  { id: 'st_react_yes', label: 'Approved!', caption: 'YES!!', emoji: '🙌', accentEmoji: '✨', category: 'reactions', bgFrom: '#4338CA', bgTo: '#0EA5E9', borderColor: '#A5F3FC', badgeColor: '#312E81' },
  { id: 'st_react_omg', label: 'OMG Shocked', caption: 'OMG!!', emoji: '😱', accentEmoji: '⚡', category: 'reactions', bgFrom: '#BE123C', bgTo: '#9333EA', borderColor: '#FBCFE8', badgeColor: '#881337' },
  { id: 'st_react_cry', label: 'Tears of Joy', caption: 'SO GOOD', emoji: '😭', accentEmoji: '💖', category: 'reactions', bgFrom: '#2563EB', bgTo: '#8B5CF6', borderColor: '#C4B5FD', badgeColor: '#1E3A8A' },
  { id: 'st_react_ok', label: 'Perfect OK', caption: 'PERFECT!', emoji: '👌', accentEmoji: '💫', category: 'reactions', bgFrom: '#0D9488', bgTo: '#22C55E', borderColor: '#BBF7D0', badgeColor: '#134E4A' },
  { id: 'st_react_boom', label: 'Boom!', caption: 'BOOM!', emoji: '💥', accentEmoji: '🔥', category: 'reactions', bgFrom: '#EA580C', bgTo: '#DC2626', borderColor: '#FED7AA', badgeColor: '#7C2D12' },

  // Love (10)
  { id: 'st_love_heart', label: 'Pure Love', caption: 'LOVE YOU', emoji: '💖', accentEmoji: '✨', category: 'love', bgFrom: '#BE185D', bgTo: '#FB7185', borderColor: '#FBCFE8', badgeColor: '#831843' },
  { id: 'st_love_kiss', label: 'Muah Kiss', caption: 'MUAH!', emoji: '😘', accentEmoji: '💋', category: 'love', bgFrom: '#DB2777', bgTo: '#A855F7', borderColor: '#F5D0FE', badgeColor: '#701A75' },
  { id: 'st_love_rose', label: 'Sweet Rose', caption: 'FOR YOU', emoji: '🌹', accentEmoji: '❤️', category: 'love', bgFrom: '#9F1239', bgTo: '#E11D48', borderColor: '#FECDD3', badgeColor: '#4C0519' },
  { id: 'st_love_hug', label: 'Warm Hug', caption: 'BIG HUG', emoji: '🫂', accentEmoji: '💛', category: 'love', bgFrom: '#D97706', bgTo: '#F43F5E', borderColor: '#FDE68A', badgeColor: '#78350F' },
  { id: 'st_love_spark', label: 'Heart Eyes', caption: 'ADORE!', emoji: '😍', accentEmoji: '💕', category: 'love', bgFrom: '#EC4899', bgTo: '#F59E0B', borderColor: '#FDE047', badgeColor: '#9D174D' },
  { id: 'st_love_forever', label: 'Bestie Bond', caption: 'BESTIE', emoji: '🫶', accentEmoji: '💫', category: 'love', bgFrom: '#7C3AED', bgTo: '#EC4899', borderColor: '#E9D5FF', badgeColor: '#4C1D95' },
  { id: 'st_love_miss', label: 'Miss You', caption: 'MISS YOU', emoji: '🥺', accentEmoji: '💗', category: 'love', bgFrom: '#6D28D9', bgTo: '#F472B6', borderColor: '#FBCFE8', badgeColor: '#4C1D95' },
  { id: 'st_love_fire', label: 'Soulmate', caption: 'SOULMATE', emoji: '❤️‍🔥', accentEmoji: '✨', category: 'love', bgFrom: '#B91C1C', bgTo: '#F97316', borderColor: '#FDE68A', badgeColor: '#7F1D1D' },
  { id: 'st_love_ring', label: 'Forever', caption: 'FOREVER', emoji: '💍', accentEmoji: '💖', category: 'love', bgFrom: '#0284C7', bgTo: '#EC4899', borderColor: '#BAE6FD', badgeColor: '#1E3A8A' },
  { id: 'st_love_bouquet', label: 'Flowers', caption: 'SPECIAL', emoji: '💐', accentEmoji: '🌸', category: 'love', bgFrom: '#DB2777', bgTo: '#10B981', borderColor: '#A7F3D0', badgeColor: '#831843' },

  // Vibe (10)
  { id: 'st_vibe_buna', label: 'Buna Time', caption: 'BUNA TIME', emoji: '☕', accentEmoji: '✨', category: 'vibe', bgFrom: '#78350F', bgTo: '#D97706', borderColor: '#FDE68A', badgeColor: '#451A03' },
  { id: 'st_vibe_music', label: 'Good Music', caption: 'VIBE ON', emoji: '🎧', accentEmoji: '🎶', category: 'vibe', bgFrom: '#5B21B6', bgTo: '#06B6D4', borderColor: '#A5F3FC', badgeColor: '#3B0764' },
  { id: 'st_vibe_party', label: 'Celebrate!', caption: 'PARTY!', emoji: '🥳', accentEmoji: '🎉', category: 'vibe', bgFrom: '#C026D3', bgTo: '#F59E0B', borderColor: '#FDE047', badgeColor: '#701A75' },
  { id: 'st_vibe_morning', label: 'Good Day', caption: 'GOOD DAY', emoji: '☀️', accentEmoji: '🌻', category: 'vibe', bgFrom: '#EA580C', bgTo: '#FACC15', borderColor: '#FEF08A', badgeColor: '#9A3412' },
  { id: 'st_vibe_night', label: 'Sweet Dreams', caption: 'GOOD NIGHT', emoji: '🌙', accentEmoji: '⭐', category: 'vibe', bgFrom: '#1E1B4B', bgTo: '#4338CA', borderColor: '#A5B4FC', badgeColor: '#0F172A' },
  { id: 'st_vibe_chill', label: 'Relax Mode', caption: 'CHILLIN', emoji: '🌴', accentEmoji: '😎', category: 'vibe', bgFrom: '#0F766E', bgTo: '#38BDF8', borderColor: '#99F6E4', badgeColor: '#134E4A' },
  { id: 'st_vibe_cake', label: 'Happy Bday', caption: 'BIRTHDAY!', emoji: '🎂', accentEmoji: '🎈', category: 'vibe', bgFrom: '#EC4899', bgTo: '#8B5CF6', borderColor: '#FBCFE8', badgeColor: '#831843' },
  { id: 'st_vibe_goal', label: 'Goal! Win', caption: 'GOAL!!', emoji: '⚽', accentEmoji: '🏆', category: 'vibe', bgFrom: '#15803D', bgTo: '#22C55E', borderColor: '#BBF7D0', badgeColor: '#14532D' },
  { id: 'st_vibe_dance', label: 'Dance Mode', caption: 'DANCE!', emoji: '🕺', accentEmoji: '🎶', category: 'vibe', bgFrom: '#7C3AED', bgTo: '#F43F5E', borderColor: '#DDD6FE', badgeColor: '#4C1D95' },
  { id: 'st_vibe_trip', label: 'Travel Vibe', caption: 'FLY HIGH', emoji: '✈️', accentEmoji: '🌍', category: 'vibe', bgFrom: '#0369A1', bgTo: '#14B8A6', borderColor: '#A5F3FC', badgeColor: '#0C4A6E' },

  // Ethio & World Pride (10)
  { id: 'st_pride_ethio', label: 'Ethio Pride', caption: 'ETHIOPIA', emoji: '🇪🇹', accentEmoji: '⭐', category: 'pride', bgFrom: '#059669', bgTo: '#D97706', borderColor: '#FDE047', badgeColor: '#DC2626' },
  { id: 'st_pride_lion', label: 'Lion Spirit', caption: 'LION HEART', emoji: '🦁', accentEmoji: '👑', category: 'pride', bgFrom: '#B45309', bgTo: '#EA580C', borderColor: '#FDBA74', badgeColor: '#7C2D12' },
  { id: 'st_pride_peace', label: 'Nagaa / Peace', caption: 'PEACE', emoji: '🕊️', accentEmoji: '💚', category: 'pride', bgFrom: '#047857', bgTo: '#0EA5E9', borderColor: '#A7F3D0', badgeColor: '#064E3B' },
  { id: 'st_pride_trophy', label: 'Champion', caption: 'WINNER', emoji: '🏆', accentEmoji: '🥇', category: 'pride', bgFrom: '#CA8A04', bgTo: '#F59E0B', borderColor: '#FEF08A', badgeColor: '#713F12' },
  { id: 'st_pride_unity', label: 'Galatoomi', caption: 'THANK YOU', emoji: '🙏', accentEmoji: '💛', category: 'pride', bgFrom: '#0D9488', bgTo: '#6366F1', borderColor: '#C7D2FE', badgeColor: '#134E4A' },
  { id: 'st_pride_home', label: 'One World', caption: 'ONE LOVE', emoji: '🌍', accentEmoji: '❤️', category: 'pride', bgFrom: '#16A34A', bgTo: '#EAB308', borderColor: '#DCFCE7', badgeColor: '#14532D' },
  { id: 'st_pride_usa', label: 'USA Vibes', caption: 'USA', emoji: '🇺🇸', accentEmoji: '⭐', category: 'pride', bgFrom: '#1D4ED8', bgTo: '#DC2626', borderColor: '#BFDBFE', badgeColor: '#1E3A8A' },
  { id: 'st_pride_uk', label: 'UK Vibes', caption: 'LONDON', emoji: '🇬🇧', accentEmoji: '👑', category: 'pride', bgFrom: '#1E3A8A', bgTo: '#E11D48', borderColor: '#FECDD3', badgeColor: '#172554' },
  { id: 'st_pride_uae', label: 'Dubai / UAE', caption: 'DUBAI', emoji: '🇦🇪', accentEmoji: '✨', category: 'pride', bgFrom: '#047857', bgTo: '#B45309', borderColor: '#FDE68A', badgeColor: '#064E3B' },
  { id: 'st_pride_ke', label: 'East Africa', caption: 'KARIBU!', emoji: '🇰🇪', accentEmoji: '💚', category: 'pride', bgFrom: '#15803D', bgTo: '#B91C1C', borderColor: '#DCFCE7', badgeColor: '#14532D' },

  // Greetings (10)
  { id: 'st_greet_akkam', label: 'Akkam!', caption: 'AKKAM?', emoji: '👋', accentEmoji: '💚', category: 'greetings', bgFrom: '#059669', bgTo: '#10B981', borderColor: '#A7F3D0', badgeColor: '#064E3B' },
  { id: 'st_greet_nagaa', label: 'Nagaa!', caption: 'NAGAA!', emoji: '✨', accentEmoji: '🕊️', category: 'greetings', bgFrom: '#4F46E5', bgTo: '#06B6D4', borderColor: '#A5F3FC', badgeColor: '#312E81' },
  { id: 'st_greet_selam', label: 'Selam!', caption: 'SELAM!', emoji: '😊', accentEmoji: '🌟', category: 'greetings', bgFrom: '#D97706', bgTo: '#F59E0B', borderColor: '#FEF08A', badgeColor: '#78350F' },
  { id: 'st_greet_welcome', label: 'Welcome!', caption: 'WELCOME', emoji: '🎊', accentEmoji: '🎉', category: 'greetings', bgFrom: '#7C3AED', bgTo: '#EC4899', borderColor: '#F5D0FE', badgeColor: '#4C1D95' },
  { id: 'st_greet_thanks', label: 'Thank You', caption: 'GALATOOMI', emoji: '💐', accentEmoji: '🙏', category: 'greetings', bgFrom: '#0D9488', bgTo: '#3B82F6', borderColor: '#BAE6FD', badgeColor: '#134E4A' },
  { id: 'st_greet_gm', label: 'Good Morning', caption: 'MORNING!', emoji: '🌅', accentEmoji: '☕', category: 'greetings', bgFrom: '#EA580C', bgTo: '#FBBF24', borderColor: '#FDE68A', badgeColor: '#7C2D12' },
  { id: 'st_greet_gn', label: 'Good Night', caption: 'SLEEP TIGHT', emoji: '🌠', accentEmoji: '🌙', category: 'greetings', bgFrom: '#1E293B', bgTo: '#4F46E5', borderColor: '#C7D2FE', badgeColor: '#0F172A' },
  { id: 'st_greet_congrats', label: 'Congrats!', caption: 'CONGRATS!', emoji: '🥂', accentEmoji: '🏆', category: 'greetings', bgFrom: '#CA8A04', bgTo: '#10B981', borderColor: '#FEF08A', badgeColor: '#713F12' },
  { id: 'st_greet_bless', label: 'Blessings', caption: 'BLESSED', emoji: '🕊️', accentEmoji: '✨', category: 'greetings', bgFrom: '#0284C7', bgTo: '#6366F1', borderColor: '#E0E7FF', badgeColor: '#0C4A6E' },
  { id: 'st_greet_bye', label: 'See Ya!', caption: 'BYE BYE!', emoji: '✌️', accentEmoji: '💫', category: 'greetings', bgFrom: '#DB2777', bgTo: '#8B5CF6', borderColor: '#FBCFE8', badgeColor: '#831843' },

  // Animals & Cute (10)
  { id: 'st_ani_lion', label: 'King Lion', caption: 'ROAR!!', emoji: '🦁', accentEmoji: '🔥', category: 'animals', bgFrom: '#C2410C', bgTo: '#F59E0B', borderColor: '#FDE68A', badgeColor: '#7C2D12' },
  { id: 'st_ani_cat', label: 'Cute Kitty', caption: 'MEOW!', emoji: '😻', accentEmoji: '💖', category: 'animals', bgFrom: '#EC4899', bgTo: '#F472B6', borderColor: '#FBCFE8', badgeColor: '#9D174D' },
  { id: 'st_ani_eagle', label: 'Sky Eagle', caption: 'SOAR HIGH', emoji: '🦅', accentEmoji: '⚡', category: 'animals', bgFrom: '#1E293B', bgTo: '#0284C7', borderColor: '#7DD3FC', badgeColor: '#0F172A' },
  { id: 'st_ani_butterfly', label: 'Butterfly', caption: 'PURE VIBES', emoji: '🦋', accentEmoji: '✨', category: 'animals', bgFrom: '#4F46E5', bgTo: '#06B6D4', borderColor: '#A5F3FC', badgeColor: '#312E81' },
  { id: 'st_ani_panda', label: 'Chill Panda', caption: 'SO CHILL', emoji: '🐼', accentEmoji: '🌿', category: 'animals', bgFrom: '#1F2937', bgTo: '#10B981', borderColor: '#A7F3D0', badgeColor: '#064E3B' },
  { id: 'st_ani_unicorn', label: 'Magic Unicorn', caption: 'MAGICAL', emoji: '🦄', accentEmoji: '🌈', category: 'animals', bgFrom: '#9333EA', bgTo: '#EC4899', borderColor: '#F5D0FE', badgeColor: '#581C87' },
  { id: 'st_ani_dragon', label: 'Fire Dragon', caption: 'UNSTOPPABLE', emoji: '🐉', accentEmoji: '🔥', category: 'animals', bgFrom: '#047857', bgTo: '#DC2626', borderColor: '#FDBA74', badgeColor: '#064E3B' },
  { id: 'st_ani_fox', label: 'Clever Fox', caption: 'SMART!', emoji: '🦊', accentEmoji: '✨', category: 'animals', bgFrom: '#EA580C', bgTo: '#F97316', borderColor: '#FED7AA', badgeColor: '#7C2D12' },
  { id: 'st_ani_owl', label: 'Night Owl', caption: 'AWAKE!', emoji: '🦉', accentEmoji: '🌙', category: 'animals', bgFrom: '#4338CA', bgTo: '#7C3AED', borderColor: '#C4B5FD', badgeColor: '#1E1B4B' },
  { id: 'st_ani_bee', label: 'Busy Bee', caption: 'HUSTLE!', emoji: '🐝', accentEmoji: '🍯', category: 'animals', bgFrom: '#CA8A04', bgTo: '#FACC15', borderColor: '#FEF9C3', badgeColor: '#713F12' },

  // Fun (10)
  { id: 'st_fun_cool', label: 'Too Cool', caption: 'TOO COOL', emoji: '😎', accentEmoji: '⚡', category: 'fun', bgFrom: '#1D4ED8', bgTo: '#7C3AED', borderColor: '#93C5FD', badgeColor: '#1E3A8A' },
  { id: 'st_fun_wink', label: 'Cheeky Wink', caption: 'GOTCHA ;)', emoji: '😜', accentEmoji: '✨', category: 'fun', bgFrom: '#DB2777', bgTo: '#F97316', borderColor: '#FED7AA', badgeColor: '#831843' },
  { id: 'st_fun_genius', label: 'Big Brain', caption: 'GENIUS!', emoji: '🧠', accentEmoji: '💡', category: 'fun', bgFrom: '#0284C7', bgTo: '#10B981', borderColor: '#6EE7B7', badgeColor: '#0C4A6E' },
  { id: 'st_fun_shh', label: 'Top Secret', caption: 'SECRET!', emoji: '🤫', accentEmoji: '🔒', category: 'fun', bgFrom: '#334155', bgTo: '#6366F1', borderColor: '#CBD5E1', badgeColor: '#0F172A' },
  { id: 'st_fun_gift', label: 'Surprise!', caption: 'SURPRISE', emoji: '🎁', accentEmoji: '🎊', category: 'fun', bgFrom: '#E11D48', bgTo: '#8B5CF6', borderColor: '#FDE047', badgeColor: '#881337' },
  { id: 'st_fun_bolt', label: 'Super Fast', caption: 'TURBO!', emoji: '⚡', accentEmoji: '💨', category: 'fun', bgFrom: '#EAB308', bgTo: '#EF4444', borderColor: '#FEF08A', badgeColor: '#7F1D1D' },
  { id: 'st_fun_popcorn', label: 'Drama Time', caption: 'POPCORN!', emoji: '🍿', accentEmoji: '👀', category: 'fun', bgFrom: '#B91C1C', bgTo: '#F59E0B', borderColor: '#FEF08A', badgeColor: '#7F1D1D' },
  { id: 'st_fun_flex', label: 'Strong Mood', caption: 'BEAST MODE', emoji: '💪', accentEmoji: '🔥', category: 'fun', bgFrom: '#0F172A', bgTo: '#DC2626', borderColor: '#FCA5A5', badgeColor: '#7F1D1D' },
  { id: 'st_fun_magic', label: 'Magic Trick', caption: 'ABRACADABRA', emoji: '🪄', accentEmoji: '✨', category: 'fun', bgFrom: '#581C87', bgTo: '#0EA5E9', borderColor: '#E9D5FF', badgeColor: '#3B0764' },
  { id: 'st_fun_game', label: 'Game On!', caption: 'GG WIN!', emoji: '🎮', accentEmoji: '🏆', category: 'fun', bgFrom: '#4338CA', bgTo: '#10B981', borderColor: '#6EE7B7', badgeColor: '#1E1B4B' },
];

const PREMIUM_EMOJI_MAP = new Map<string, PremiumInlineEmoji>(
  VERIFIED_PREMIUM_EMOJIS.map((item) => [item.id, item])
);

const STICKER_MAP = new Map<string, PremiumSticker>(
  VERIFIED_STICKER_PACK.map((item) => [item.id, item])
);

export function getPremiumEmojiById(id: string): PremiumInlineEmoji | null {
  return PREMIUM_EMOJI_MAP.get(id) || null;
}

export function getPremiumStickerById(id: string): PremiumSticker | null {
  return STICKER_MAP.get(id) || null;
}

export function buildPremiumEmojiToken(id: string): string {
  return `[[pe:${id}]]`;
}

export function buildStickerToken(id: string): string {
  return `[[sticker:${id}]]`;
}

export function isPureStickerMessage(text?: string | null): PremiumSticker | null {
  if (!text) return null;
  const trimmed = text.trim();
  const match = trimmed.match(/^\[\[sticker:([a-z0-9_]+)\]\]$/);
  if (!match) return null;
  return getPremiumStickerById(match[1]);
}

export function insertTokenAtCursor(
  el: HTMLTextAreaElement | HTMLInputElement | null,
  currentValue: string,
  token: string
): { nextValue: string; nextCursor: number } {
  if (!el) {
    const nextValue = `${currentValue}${token}`;
    return { nextValue, nextCursor: nextValue.length };
  }
  const start = typeof el.selectionStart === 'number' ? el.selectionStart : currentValue.length;
  const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : start;
  const nextValue = currentValue.slice(0, start) + token + currentValue.slice(end);
  const nextCursor = start + token.length;
  return { nextValue, nextCursor };
}

/**
 * Replaces [[pe:...]] and [[sticker:...]] tokens with clean human-readable emojis for
 * chat list previews, push notifications, search excerpts, and audio transcripts.
 */
export function formatRichPreviewText(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/\[\[pe:([a-z0-9_]+)\]\]/g, (_m, id) => {
      const pe = getPremiumEmojiById(id);
      return pe ? pe.emoji : '✨';
    })
    .replace(/\[\[sticker:([a-z0-9_]+)\]\]/g, (_m, id) => {
      const st = getPremiumStickerById(id);
      return st ? `${st.emoji} ${st.label}` : '🎭 Sticker';
    });
}

/**
 * Removes/normalizes visual tokens before sending text to Gemini TTS speech synthesis.
 */
export function stripTokensForSpeech(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/\[\[pe:([a-z0-9_]+)\]\]/g, ' ')
    .replace(/\[\[sticker:([a-z0-9_]+)\]\]/g, (_m, id) => {
      const st = getPremiumStickerById(id);
      return st ? ` ${st.label} ` : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}
