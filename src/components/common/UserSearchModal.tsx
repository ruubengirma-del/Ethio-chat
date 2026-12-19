import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { db } from '../../lib/firebase';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  arrayUnion,
  increment,
  where,
  limit
} from 'firebase/firestore';
import {
  isAudienceVisibleToUser,
  isPinnedAllUser,
  isUserOnlineNow,
  searchUsersWithFallback,
  searchPostsWithFallback,
  sortUsersWithPinnedFirst,
  POST_CREATED_EVENT,
  POST_DELETED_EVENT,
} from '../../lib/socialHelpers';
import { Post, UserProfile, ChatParticipant, SocialGroup, Team, TeamMember } from '../../types';
import { GoldVerifiedBadge } from './GoldVerifiedBadge';
import { OnlineDot, OnlineStatusPill } from './OnlineStatusBadge';
import { StyledUserName } from './StyledUserName';
import { formatRichPreviewText } from '../../lib/premiumEmojisAndStickers';
import { isSearchPriorityActiveForUser } from '../../lib/verifiedBenefits';
import {
  Search,
  X,
  MessageSquare,
  UserPlus,
  Check,
  Sparkles,
  FileText,
  Users,
  Video as VideoIcon,
  Image as ImageIcon,
  Plus,
  Loader2,
  ArrowRight,
  Pin,
  Globe,
  Layers
} from 'lucide-react';

interface UserSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUserToChat: (recipient: ChatParticipant) => void;
  onViewProfile: (userId: string) => void;
  onSelectPost?: (postId: string) => void;
  onOpenGroup?: (group: SocialGroup) => void;
  onOpenTeam?: (team: Team) => void;
}

