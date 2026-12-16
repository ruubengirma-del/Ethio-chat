import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { VerifiedProfileThemeId } from '../../types';
import {
  VERIFIED_PROFILE_THEMES,
  getVerifiedProfileThemeById,
} from '../../lib/verifiedBenefits';
import { useBackHandler } from '../../lib/backNavigation';
import { GoldVerifiedBadge } from '../common/GoldVerifiedBadge';
import { StyledUserName } from '../common/StyledUserName';
import {
  VERIFIED_NAME_COLORS,
  resolveActiveNameColorStyle,
} from '../../lib/verifiedNameColors';
import {
  deletePersistedVideoMedia,
  processProfileVideoFile,
} from '../../lib/mediaCompression';
import {
  X,
  Lock,
  ArrowUpCircle,
  Crown,
  Palette,
  Check,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  Download,
  Video,
  Trash2,
  Mic,
  Sticker,
  Zap,
} from 'lucide-react';

interface VerifiedBenefitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSubscription: () => void;
}

export const VerifiedBenefitsModal: React.FC<VerifiedBenefitsModalProps> = ({
  isOpen,
  onClose,
  onOpenSubscription,
}) => {
  const {
    currentUser,
    userProfile,
    isUserGoldVerified,
    getUserSubscription,
    updateVerifiedBenefits,
    promptSessionRefresh,
  } = useAuth();
  const { t } = useLanguage();

  useBackHandler(isOpen, onClose);

  const isVerifiedActive = currentUser ? isUserGoldVerified(currentUser.uid) : false;
  const subscription = currentUser ? getUserSubscription(currentUser.uid) : null;
  const isExpired =
    !isVerifiedActive &&
    Boolean(
      subscription &&
        (subscription.status === 'expired' ||
          subscription.status === 'revoked' ||
          (subscription.expiresAtMs && subscription.expiresAtMs <= Date.now()))
    );

  const [searchPriority, setSearchPriority] = useState<boolean>(
    userProfile?.verifiedSearchPriority !== false
  );
  const [featuredProfile, setFeaturedProfile] = useState<boolean>(
    userProfile?.verifiedFeaturedProfile !== false
  );
  const [selectedTheme, setSelectedTheme] = useState<VerifiedProfileThemeId>(
    userProfile?.verifiedProfileTheme || 'royal_gold'
  );
  const [selectedNameColor, setSelectedNameColor] = useState<string>(
    userProfile?.verifiedNameColor || 'default'
  );
  const [profileVideoUrl, setProfileVideoUrl] = useState<string>(
    userProfile?.profileVideoUrl || ''
  );
  const [profileVideoDuration, setProfileVideoDuration] = useState<number>(
    Number(userProfile?.profileVideoDuration || 0)
  );
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const profileVideoInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSearchPriority(userProfile?.verifiedSearchPriority !== false);
    setFeaturedProfile(userProfile?.verifiedFeaturedProfile !== false);
    setSelectedTheme(userProfile?.verifiedProfileTheme || 'royal_gold');
    setSelectedNameColor(userProfile?.verifiedNameColor || 'default');
    setProfileVideoUrl(userProfile?.profileVideoUrl || '');
    setProfileVideoDuration(Number(userProfile?.profileVideoDuration || 0));
    setSaveMessage(null);
    setErrorMsg(null);
  }, [
    isOpen,
    userProfile?.verifiedSearchPriority,
    userProfile?.verifiedFeaturedProfile,
    userProfile?.verifiedProfileTheme,
    userProfile?.verifiedNameColor,
    userProfile?.profileVideoUrl,
    userProfile?.profileVideoDuration,
  ]);

  if (!isOpen) return null;

  const previewTheme = getVerifiedProfileThemeById(
    isVerifiedActive ? selectedTheme : 'default'
  );

  const handleProfileVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isVerifiedActive) return;

    setUploadingVideo(true);
    setVideoProgress(0);
    setErrorMsg(null);
    setSaveMessage(null);
    try {
      const prevUrl = profileVideoUrl;
      const uploaded = await processProfileVideoFile(
        file,
        (pct) => setVideoProgress(pct),
        { fastMode: true }
      );
      setProfileVideoUrl(uploaded.url);
      setProfileVideoDuration(uploaded.duration);
      await updateVerifiedBenefits({
        profileVideoUrl: uploaded.url,
        profileVideoDuration: uploaded.duration,
      });
      if (prevUrl && prevUrl !== uploaded.url) {
        void deletePersistedVideoMedia(prevUrl);
      }
      setSaveMessage('30s Profile Video uploaded and saved!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload profile video.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleRemoveProfileVideo = async () => {
    if (!isVerifiedActive || !profileVideoUrl) return;
    const prevUrl = profileVideoUrl;
    setProfileVideoUrl('');
    setProfileVideoDuration(0);
    try {
      await updateVerifiedBenefits({ profileVideoUrl: '', profileVideoDuration: 0 });
      void deletePersistedVideoMedia(prevUrl);
      setSaveMessage('Profile video removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove profile video.');
    }
  };

  const handleSave = async () => {
    if (!isVerifiedActive) {
      setErrorMsg(t('verifiedRequiredDesc'));
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    setErrorMsg(null);
    try {
      await updateVerifiedBenefits({
        verifiedSearchPriority: searchPriority,
        verifiedFeaturedProfile: featuredProfile,
        verifiedProfileTheme: selectedTheme,
        verifiedNameColor: selectedNameColor,
        profileVideoUrl,
        profileVideoDuration,
      });
      setSaveMessage('Verified Benefits preferences saved and active.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save Verified Benefits.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#16132b] w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200/80 dark:border-purple-950/60 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-purple-950/40 flex items-center justify-between bg-gradient-to-r from-sky-500/10 via-[#7560DF]/10 to-amber-500/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-[#7560DF] text-white flex items-center justify-center shadow-md shadow-sky-500/25 shrink-0">
              {isVerifiedActive ? <Crown className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                  {t('verifiedBenefits')}
                </h3>
                {isVerifiedActive ? (
                  <GoldVerifiedBadge forceShow size="sm" />
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-extrabold">
                    <Lock className="w-3 h-3" />
                    Locked
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isVerifiedActive
                  ? 'Active Verified privileges — configure your exclusive benefits below'
                  : t('verifiedBenefitsDesc')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close Verified Benefits"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Subscription Access Status Banner */}
          {!isVerifiedActive ? (
            <div className="rounded-2xl p-4 border border-amber-300/80 dark:border-amber-600/40 bg-gradient-to-br from-amber-50 to-orange-50/70 dark:from-amber-950/35 dark:to-[#1e172c] space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>
                      {isExpired
                        ? 'Verified Subscription Expired'
                        : 'Verified Subscription Required'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isExpired
                      ? 'Your Verified subscription has expired, so Search Priority, Featured Profile, and Premium Profile Themes are automatically disabled. Renew your subscription to restore your saved settings immediately.'
                      : t('verifiedRequiredDesc')}
                  </p>
                  {subscription?.expiresAt && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1 pt-0.5">
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>
                        Last expired: {new Date(subscription.expiresAt).toLocaleDateString()}
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSubscription();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7560DF] to-sky-500 hover:opacity-95 text-white font-extrabold text-xs shadow-md shadow-[#7560DF]/25 transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isExpired ? 'Renew Verified Subscription' : 'Get Verified Badge'}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl p-3.5 border border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 truncate">
                    Verified Benefits Active
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 truncate">
                    {subscription?.expiresAt
                      ? `Valid until ${new Date(subscription.expiresAt).toLocaleDateString()}`
                      : 'Active subscription verified'}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wide shrink-0">
                Active
              </span>
            </div>
          )}

          {/* 1. Search Priority */}
          <div
            className={`rounded-2xl p-4 border transition-all ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  {isVerifiedActive ? (
                    <ArrowUpCircle className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      1. {t('searchPriorityTitle')} 🔝
                    </h4>
                    {isVerifiedActive && searchPriority && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[10px] font-extrabold">
                        Boosted
                      </span>
                    )}
                    {!isVerifiedActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" />
                        Verified Only
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Appear above regular accounts whenever users search names, @usernames, or profiles—while keeping all regular users visible in search results.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!isVerifiedActive}
                onClick={() => isVerifiedActive && setSearchPriority((v) => !v)}
                aria-label="Toggle Search Priority"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  !isVerifiedActive
                    ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed'
                    : searchPriority
                    ? 'bg-[#7560DF] cursor-pointer'
                    : 'bg-slate-300 dark:bg-slate-600 cursor-pointer'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                    isVerifiedActive && searchPriority ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 2. Featured Profile */}
          <div
            className={`rounded-2xl p-4 border transition-all space-y-3 ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  {isVerifiedActive ? (
                    <Crown className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      2. {t('featuredProfileTitle')} 👑
                    </h4>
                    {isVerifiedActive && featuredProfile && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold">
                        Spotlight On
                      </span>
                    )}
                    {!isVerifiedActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" />
                        Verified Only
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Display your verified profile card inside the dedicated Featured Profiles spotlight in All Users for maximum discovery.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!isVerifiedActive}
                onClick={() => isVerifiedActive && setFeaturedProfile((v) => !v)}
                aria-label="Toggle Featured Profile"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  !isVerifiedActive
                    ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed'
                    : featuredProfile
                    ? 'bg-amber-500 cursor-pointer'
                    : 'bg-slate-300 dark:bg-slate-600 cursor-pointer'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                    isVerifiedActive && featuredProfile ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 3. Premium Profile Themes */}
          <div
            className={`rounded-2xl p-4 border transition-all space-y-3 ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/15 text-[#7560DF] dark:text-[#B09EFC] flex items-center justify-center shrink-0">
                {isVerifiedActive ? (
                  <Palette className="w-5 h-5" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    3. {t('premiumThemesTitle')} 🎨
                  </h4>
                  {!isVerifiedActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                      <Lock className="w-2.5 h-2.5" />
                      Verified Only
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Customize your public profile header, avatar frame, and executive surface style with exclusive Verified designs.
                </p>
              </div>
            </div>

            {/* Live Profile Theme Mini Preview */}
            {userProfile && (
              <div className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-purple-900/50 shadow-sm">
                <div className={`h-14 bg-gradient-to-r ${previewTheme.coverGradient} relative`}>
                  <div className={`absolute inset-0 ${previewTheme.coverOverlayClass}`} />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/40 text-white text-[10px] font-bold backdrop-blur-sm">
                    {previewTheme.name}
                  </span>
                </div>
                <div className={`px-3.5 pb-3 -mt-5 relative ${previewTheme.cardSurfaceClass}`}>
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        userProfile.photoURL ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${userProfile.username}`
                      }
                      alt={userProfile.displayName}
                      className={`w-11 h-11 rounded-full object-cover bg-white ${previewTheme.avatarRingClass}`}
                    />
                    <div className="pt-4 min-w-0">
                      <div className="flex items-center gap-1">
                        <p
                          className="text-xs font-extrabold text-slate-900 dark:text-white truncate"
                          style={resolveActiveNameColorStyle(selectedNameColor, isVerifiedActive)}
                        >
                          {userProfile.displayName}
                        </p>
                        {isVerifiedActive && <GoldVerifiedBadge forceShow size="xs" />}
                      </div>
                      <p className={`text-[11px] font-semibold truncate ${previewTheme.handleTextClass}`}>
                        @{userProfile.username}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Theme Selection Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {VERIFIED_PROFILE_THEMES.map((theme) => {
                const isSelected = selectedTheme === theme.id;
                const locked = !isVerifiedActive && theme.isPremiumExclusive;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    disabled={!isVerifiedActive}
                    onClick={() => isVerifiedActive && setSelectedTheme(theme.id)}
                    className={`relative rounded-2xl p-2.5 text-left border transition-all ${
                      !isVerifiedActive
                        ? 'cursor-not-allowed border-slate-200 dark:border-purple-950/40 bg-white/50 dark:bg-[#16132b]/50'
                        : isSelected
                        ? 'border-[#7560DF] ring-2 ring-[#7560DF]/30 bg-white dark:bg-[#16132b] shadow-sm cursor-pointer'
                        : 'border-slate-200 dark:border-purple-900/40 bg-white dark:bg-[#16132b] hover:border-[#7560DF]/50 cursor-pointer'
                    }`}
                  >
                    <div
                      className={`h-8 w-full rounded-xl bg-gradient-to-r ${theme.previewSwatchClass} mb-2 relative flex items-center justify-end px-2`}
                    >
                      {locked ? (
                        <span className="w-5 h-5 rounded-full bg-black/55 text-white flex items-center justify-center">
                          <Lock className="w-3 h-3" />
                        </span>
                      ) : isSelected ? (
                        <span className="w-5 h-5 rounded-full bg-white text-[#7560DF] flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {theme.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {theme.badgeText}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Story Download */}
          <div
            className={`rounded-2xl p-4 border transition-all ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  {isVerifiedActive ? (
                    <Download className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      4. {t('storyDownloadBenefitTitle')}
                    </h4>
                    {isVerifiedActive ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-extrabold">
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" />
                        Verified Only
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('storyDownloadBenefitDesc')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 5. 50 Display Name Colors (Solids & Gradients) */}
          <div
            className={`rounded-2xl p-4 border transition-all space-y-3 ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0">
                {isVerifiedActive ? <Palette className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    5. {t('nameColorLabel')}
                  </h4>
                  {!isVerifiedActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                      <Lock className="w-2.5 h-2.5" />
                      Verified Only
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{t('nameColorDesc')}</p>
                {userProfile && (
                  <div className="pt-1 flex items-center gap-1.5 text-sm font-extrabold">
                    <span className="text-[11px] font-semibold text-slate-400">Preview:</span>
                    <StyledUserName
                      userId={userProfile.userId}
                      name={userProfile.displayName}
                      nameColorId={isVerifiedActive ? selectedNameColor : 'default'}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-9 sm:grid-cols-11 gap-1.5 max-h-40 overflow-y-auto p-1">
              <button
                type="button"
                disabled={!isVerifiedActive}
                onClick={() => isVerifiedActive && setSelectedNameColor('default')}
                className={`h-7 rounded-lg border text-[10px] font-bold ${
                  !isVerifiedActive
                    ? 'cursor-not-allowed bg-slate-200 dark:bg-slate-800 text-slate-400'
                    : selectedNameColor === 'default'
                    ? 'ring-2 ring-[#7560DF] bg-white dark:bg-[#16132b] text-slate-900 dark:text-white'
                    : 'bg-white dark:bg-[#16132b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-purple-900/40'
                }`}
              >
                Std
              </button>
              {VERIFIED_NAME_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  disabled={!isVerifiedActive}
                  onClick={() => isVerifiedActive && setSelectedNameColor(col.id)}
                  title={col.name}
                  className={`h-7 rounded-lg border transition ${
                    !isVerifiedActive
                      ? 'cursor-not-allowed opacity-60'
                      : selectedNameColor === col.id
                      ? 'ring-2 ring-offset-1 ring-[#7560DF] scale-105 border-white'
                      : 'border-white/40 dark:border-black/30 hover:scale-105'
                  }`}
                  style={{ background: col.swatch }}
                />
              ))}
            </div>
          </div>

          {/* 6. 30-Second Profile Video */}
          <div
            className={`rounded-2xl p-4 border transition-all space-y-3 ${
              isVerifiedActive
                ? 'border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]'
                : 'border-slate-200/70 dark:border-purple-950/40 bg-slate-100/60 dark:bg-[#1a172e]/70 opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  {isVerifiedActive ? <Video className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    6. {t('profileVideoLabel')}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t('profileVideoDesc')}</p>
                </div>
              </div>
              {isVerifiedActive && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    ref={profileVideoInputRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={handleProfileVideoSelect}
                  />
                  <button
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => profileVideoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {uploadingVideo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{videoProgress}%</span>
                      </>
                    ) : (
                      <>
                        <Video className="w-3.5 h-3.5" />
                        <span>{t('uploadProfileVideoBtn')}</span>
                      </>
                    )}
                  </button>
                  {profileVideoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveProfileVideo}
                      className="p-1.5 rounded-xl bg-rose-500/15 text-rose-600 hover:bg-rose-500/25"
                      title={t('removeProfileVideoBtn')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {isVerifiedActive && profileVideoUrl && (
              <div className="rounded-xl overflow-hidden bg-black border border-slate-200 dark:border-purple-900/40">
                <video src={profileVideoUrl} controls className="w-full max-h-44 object-contain" />
              </div>
            )}
          </div>

          {/* 7. Premium Post Styling, Emojis, Stickers, Voice↔Text & Turbo Media */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl p-3 border border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]">
              <div className="flex items-center gap-2 mb-1">
                {isVerifiedActive ? <Sticker className="w-4 h-4 text-[#7560DF]" /> : <Lock className="w-4 h-4 text-slate-400" />}
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">{t('stickersLabel')} & Emojis</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                80 custom stickers, 120+ animated emojis &amp; 48 world flags, plus 80 post text colors across Feed, Chat, Teams &amp; Comments.
              </p>
            </div>
            <div className="rounded-2xl p-3 border border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]">
              <div className="flex items-center gap-2 mb-1">
                {isVerifiedActive ? <Mic className="w-4 h-4 text-sky-500" /> : <Lock className="w-4 h-4 text-slate-400" />}
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">{t('voiceToText')} / Voice</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Convert Voice → Text and Text → Voice across Chat, Groups, Teams, Posts & Comments.
              </p>
            </div>
            <div className="rounded-2xl p-3 border border-slate-200 dark:border-purple-900/50 bg-slate-50/70 dark:bg-[#201c38]">
              <div className="flex items-center gap-2 mb-1">
                {isVerifiedActive ? <Zap className="w-4 h-4 text-amber-500" /> : <Lock className="w-4 h-4 text-slate-400" />}
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">{t('fastDownloadBadge')}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Turbo parallel media streaming for ultra-fast photo and video downloads & uploads.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {errorMsg.toLowerCase().includes('session') && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    promptSessionRefresh();
                  }}
                  className="px-3 py-1 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-[11px] font-bold shrink-0"
                >
                  Sign In
                </button>
              )}
            </div>
          )}

          {saveMessage && (
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-purple-950/40 bg-slate-50/70 dark:bg-[#131026] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-purple-950/40 transition-colors"
          >
            Close
          </button>
          {isVerifiedActive ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#7560DF] to-sky-500 hover:opacity-95 text-white text-xs font-extrabold shadow-md shadow-[#7560DF]/25 transition-all flex items-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Preferences</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSubscription();
              }}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-md shadow-amber-500/25 transition-all flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Unlock Verified</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
