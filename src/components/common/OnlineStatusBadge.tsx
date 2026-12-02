import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface OnlineDotProps {
  online: boolean;
  hidden?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  positionClassName?: string;
  borderClassName?: string;
}

export const OnlineDot: React.FC<OnlineDotProps> = ({
  online,
  hidden = false,
  size = 'md',
  positionClassName = 'bottom-0 right-0',
  borderClassName = 'border-2 border-white dark:border-[#16132b]',
}) => {
  const { t } = useLanguage();
  if (hidden) return null;

  const sizeClass =
    size === 'xs'
      ? 'w-2 h-2'
      : size === 'sm'
      ? 'w-2.5 h-2.5'
      : size === 'lg'
      ? 'w-3.5 h-3.5'
      : 'w-3 h-3';

  return (
    <span
      title={online ? t('online') : t('offline')}
      aria-label={online ? t('online') : t('offline')}
      className={`absolute ${positionClassName} ${sizeClass} rounded-full ${borderClassName} ${
        online ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
      }`}
    />
  );
};

interface OnlineStatusPillProps {
  online: boolean;
  hidden?: boolean;
  compact?: boolean;
  className?: string;
}

export const OnlineStatusPill: React.FC<OnlineStatusPillProps> = ({
  online,
  hidden = false,
  compact = false,
  className = '',
}) => {
  const { t } = useLanguage();
  if (hidden) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10px]'
      } ${
        online
          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
          : 'bg-slate-200/80 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300'
      } ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          online ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
        }`}
      />
      <span>{online ? t('online') : t('offline')}</span>
    </span>
  );
};
