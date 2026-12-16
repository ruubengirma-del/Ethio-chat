import React from 'react';
import {
  getPremiumEmojiById,
  getPremiumStickerById,
  PremiumInlineEmoji,
  PremiumSticker,
} from '../../lib/premiumEmojisAndStickers';
import { resolvePostTextColorStyle } from '../../lib/verifiedNameColors';

export const PremiumEmojiInline: React.FC<{ item: PremiumInlineEmoji; size?: 'sm' | 'md' | 'lg' }> = ({
  item,
  size = 'md',
}) => {
  const sizeClass =
    size === 'lg'
      ? 'w-7 h-7 text-lg'
      : size === 'sm'
      ? 'w-5 h-5 text-xs'
      : 'w-6 h-6 text-sm';

  const animClass =
    item.anim === 'bounce'
      ? 'animate-bounce'
      : item.anim === 'pulse'
      ? 'animate-pulse'
      : '';

  return (
    <span
      title={item.label}
      className={`inline-flex items-center justify-center align-middle mx-0.5 rounded-lg bg-gradient-to-br ${item.gradient} ${sizeClass} shadow-sm ${animClass}`}
      style={{
        WebkitTextFillColor: 'initial',
        color: 'initial',
        boxShadow: `0 2px 8px ${item.glow}`,
      }}
    >
      <span className="leading-none select-none">{item.emoji}</span>
    </span>
  );
};

export const PremiumStickerCard: React.FC<{ sticker: PremiumSticker; size?: 'sm' | 'md' | 'lg' }> = ({
  sticker,
  size = 'md',
}) => {
  const dims =
    size === 'lg'
      ? 'w-32 h-32'
      : size === 'sm'
      ? 'w-16 h-16'
      : 'w-24 h-24';
  const gradId = `st_grad_${sticker.id}_${size}`;

  return (
    <div
      className={`inline-flex flex-col items-center justify-center relative select-none ${dims}`}
      title={sticker.label}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-md">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sticker.bgFrom} />
            <stop offset="100%" stopColor={sticker.bgTo} />
          </linearGradient>
        </defs>
        {/* Outer illustrated sticker badge */}
        <rect
          x="8"
          y="8"
          width="104"
          height="104"
          rx="28"
          fill={`url(#${gradId})`}
          stroke={sticker.borderColor}
          strokeWidth="3.5"
        />
        {/* Decorative shine & sparkles */}
        <circle cx="28" cy="28" r="10" fill="rgba(255,255,255,0.18)" />
        <path
          d="M95 22 L97 27 L102 29 L97 31 L95 36 L93 31 L88 29 L93 27 Z"
          fill="#FFFBEB"
          opacity="0.9"
        />
        <path
          d="M23 76 L24.5 80 L28.5 81.5 L24.5 83 L23 87 L21.5 83 L17.5 81.5 L21.5 80 Z"
          fill="#FFFBEB"
          opacity="0.75"
        />
        {/* Main artwork centerpiece */}
        <text
          x="60"
          y="63"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="48"
        >
          {sticker.emoji}
        </text>
        {sticker.accentEmoji && (
          <text x="90" y="34" textAnchor="middle" fontSize="18">
            {sticker.accentEmoji}
          </text>
        )}
        {/* Bottom banner ribbon */}
        <rect
          x="18"
          y="86"
          width="84"
          height="20"
          rx="10"
          fill={sticker.badgeColor}
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.2"
        />
        <text
          x="60"
          y="99"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9.5"
          fontWeight="800"
          letterSpacing="0.8"
        >
          {sticker.caption}
        </text>
      </svg>
    </div>
  );
};

interface PremiumRichTextProps {
  text: string;
  textColor?: string | null;
  className?: string;
  onHashtagClick?: (tag: string) => void;
  onMentionClick?: (username: string) => void;
  onAccentSurface?: boolean;
  stickerSize?: 'sm' | 'md' | 'lg';
}

export const PremiumRichText: React.FC<PremiumRichTextProps> = ({
  text,
  textColor,
  className = '',
  onHashtagClick,
  onMentionClick,
  onAccentSurface = false,
  stickerSize = 'md',
}) => {
  if (!text) return null;

  const customColorStyle = resolvePostTextColorStyle(textColor);
  const hasCustomColor = Object.keys(customColorStyle).length > 0;

  // Tokenize [[pe:id]], [[sticker:id]], #hashtag, and @mention cleanly
  const tokenRegex = /(\[\[pe:[a-z0-9_]+\]\]|\[\[sticker:[a-z0-9_]+\]\]|#\w+|@\w+)/g;
  const parts = text.split(tokenRegex);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('[[pe:') && part.endsWith(']]')) {
          const peId = part.slice(5, -2);
          const pe = getPremiumEmojiById(peId);
          if (pe) {
            return <PremiumEmojiInline key={idx} item={pe} />;
          }
          return <span key={idx}>✨</span>;
        }

        if (part.startsWith('[[sticker:') && part.endsWith(']]')) {
          const stId = part.slice(10, -2);
          const sticker = getPremiumStickerById(stId);
          if (sticker) {
            return (
              <span key={idx} className="inline-block my-1 mr-1 align-middle">
                <PremiumStickerCard sticker={sticker} size={stickerSize} />
              </span>
            );
          }
          return <span key={idx}>🎭</span>;
        }

        if (part.startsWith('#') && part.length > 1) {
          if (onHashtagClick) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onHashtagClick(part);
                }}
                className={
                  onAccentSurface
                    ? 'font-semibold underline text-white/95 hover:text-white'
                    : 'text-[#7560DF] dark:text-[#A798F8] font-semibold hover:underline'
                }
              >
                {part}
              </button>
            );
          }
          return (
            <span
              key={idx}
              style={hasCustomColor ? customColorStyle : undefined}
              className={
                hasCustomColor
                  ? 'font-semibold'
                  : onAccentSurface
                  ? 'font-semibold underline'
                  : 'text-[#7560DF] dark:text-[#A798F8] font-semibold'
              }
            >
              {part}
            </span>
          );
        }

        if (part.startsWith('@') && part.length > 1) {
          if (onMentionClick) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onMentionClick(part.slice(1));
                }}
                className={
                  onAccentSurface
                    ? 'font-semibold underline text-white/95 hover:text-white'
                    : 'text-[#7560DF] dark:text-[#A798F8] font-semibold hover:underline'
                }
              >
                {part}
              </button>
            );
          }
          return (
            <span
              key={idx}
              style={hasCustomColor ? customColorStyle : undefined}
              className={
                hasCustomColor
                  ? 'font-semibold'
                  : onAccentSurface
                  ? 'font-semibold underline'
                  : 'text-[#7560DF] dark:text-[#A798F8] font-semibold'
              }
            >
              {part}
            </span>
          );
        }

        return (
          <span key={idx} style={hasCustomColor ? customColorStyle : undefined}>
            {part}
          </span>
        );
      })}
    </span>
  );
};