export const UserSearchModal: React.FC<UserSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectUserToChat,
  onViewProfile,
  onSelectPost,
  onOpenGroup,
  onOpenTeam
}) => {
  const {
    allUsers,
    currentUser,
    userProfile,
    followingIds,
    followerIds,
    blockedIds,
    nowTickMs,
    followUser,
    unfollowUser,
    isUserGoldVerified
  } = useAuth();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'posts' | 'accounts' | 'groups' | 'teams'>('all');
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [allGroups, setAllGroups] = useState<SocialGroup[]>([]);
  const [publicTeams, setPublicTeams] = useState<Team[]>([]);
  const [myTeamIds, setMyTeamIds] = useState<Set<string>>(new Set());
  const [joiningGroupId, setJoiningGroupId] = useState<string | null>(null);
  const [joiningTeamId, setJoiningTeamId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Post[] = [];
        snap.forEach((d) => list.push(d.data() as Post));
        setAllPosts(list);
      },
      () => {}
    );
    return () => unsub();
  }, [isOpen]);

  useEffect(() => {
    const onDeleted = (evt: Event) => {
      const postId = (evt as CustomEvent<{ postId?: string }>).detail?.postId;
      if (!postId) return;
      setAllPosts((prev) => prev.filter((p) => p.postId !== postId));
    };
    const onCreated = (evt: Event) => {
      const post = (evt as CustomEvent<{ post?: Post }>).detail?.post;
      if (!post?.postId) return;
      setAllPosts((prev) => [post, ...prev.filter((p) => p.postId !== post.postId)]);
    };
    window.addEventListener(POST_DELETED_EVENT, onDeleted);
    window.addEventListener(POST_CREATED_EVENT, onCreated);
    return () => {
      window.removeEventListener(POST_DELETED_EVENT, onDeleted);
      window.removeEventListener(POST_CREATED_EVENT, onCreated);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = onSnapshot(
      query(collection(db, 'groups'), limit(100)),
      (snap) => {
        const list: SocialGroup[] = [];
        snap.forEach((d) => list.push(d.data() as SocialGroup));
        list.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.updatedAt || a.createdAt || 0).getTime()
        );
        setAllGroups(list);
      },
      () => {}
    );
    return () => unsub();
  }, [isOpen]);

  // Listen strictly to PUBLIC Teams only (Private Teams never appear in search)
  useEffect(() => {
    if (!isOpen) return;
    const qPubTeams = query(
      collection(db, 'teams'),
      where('isPublic', '==', true),
      limit(100)
    );
    const unsubTeams = onSnapshot(
      qPubTeams,
      (snap) => {
        const list: Team[] = [];
        snap.forEach((d) => {
          const data = d.data() as Team;
          if (data.isPublic === true) list.push(data);
        });
        list.sort(
          (a, b) =>
            new Date(b.lastMessageTime || b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.lastMessageTime || a.updatedAt || a.createdAt || 0).getTime()
        );
        setPublicTeams(list);
      },
      () => {}
    );
    let unsubMem = () => {};
    if (currentUser?.uid) {
      unsubMem = onSnapshot(
        collection(db, 'users', currentUser.uid, 'teamMemberships'),
        (snap) => {
          const ids = new Set<string>();
          snap.forEach((d) => {
            const data = d.data() as { teamId?: string };
            ids.add(data.teamId || d.id);
          });
          setMyTeamIds(ids);
        },
        () => {}
      );
    }
    return () => {
      unsubTeams();
      unsubMem();
    };
  }, [isOpen, currentUser?.uid]);

  const searchableUsers = useMemo(() => {
    return sortUsersWithPinnedFirst(
      allUsers.filter((u) => u.userId !== currentUser?.uid && !blockedIds.has(u.userId))
    );
  }, [allUsers, currentUser?.uid, blockedIds]);

  const visiblePosts = useMemo(() => {
    return allPosts.filter(
      (p) => !blockedIds.has(p.authorId) && isAudienceVisibleToUser(p, currentUser?.uid)
    );
  }, [allPosts, blockedIds, currentUser?.uid]);

  const userSearchResult = useMemo(() => {
    return searchUsersWithFallback(searchTerm, searchableUsers, {
      isVerifiedBoosted: (u) => isSearchPriorityActiveForUser(u, isUserGoldVerified(u.userId)),
    });
  }, [searchTerm, searchableUsers, isUserGoldVerified]);

  const postSearchResult = useMemo(() => {
    if (!searchTerm.trim()) {
      return { exactMatches: visiblePosts.slice(0, 6), similarMatches: [] as Post[] };
    }
    return searchPostsWithFallback(searchTerm, visiblePosts);
  }, [searchTerm, visiblePosts]);

  const matchingGroups = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allGroups.slice(0, 8);
    const exact = allGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
    );
    if (exact.length > 0) return exact;
    const tokens = q.split(/\s+/).filter(Boolean);
    return allGroups.filter((g) => {
      const hay = `${g.name} ${g.description || ''}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
  }, [allGroups, searchTerm]);

  const matchingPublicTeams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().replace(/^@/, '');
    const pubOnly = publicTeams.filter((tm) => tm.isPublic === true);
    if (!q) return pubOnly.slice(0, 10);
    const exact = pubOnly.filter(
      (tm) =>
        tm.name.toLowerCase().includes(q) ||
        (tm.teamUsername || '').toLowerCase().includes(q) ||
        (tm.description || '').toLowerCase().includes(q)
    );
    if (exact.length > 0) return exact;
    const tokens = q.split(/\s+/).filter(Boolean);
    return pubOnly.filter((tm) => {
      const hay = `${tm.name} ${tm.teamUsername || ''} ${tm.description || ''}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
  }, [publicTeams, searchTerm]);

  if (!isOpen) return null;

  const handleJoinPublicTeam = async (tm: Team) => {
    if (!currentUser || !userProfile || !tm.isPublic || joiningTeamId) return;
    const alreadyMember = tm.ownerId === currentUser.uid || myTeamIds.has(tm.teamId);
    if (alreadyMember) {
      onOpenTeam?.(tm);
      onClose();
      return;
    }
    setJoiningTeamId(tm.teamId);
    try {
      const now = new Date().toISOString();
      const memberDoc: TeamMember = {
        userId: userProfile.userId,
        teamId: tm.teamId,
        username: userProfile.username,
        displayName: userProfile.displayName,
        ...(userProfile.photoURL ? { photoURL: userProfile.photoURL } : {}),
        role: 'member',
        joinedAt: now,
      };
      await setDoc(doc(db, 'teams', tm.teamId, 'members', userProfile.userId), memberDoc);
      await setDoc(doc(db, 'users', userProfile.userId, 'teamMemberships', tm.teamId), {
        teamId: tm.teamId,
        userId: userProfile.userId,
        role: 'member',
        joinedAt: now,
      }).catch(() => {});
      await updateDoc(doc(db, 'teams', tm.teamId), {
        memberCount: increment(1),
        updatedAt: now,
      }).catch(() => {});
      onOpenTeam?.({
        ...tm,
        memberCount: (tm.memberCount || 0) + 1,
        updatedAt: now,
      });
      onClose();
    } finally {
      setJoiningTeamId(null);
    }
  };

  const handleJoinGroup = async (g: SocialGroup) => {
    if (!currentUser || joiningGroupId) return;
    const isMember = g.ownerId === currentUser.uid || (g.memberIds || []).includes(currentUser.uid);
    if (isMember) {
      onOpenGroup?.(g);
      onClose();
      return;
    }
    setJoiningGroupId(g.groupId);
    try {
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'groups', g.groupId), {
        memberIds: arrayUnion(currentUser.uid),
        memberCount: increment(1),
        updatedAt: now,
      });
      onOpenGroup?.({
        ...g,
        memberIds: Array.from(new Set([...(g.memberIds || []), currentUser.uid])),
        memberCount: (g.memberCount || 0) + 1,
        updatedAt: now,
      });
      onClose();
    } finally {
      setJoiningGroupId(null);
    }
  };

  const hasQuery = searchTerm.trim().length > 0;
  const usersToShow =
    userSearchResult.exactMatches.length > 0
      ? userSearchResult.exactMatches
      : userSearchResult.similarMatches;
  const postsToShow =
    postSearchResult.exactMatches.length > 0
      ? postSearchResult.exactMatches
      : postSearchResult.similarMatches;

  const showingSimilarFallback =
    hasQuery &&
    userSearchResult.exactMatches.length === 0 &&
    postSearchResult.exactMatches.length === 0 &&
    matchingGroups.length === 0 &&
    matchingPublicTeams.length === 0 &&
    (userSearchResult.similarMatches.length > 0 || postSearchResult.similarMatches.length > 0);

  const showTeamsSection =
    (activeFilter === 'all' || activeFilter === 'teams') &&
    matchingPublicTeams.length > 0 &&
    (hasQuery || activeFilter === 'teams');
  const showGroupsSection =
    (activeFilter === 'all' || activeFilter === 'groups') &&
    matchingGroups.length > 0 &&
    (hasQuery || activeFilter === 'groups');
  const showAccountsSection =
    (activeFilter === 'all' || activeFilter === 'accounts') && usersToShow.length > 0;
  const showPostsSection =
    (activeFilter === 'all' || activeFilter === 'posts') &&
    postsToShow.length > 0 &&
    (hasQuery || activeFilter === 'posts');

  const nothingFound =
    (activeFilter === 'all' &&
      usersToShow.length === 0 &&
      postsToShow.length === 0 &&
      matchingGroups.length === 0 &&
      matchingPublicTeams.length === 0) ||
    (activeFilter === 'accounts' && usersToShow.length === 0) ||
    (activeFilter === 'posts' && postsToShow.length === 0) ||
    (activeFilter === 'groups' && matchingGroups.length === 0) ||
    (activeFilter === 'teams' && matchingPublicTeams.length === 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#16132b] w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 dark:border-purple-950/60 flex flex-col max-h-[86vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-purple-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-[#7560DF]" />
            <h2 className="font-bold text-base text-slate-900 dark:text-white">
              Search Posts, Accounts, Groups & Teams
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-purple-900/30 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input + Category Filter */}
        <div className="p-4 border-b border-slate-100 dark:border-purple-950/30 bg-slate-50/50 dark:bg-[#120f24]/50 space-y-2.5">
          <div className="relative">
            <Search className="w-4.5 h-4.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('homeSearchPlaceholder')}
              className="w-full pl-10 pr-12 py-2.5 rounded-2xl bg-white dark:bg-[#1a1633] border border-slate-200 dark:border-purple-900/50 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#7560DF]"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['all', 'posts', 'accounts', 'groups', 'teams'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-all ${
                  activeFilter === tab
                    ? 'bg-[#7560DF] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1a1633] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-purple-900/40'
                }`}
              >
                {tab === 'all'
                  ? 'All'
                  : tab === 'posts'
                  ? `${t('matchingPosts')} (${postsToShow.length})`
                  : tab === 'accounts'
                  ? `${t('matchingAccounts')} (${usersToShow.length})`
                  : tab === 'groups'
                  ? `Groups (${matchingGroups.length})`
                  : `Public Teams (${matchingPublicTeams.length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {showingSimilarFallback && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200 font-semibold">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{t('noExactMatchShowingSimilar')}</span>
            </div>
          )}

          {nothingFound ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Search className="w-8 h-8 mx-auto opacity-40 text-[#7560DF]" />
              <p className="text-sm font-semibold">
                {hasQuery ? `No results found for "${searchTerm}"` : 'Type to search posts, accounts, or groups'}
              </p>
              <p className="text-xs">
                Try searching by post words, topic, @username, or group name.
              </p>
            </div>
          ) : (
            <>
              {/* Matching Public Teams (Strictly Public Teams Only — Private Teams never exposed) */}
              {showTeamsSection && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                    <Globe className="w-3.5 h-3.5 text-[#7560DF]" />
                    <span>Public Teams ({matchingPublicTeams.length})</span>
                  </div>

                  {matchingPublicTeams.map((tm) => {
                    const isMember = Boolean(
                      currentUser && (tm.ownerId === currentUser.uid || myTeamIds.has(tm.teamId))
                    );
                    return (
                      <div
                        key={tm.teamId}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-[#1a1633] border border-slate-100 dark:border-purple-950/40 flex items-center justify-between gap-3 hover:border-[#7560DF]/40 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onOpenTeam?.(tm);
                            onClose();
                          }}
                          className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#7560DF] to-[#9E8CF8] text-white flex items-center justify-center shrink-0">
                            {tm.photoURL ? (
                              <img src={tm.photoURL} alt={tm.name} className="w-full h-full object-cover" />
                            ) : (
                              <Layers className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {tm.name}
                              </h4>
                              {tm.teamUsername && (
                                <span className="text-[11px] font-bold text-[#7560DF] dark:text-[#A798F8] shrink-0">
                                  @{tm.teamUsername}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {(tm.memberCount || 1).toLocaleString()} {t('membersCount')}
                              {tm.description ? ` · ${tm.description}` : ''}
                            </p>
                          </div>
                        </button>

                        {isMember ? (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenTeam?.(tm);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1 shrink-0"
                          >
                            <span>{t('joinedBadge')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={joiningTeamId === tm.teamId}
                            onClick={() => handleJoinPublicTeam(tm)}
                            className="px-3.5 py-2 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                          >
                            {joiningTeamId === tm.teamId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" />
                            )}
                            <span>{t('joinTeam')}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Matching Groups (with Join -> Open Group) */}
              {showGroupsSection && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                    <Users className="w-3.5 h-3.5 text-[#7560DF]" />
                    <span>Groups ({matchingGroups.length})</span>
                  </div>

                  {matchingGroups.map((g) => {
                    const isMember = Boolean(
                      currentUser &&
                        (g.ownerId === currentUser.uid || (g.memberIds || []).includes(currentUser.uid))
                    );
                    return (
                      <div
                        key={g.groupId}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-[#1a1633] border border-slate-100 dark:border-purple-950/40 flex items-center justify-between gap-3 hover:border-[#7560DF]/40 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (isMember) {
                              onOpenGroup?.(g);
                              onClose();
                            }
                          }}
                          className={`flex items-center gap-3 flex-1 min-w-0 text-left ${isMember ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          <div className="w-11 h-11 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#7560DF] to-[#9E8CF8] text-white flex items-center justify-center shrink-0">
                            {g.photoURL ? (
                              <img src={g.photoURL} alt={g.name} className="w-full h-full object-cover" />
                            ) : (
                              <Users className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {g.name}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {(g.memberCount || 1).toLocaleString()} {t('membersCount')}
                              {g.description ? ` · ${g.description}` : ''}
                            </p>
                          </div>
                        </button>

                        {isMember ? (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenGroup?.(g);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1 shrink-0"
                          >
                            <span>{t('joinedBadge')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={joiningGroupId === g.groupId}
                            onClick={() => handleJoinGroup(g)}
                            className="px-3.5 py-2 rounded-xl bg-[#7560DF] hover:bg-[#624ec7] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                          >
                            {joiningGroupId === g.groupId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" />
                            )}
                            <span>{t('joinGroupBtn')}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Matching / Similar Posts */}
              {showPostsSection && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                    <FileText className="w-3.5 h-3.5 text-[#7560DF]" />
                    <span>
                      {t('matchingPosts')} ({postsToShow.length})
                    </span>
                    {hasQuery && postSearchResult.exactMatches.length === 0 && (
                      <span className="ml-auto text-[10px] font-bold text-amber-600 dark:text-amber-400 normal-case">
                        Similar match
                      </span>
                    )}
                  </div>

                  {postsToShow.map((post) => {
                    const postAuthor = allUsers.find((u) => u.userId === post.authorId);
                    const authorOnline = isUserOnlineNow(postAuthor, nowTickMs);
                    const hideAuthorOnline = Boolean(postAuthor?.hideOnlineStatus);
                    return (
                    <div
                      key={post.postId}
                      onClick={() => {
                        if (onSelectPost) {
                          onSelectPost(post.postId);
                        } else {
                          onViewProfile(post.authorId);
                        }
                        onClose();
                      }}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-[#1a1633] border border-slate-100 dark:border-purple-950/40 hover:border-[#7560DF]/50 cursor-pointer transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src={
                                post.authorPhotoURL ||
                                `https://api.dicebear.com/7.x/bottts/svg?seed=${post.authorUsername}`
                              }
                              alt={post.authorDisplayName}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                            <OnlineDot online={authorOnline} hidden={hideAuthorOnline} size="xs" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                <StyledUserName userId={post.authorId} name={post.authorDisplayName} />
                              </p>
                              <OnlineStatusPill online={authorOnline} hidden={hideAuthorOnline} compact />
                            </div>
                            <p className="text-[11px] text-[#7560DF] dark:text-[#A798F8] truncate">
                              @{post.authorUsername}
                            </p>
                          </div>
                        </div>

                        {post.mediaType !== 'none' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#7560DF]/10 text-[#7560DF] dark:text-[#B09EFC] text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                            {post.mediaType === 'video' ? (
                              <VideoIcon className="w-3 h-3" />
                            ) : (
                              <ImageIcon className="w-3 h-3" />
                            )}
                            <span>{post.mediaType}</span>
                          </span>
                        )}
                      </div>

                      {post.content && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {formatRichPreviewText(post.content)}
                        </p>
                      )}

                      {post.mediaUrl && post.mediaType === 'image' && (
                        <img
                          src={post.mediaUrl}
                          alt="Post media preview"
                          className="w-full h-28 object-cover rounded-xl"
                        />
                      )}
                    </div>
                    );
                  })}
                </div>
              )}

              {/* Matching / Similar Accounts */}
              {showAccountsSection && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                    <Users className="w-3.5 h-3.5 text-[#7560DF]" />
                    <span>
                      {t('matchingAccounts')} ({usersToShow.length})
                    </span>
                    {hasQuery && userSearchResult.exactMatches.length === 0 && (
                      <span className="ml-auto text-[10px] font-bold text-amber-600 dark:text-amber-400 normal-case">
                        Similar match
                      </span>
                    )}
                  </div>

                  {usersToShow.map((user: UserProfile) => {
                    const isFollowing = followingIds.has(user.userId);
                    const isFollowedBy = followerIds.has(user.userId);
                    const pinned = isPinnedAllUser(user);
                    const online = isUserOnlineNow(user, nowTickMs);
                    const hideOnline = Boolean(user.hideOnlineStatus);

                    return (
                      <div
                        key={user.userId}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                          pinned
                            ? 'bg-[#7560DF]/[0.05] dark:bg-[#1d183b] border-[#7560DF]/40 dark:border-[#7560DF]/50 hover:border-[#7560DF]'
                            : 'bg-slate-50 dark:bg-[#1a1633] border-slate-100 dark:border-purple-950/40 hover:border-[#7560DF]/40'
                        }`}
                      >
                        <div
                          onClick={() => {
                            onViewProfile(user.userId);
                            onClose();
                          }}
                          className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                        >
                          <div className="relative shrink-0">
                            <img
                              src={
                                user.photoURL ||
                                `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`
                              }
                              alt={user.displayName}
                              className="w-11 h-11 rounded-full object-cover ring-2 ring-[#7560DF]/20"
                            />
                            <OnlineDot online={online} hidden={hideOnline} size="md" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                <StyledUserName userId={user.userId} name={user.displayName} />
                              </h4>
                              <GoldVerifiedBadge userId={user.userId} size="xs" />
                              <OnlineStatusPill online={online} hidden={hideOnline} compact />
                              {hasQuery &&
                                isSearchPriorityActiveForUser(user, isUserGoldVerified(user.userId)) && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[10px] font-extrabold shrink-0">
                                    Priority
                                  </span>
                                )}
                              {pinned && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#7560DF]/15 text-[#7560DF] dark:text-[#B09EFC] text-[10px] font-extrabold shrink-0">
                                  <Pin className="w-2.5 h-2.5" />
                                  Pinned
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              @{user.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isFollowing ? (
                            <button
                              onClick={() => unfollowUser(user.userId)}
                              className="px-2.5 py-1.5 rounded-full text-xs font-semibold bg-slate-200 dark:bg-purple-950/60 text-slate-700 dark:text-slate-300 flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t('following')}</span>
                            </button>
                          ) : isFollowedBy ? (
                            <button
                              onClick={() => followUser(user.userId)}
                              className="px-2.5 py-1.5 rounded-full text-xs font-bold bg-[#7560DF] text-white flex items-center gap-1 shadow-sm"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{t('followBack')}</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => followUser(user.userId)}
                              className="px-2.5 py-1.5 rounded-full text-xs font-semibold bg-[#7560DF]/15 text-[#7560DF] dark:text-[#B09EFC] hover:bg-[#7560DF]/25 flex items-center gap-1"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{t('follow')}</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              onSelectUserToChat({
                                userId: user.userId,
                                username: user.username,
                                displayName: user.displayName,
                                photoURL: user.photoURL
                              });
                              onClose();
                            }}
                            className="p-2 rounded-full bg-[#7560DF] hover:bg-[#624ec7] text-white shadow-sm transition-colors"
                            title="Open Chat"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
