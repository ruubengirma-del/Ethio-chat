import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useBackHandler } from '../../lib/backNavigation';
import { GoldVerifiedBadge } from '../common/GoldVerifiedBadge';
import { X, Ban, ShieldCheck, ShieldAlert, Loader2, RefreshCw, Eye } from 'lucide-react';

interface BlockedUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewProfile?: (userId: string) => void;
}

export const BlockedUsersModal: React.FC<BlockedUsersModalProps> = ({
  isOpen,
  onClose,
  onViewProfile,
}) => {
  const {
    currentUser,
    blockedUsers,
    blockedByUsers,
    blockedByLoading,
    refreshBlockedBy,
    unblockUser,
    isUserGoldVerified,
  } = useAuth();
  const { t } = useLanguage();
  const isVerifiedActive = currentUser ? isUserGoldVerified(currentUser.uid) : false;
  const [activeTab, setActiveTab] = useState<'by_you' | 'blocked_you'>('by_you');

  useBackHandler(isOpen, onClose);

  useEffect(() => {
    if (!isVerifiedActive && activeTab === 'blocked_you') {
      setActiveTab('by_you');
    }
  }, [isVerifiedActive, activeTab]);

  useEffect(() => {
    if (isOpen && isVerifiedActive) {
      void refreshBlockedBy();
    }
  }, [isOpen, isVerifiedActive, refreshBlockedBy]);

  if (!isOpen) return null;

  const effectiveTab = isVerifiedActive ? activeTab : 'by_you';

  const formatBlockedDate = (iso?: string) => {
    if (!iso) return '';
    try {
      const ms = new Date(iso).getTime();
      if (!Number.isFinite(ms) || ms <= 0) return '';
      return new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#16132b] w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 dark:border-purple-950/60 overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-purple-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
              <Ban className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                {t('blockedUsers')} {!isVerifiedActive ? `(${blockedUsers.length})` : ''}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isVerifiedActive
                  ? `${blockedUsers.length} blocked · ${blockedByUsers.length} blocked you`
                  : `${blockedUsers.length} user(s) currently blocked`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {isVerifiedActive && (
              <button
                type="button"
                onClick={() => void refreshBlockedBy()}
                disabled={blockedByLoading}
                className="p-2 rounded-full text-slate-400 hover:text-[#7560DF] dark:hover:text-white transition-colors"
                title="Refresh block lists"
              >
                <RefreshCw className={`w-4 h-4 ${blockedByLoading ? 'animate-spin text-[#7560DF]' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Two Tabs shown ONLY for active Verified users */}
        {isVerifiedActive && (
          <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-purple-950/30 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('by_you')}
              className={`flex-1 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                effectiveTab === 'by_you'
                  ? 'bg-[#7560DF] text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-[#201c38] text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{t('blockedByYouTab')}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  effectiveTab === 'by_you'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {blockedUsers.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('blocked_you')}
              className={`flex-1 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                effectiveTab === 'blocked_you'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-[#201c38] text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{t('blockedYouTab')}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  effectiveTab === 'blocked_you'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                }`}
              >
                {blockedByUsers.length}
              </span>
            </button>
          </div>
        )}

        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          {effectiveTab === 'by_you' ? (
            blockedUsers.length === 0 ? (
              <div className="py-10 text-center text-slate-400 space-y-2">
                <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500 opacity-70" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  No blocked users
                </p>
                <p className="text-xs max-w-xs mx-auto">
                  When you block someone from their profile or chat, they will appear here and you can unblock them anytime.
                </p>
              </div>
            ) : (
              blockedUsers.map((b) => (
                <div
                  key={b.blockedUserId}
                  className="p-3 rounded-2xl border border-slate-200/80 dark:border-purple-950/50 bg-slate-50/70 dark:bg-[#201c38] flex items-center justify-between gap-3"
                >
                  <div
                    onClick={() => onViewProfile?.(b.blockedUserId)}
                    className={`flex items-center gap-3 min-w-0 ${onViewProfile ? 'cursor-pointer' : ''}`}
                  >
                    <img
                      src={b.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${b.username}`}
                      alt={b.displayName}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {b.displayName}
                        </p>
                        <GoldVerifiedBadge userId={b.blockedUserId} size="xs" />
                      </div>
                      <p className="text-xs text-slate-400 truncate">@{b.username}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => unblockUser(b.blockedUserId)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-xs font-bold shrink-0 transition-colors"
                  >
                    {t('unblockUser')}
                  </button>
                </div>
              ))
            )
          ) : blockedByLoading && blockedByUsers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#7560DF]" />
              <p className="text-xs font-semibold">Checking accounts that blocked you...</p>
            </div>
          ) : blockedByUsers.length === 0 ? (
            <div className="py-10 text-center text-slate-400 space-y-2">
              <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500 opacity-70" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                No one has blocked you
              </p>
              <p className="text-xs max-w-xs mx-auto">
                If another user blocks your account, you will be able to see who blocked you right here.
              </p>
            </div>
          ) : (
            blockedByUsers.map((entry) => {
              const dateLabel = formatBlockedDate(entry.createdAt);
              return (
                <div
                  key={entry.blockerId}
                  className="p-3 rounded-2xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/50 dark:bg-[#231d32] flex items-center justify-between gap-3"
                >
                  <div
                    onClick={() => onViewProfile?.(entry.blockerId)}
                    className={`flex items-center gap-3 min-w-0 flex-1 ${onViewProfile ? 'cursor-pointer' : ''}`}
                  >
                    <img
                      src={
                        entry.photoURL ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${entry.username}`
                      }
                      alt={entry.displayName}
                      className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-amber-400/40"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {entry.displayName}
                        </p>
                        <GoldVerifiedBadge userId={entry.blockerId} size="xs" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{entry.username}
                        {dateLabel ? ` · ${dateLabel}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold">
                      <ShieldAlert className="w-3 h-3" />
                      Blocked you
                    </span>
                    {onViewProfile && (
                      <button
                        type="button"
                        onClick={() => onViewProfile(entry.blockerId)}
                        className="p-1.5 rounded-xl bg-white dark:bg-[#16132b] border border-slate-200 dark:border-purple-900/50 text-slate-600 dark:text-slate-300 hover:text-[#7560DF] transition-colors"
                        title="View profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
