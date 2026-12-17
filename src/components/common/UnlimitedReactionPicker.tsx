import React, { useMemo, useState } from 'react';
import { Plus, Send, Sparkles, X } from 'lucide-react';

export interface EmojiCategoryGroup {
  id: string;
  icon: string;
  label: string;
  emojis: string[];
}

export const UNLIMITED_EMOJI_CATEGORIES: EmojiCategoryGroup[] = [
  {
    id: 'popular',
    icon: '⭐',
    label: 'Popular',
    emojis: [
      '❤️', '😂', '😮', '😢', '🔥', '👏', '🙏', '🎉',
      '😍', '🥰', '😘', '🤩', '🥳', '😎', '🤣', '😭',
      '💯', '✨', '👑', '💎', '🙌', '👍', '👎', '🤝',
      '💪', '🫶', '💖', '💔', '🤯', '🤔', '🫡', '🥹',
    ],
  },
  {
    id: 'faces',
    icon: '😀',
    label: 'Faces',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
      '🙂', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘',
      '😋', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫',
      '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒',
      '🙄', '😬', '😮‍💨', '😌', '😔', '😪', '😴', '😷',
      '🤒', '🤕', '🤢', '🤮', '🥵', '🥶', '🥴', '😵',
      '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐', '😕',
      '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '🥹',
      '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱',
      '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤',
      '😡', '😠', '🤬', '😈', '💀', '🤡', '👻', '👽',
    ],
  },
  {
    id: 'hearts',
    icon: '❤️',
    label: 'Hearts',
    emojis: [
      '❤️', '🩷', '🧡', '💛', '💚', '💙', '🩵', '💜',
      '🤎', '🖤', '🩶', '🤍', '💔', '❤️‍🔥', '❤️‍🩹', '❣️',
      '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟',
      '💋', '💌', '💐', '🌹', '🌷', '🌺', '🌸', '🫶',
    ],
  },
  {
    id: 'hands',
    icon: '🙌',
    label: 'Gestures',
    emojis: [
      '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🫰',
      '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️',
      '✋', '🤚', '🖐️', '🖖', '👋', '🤚', '👏', '🙌',
      '🫶', '👐', '🤲', '🤝', '🙏', '✍️', '💪', '🫡',
    ],
  },
  {
    id: 'celebrate',
    icon: '🎉',
    label: 'Party',
    emojis: [
      '🎉', '🎊', '🥳', '🎈', '🎁', '🏆', '🥇', '🥈',
      '🥉', '🏅', '🎖️', '👑', '💎', '✨', '🌟', '💫',
      '⭐', '🔥', '💥', '⚡', '🎶', '🎵', '🎤', '🎧',
      '💃', '🕺', '🥂', '🍾', '🎂', '🍰', '🚀', '🛸',
    ],
  },
  {
    id: 'nature',
    icon: '🌍',
    label: 'Nature',
    emojis: [
      '🦁', '🐯', '🦅', '🕊️', '🦋', '🐝', '🐶', '🐱',
      '🐼', '🦊', '🦄', '🐎', '🐘', '🦒', '🌍', '🌎',
      '🌞', '🌝', '🌙', '⭐', '🌈', '☀️', '⛅', '🌧️',
      '❄️', '🌊', '🌋', '⛰️', '🌴', '🌳', '🌻', '🌼',
    ],
  },
  {
    id: 'food',
    icon: '☕',
    label: 'Food',
    emojis: [
      '☕', '🫖', '🍵', '🧃', '🥤', '🍷', '🍺', '🍹',
      '🍕', '🍔', '🍟', '🌮', '🍖', '🍗', '🍞', '🥐',
      '🍯', '🍓', '🥭', '🍍', '🍉', '🍇', '🍌', '🍎',
      '🥑', '🌶️', '🍫', '🍩', '🍪', '🧁', '🍨', '🍰',
    ],
  },
  {
    id: 'flags',
    icon: '🇪🇹',
    label: 'Flags',
    emojis: [
      '🇪🇹', '🇰🇪', '🇸🇴', '🇪🇷', '🇩🇯', '🇸🇩', '🇪🇬', '🇿🇦',
      '🇳🇬', '🇬🇭', '🇲🇦', '🇹🇿', '🇺🇬', '🇷🇼', '🇦🇪', '🇸🇦',
      '🇺🇸', '🇬🇧', '🇨🇦', '🇩🇪', '🇫🇷', '🇮🇹', '🇹🇷', '🇨🇳',
      '🇯🇵', '🇰🇷', '🇧🇷', '🇦🇺', '🇮🇳', '🇪🇸', '🇳🇱', '🇸🇪',
    ],
  },
  {
    id: 'symbols',
    icon: '💯',
    label: 'Symbols',
    emojis: [
      '💯', '✅', '☑️', '✔️', '❌', '❗', '❓', '‼️',
      '⁉️', '💢', '♨️', '🔔', '🔕', '📢', '💬', '💭',
      '🧿', '🪬', '♾️', '☮️', '✝️', '☪️', '🕉️', '🛐',
      '♻️', '🔰', '⚜️', '🔱', '🎯', '🧩', '🕹️', '📸',
    ],
  },
];

