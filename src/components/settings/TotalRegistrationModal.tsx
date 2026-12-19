import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { DeletedAccountRecord } from '../../types';
import { REMOVED_ACCOUNT_IDS } from '../../lib/socialHelpers';
import { useBackHandler } from '../../lib/backNavigation';
import { GoldVerifiedBadge } from '../common/GoldVerifiedBadge';
import { StyledUserName } from '../common/StyledUserName';
import { X, Users, Trash2, Search, UserCheck, RefreshCw } from 'lucide-react';

interface TotalRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RegistrationTab = 'active' | 'deleted';

export const TotalRegistrationModal: React.FC<TotalRegistrationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { allUsers, isOwner, isAdmin, refreshDirectory } = useAuth();
  const canAccess = isOwner || isAdmin;
  useBackHandler(isOpen && canAccess, onClose);

  const [activeTab, setActiveTab] = useState<RegistrationTab>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletedAccounts, setDeletedAccounts] = useState<DeletedAccountRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshDirectory();
    } catch {
      // ignore transient error
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !canAccess) return;

    refreshDirectory().catch(() => {});

    const unsub = onSnapshot(
      collection(db, 'deletedAccounts'),
      (snap) => {
        const list: DeletedAccountRecord[] = [];
        snap.forEach((d) => {
          const rec = d.data() as DeletedAccountRecord;
          if (rec && rec.userId) list.push(rec);
        });
        setDeletedAccounts(list);
      },
      () => {}
    );

    return () => unsub();
  }, [isOpen, canAccess, refreshDirectory]);

  const activeAlphabetical = useMemo(() => {
    const clean = allUsers.filter((u) => !REMOVED_ACCOUNT_IDS.has(u.userId));
    return [...clean].sort((a, b) => {
      const nameA = (a.displayName || a.username || '').trim();
      const nameB = (b.displayName || b.username || '').trim();
      const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return (a.username || '').localeCompare(b.username || '', undefined, { sensitivity: 'base' });
    });
  }, [allUsers]);

  const deletedAlphabetical = useMemo(() => {
    const activeIds = new Set(activeAlphabetical.map((u) => u.userId));
    const filtered = deletedAccounts.filter((d) => !activeIds.has(d.userId));
    return [...filtered].sort((a, b) => {
      const nameA = (a.displayName || a.username || '').trim();
      const nameB = (b.displayName || b.username || '').trim();
      const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return (a.username || '').localeCompare(b.username || '', undefined, { sensitivity: 'base' });
    });
  }, [deletedAccounts, activeAlphabetical]);

  const filteredActive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeAlphabetical;
    return activeAlphabetical.filter(
      (u) =>
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [activeAlphabetical, searchQuery]);

  const filteredDeleted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deletedAlphabetical;
    return deletedAlphabetical.filter(
      (d) =>
        (d.displayName || '').toLowerCase().includes(q) ||
        (d.username || '').toLowerCase().includes(q)
    );
  }, [deletedAlphabetical, searchQuery]);

  if (!isOpen || !canAccess) return null;

  const formatDate = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#16132b] w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 dark:border-purple-950/60 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-purple-950/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#7560DF]/15 text-[#7560DF] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                Total Registration Account
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Alphabetical directory (A–Z) · Owner &amp; Admin
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh accounts"
              className="p-1.5 rounded-full text-slate-400 hover:text-[#7560DF] hover:bg-slate-100 dark:hover:bg-purple-900/30 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-purple-900/30 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="px-5 pt-4 grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#7560DF]/10 border border-[#7560DF]/20 text-center">
            <span className="text-xl font-extrabold text-[#7560DF] dark:text-[#B09EFC] tabular-nums block">
              {activeAlphabetical.length.toLocaleString()}
            </span>
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Registered
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
            <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums block">
              {deletedAlphabetical.length.toLocaleString()}
            </span>
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Deleted
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#201c38] border border-slate-200/70 dark:border-purple-900/40 text-center">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums block">
              {(activeAlphabetical.length + deletedAlphabetical.length).toLocaleString()}
            </span>
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Total
            </span>
          </div>
        </div>

        {/* Tabs + Search */}
        <div className="px-5 pt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#201c38]">
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'active'
                  ? 'bg-white dark:bg-[#7560DF] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Accounts ({activeAlphabetical.length.toLocaleString()})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('deleted')}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'deleted'
                  ? 'bg-white dark:bg-rose-600 text-rose-600 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Deleted ({deletedAlphabetical.length.toLocaleString()})</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'active'
                  ? 'Search registered accounts...'
                  : 'Search deleted accounts...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#201c38] border border-slate-200 dark:border-purple-900/40 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#7560DF]"
            />
          </div>
        </div>

        {/* Alphabetical List */}
        <div className="p-5 pt-3 overflow-y-auto flex-1 space-y-2">
          {activeTab === 'active' ? (
            filteredActive.length === 0 ? (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-8">
                No accounts found.
              </p>
            ) : (
              filteredActive.map((u, idx) => (
                <div
                  key={u.userId}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-[#201c38] border border-slate-200/70 dark:border-purple-900/40 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-extrabold text-slate-400 w-6 text-right tabular-nums shrink-0">
                      {idx + 1}.
                    </span>
                    <img
                      src={
                        u.photoURL ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`
                      }
                      alt={u.displayName}
                      className="w-9 h-9 rounded-full object-cover shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1 min-w-0">
                        <StyledUserName userId={u.userId} name={u.displayName} className="truncate" />
                        <GoldVerifiedBadge userId={u.userId} size="xs" />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        @{u.username}
                      </p>
                    </div>
                  </div>
                  {u.createdAt && (
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0 tabular-nums">
                      {formatDate(u.createdAt)}
                    </span>
                  )}
                </div>
              ))
            )
          ) : filteredDeleted.length === 0 ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-8 space-y-1">
              <p className="font-semibold">No deleted accounts recorded yet.</p>
              <p className="text-[11px] opacity-80">
                Accounts deleted by users will appear here with their names and count.
              </p>
            </div>
          ) : (
            filteredDeleted.map((d, idx) => (
              <div
                key={d.userId}
                className="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-extrabold text-rose-400 w-6 text-right tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <img
                    src={
                      d.photoURL ||
                      `https://api.dicebear.com/7.x/bottts/svg?seed=${d.username}`
                    }
                    alt={d.displayName}
                    className="w-9 h-9 rounded-full object-cover shrink-0 bg-white opacity-80"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{d.displayName}</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[9px] font-extrabold uppercase shrink-0">
                        Deleted
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      @{d.username}
                    </p>
                  </div>
                </div>
                {d.deletedAt && (
                  <span className="text-[10px] font-semibold text-rose-500/80 shrink-0 tabular-nums">
                    {formatDate(d.deletedAt)}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