function extractFirstCustomEmoji(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const Seg = (Intl as unknown as { Segmenter?: new (loc?: string, opts?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
    if (Seg) {
      const seg = new Seg(undefined, { granularity: 'grapheme' });
      for (const item of seg.segment(trimmed)) {
        if (item.segment && item.segment.trim()) {
          return item.segment.slice(0, 24);
        }
      }
    }
  } catch {
    // ignore Intl.Segmenter fallback
  }
  return Array.from(trimmed)[0] || '';
}

interface UnlimitedReactionPickerProps {
  quickEmojis: string[];
  selectedEmojis?: string[];
  isVerified: boolean;
  onSelectEmoji: (emoji: string) => void;
  surface?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export const UnlimitedReactionPicker: React.FC<UnlimitedReactionPickerProps> = ({
  quickEmojis,
  selectedEmojis = [],
  isVerified,
  onSelectEmoji,
  surface = 'light',
  compact = false,
  className = '',
}) => {
  const [expanded, setExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('popular');
  const [customEmojiInput, setCustomEmojiInput] = useState('');

  const customSelectedExtras = useMemo(
    () => selectedEmojis.filter((em) => em && !quickEmojis.includes(em)),
    [selectedEmojis, quickEmojis]
  );

  const currentGroup = useMemo(
    () => UNLIMITED_EMOJI_CATEGORIES.find((c) => c.id === activeCategory) || UNLIMITED_EMOJI_CATEGORIES[0],
    [activeCategory]
  );

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const picked = extractFirstCustomEmoji(customEmojiInput);
    if (!picked) return;
    onSelectEmoji(picked);
    setCustomEmojiInput('');
    setExpanded(false);
  };

  const isDarkSurface = surface === 'dark';

  return (
    <div className={`space-y-1.5 ${className}`} onClick={(e) => e.stopPropagation()}>
      <div
        className={`flex items-center justify-between gap-1 rounded-2xl px-2 py-1.5 ${
          isDarkSurface
            ? 'bg-white/10 backdrop-blur-md border border-white/10'
            : 'bg-slate-50 dark:bg-[#241f42] border border-slate-200/80 dark:border-purple-900/50'
        }`}
      >
        <div className="flex items-center justify-around flex-1 gap-0.5 overflow-x-auto no-scrollbar">
          {customSelectedExtras.map((emoji) => (
            <button
              key={`extra-${emoji}`}
              type="button"
              onClick={() => {
                onSelectEmoji(emoji);
                setExpanded(false);
              }}
              className={`${
                compact ? 'text-lg p-1' : 'text-xl sm:text-2xl p-1'
              } rounded-full transition-transform hover:scale-125 active:scale-95 shrink-0 ${
                isDarkSurface
                  ? 'bg-amber-400/30 ring-1 ring-amber-300 scale-110'
                  : 'bg-[#7560DF]/20 ring-1 ring-[#7560DF] scale-110'
              }`}
              title={emoji}
            >
              {emoji}
            </button>
          ))}
          {quickEmojis.map((emoji) => {
            const selected = selectedEmojis.includes(emoji);
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onSelectEmoji(emoji);
                  setExpanded(false);
                }}
                className={`${
                  compact ? 'text-lg p-1' : 'text-xl sm:text-2xl p-1'
                } rounded-full transition-transform hover:scale-125 active:scale-95 shrink-0 ${
                  selected
                    ? isDarkSurface
                      ? 'bg-white/25 scale-110'
                      : 'bg-[#7560DF]/20 ring-1 ring-[#7560DF]'
                    : ''
                }`}
              >
                {emoji}
              </button>
            );
          })}
        </div>

        {isVerified && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            title="Unlimited Verified Emoji Reactions"
            aria-label="More reaction emojis"
            className={`shrink-0 p-1.5 rounded-full transition-all flex items-center justify-center ${
              expanded
                ? 'bg-[#7560DF] text-white shadow-sm'
                : isDarkSurface
                ? 'bg-amber-400/20 hover:bg-amber-400/35 text-amber-300 border border-amber-300/30'
                : 'bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-600 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50'
            }`}
          >
            {expanded ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        )}
      </div>

      {isVerified && expanded && (
        <div
          className={`p-2.5 rounded-2xl shadow-xl border space-y-2 animate-in fade-in zoom-in-95 duration-150 ${
            isDarkSurface
              ? 'bg-[#17122b]/95 backdrop-blur-lg border-white/15 text-white'
              : 'bg-white dark:bg-[#1a1633] border-slate-200 dark:border-purple-900/60 text-slate-900 dark:text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-500">
              <Sparkles className="w-3.5 h-3.5" />
              Unlimited Reactions
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className={`p-1 rounded-full ${
                isDarkSurface
                  ? 'text-white/60 hover:text-white hover:bg-white/10'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Any-Emoji Keyboard Input */}
          <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customEmojiInput}
              onChange={(e) => setCustomEmojiInput(e.target.value)}
              placeholder="Any emoji from keyboard..."
              className={`flex-1 min-w-0 px-3 py-1.5 rounded-xl text-xs outline-none border ${
                isDarkSurface
                  ? 'bg-white/10 border-white/15 text-white placeholder:text-white/50 focus:ring-2 focus:ring-[#7560DF]'
                  : 'bg-slate-50 dark:bg-[#241f42] border-slate-200 dark:border-purple-900/50 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#7560DF]'
              }`}
            />
            <button
              type="submit"
              disabled={!extractFirstCustomEmoji(customEmojiInput)}
              className="px-2.5 py-1.5 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1 shrink-0"
            >
              <Send className="w-3 h-3" />
              <span>React</span>
            </button>
          </form>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {UNLIMITED_EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                  activeCategory === cat.id
                    ? 'bg-[#7560DF] text-white shadow-xs'
                    : isDarkSurface
                    ? 'bg-white/10 text-white/80 hover:bg-white/15'
                    : 'bg-slate-100 dark:bg-[#261f47] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#31285c]'
                }`}
              >
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>

          {/* Emoji Grid */}
          <div className="grid grid-cols-8 gap-1 max-h-40 overflow-y-auto pr-0.5">
            {currentGroup.emojis.map((emoji, idx) => {
              const selected = selectedEmojis.includes(emoji);
              return (
                <button
                  key={`${currentGroup.id}-${idx}-${emoji}`}
                  type="button"
                  onClick={() => {
                    onSelectEmoji(emoji);
                    setExpanded(false);
                  }}
                  className={`text-xl p-1 rounded-xl flex items-center justify-center transition-transform hover:scale-125 active:scale-95 ${
                    selected
                      ? isDarkSurface
                        ? 'bg-white/25 ring-1 ring-amber-300'
                        : 'bg-[#7560DF]/20 ring-1 ring-[#7560DF]'
                      : isDarkSurface
                      ? 'hover:bg-white/10'
                      : 'hover:bg-slate-100 dark:hover:bg-[#2a234d]'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
