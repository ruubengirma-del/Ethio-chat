import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { preloadGoogleIdentity, renderInAppGoogleButton } from '../../lib/googleIdentity';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

export const DeleteAccountPage: React.FC = () => {
  const {
    currentUser,
    userProfile,
    loading,
    signIn,
    signInWithGoogle,
    signInWithGoogleCredential,
    deleteAccount,
    signOut,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletedSuccess, setDeletedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentUser) return;
    let cancelled = false;
    preloadGoogleIdentity().then((ready) => {
      if (cancelled || !ready || !googleBtnRef.current) return;
      renderInAppGoogleButton(googleBtnRef.current, async (idToken) => {
        if (cancelled) return;
        setSigningIn(true);
        setErrorMsg(null);
        try {
          await signInWithGoogleCredential(idToken);
        } catch (err: any) {
          setErrorMsg(err?.message || 'Google sign-in failed.');
        } finally {
          if (!cancelled) setSigningIn(false);
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [currentUser, signInWithGoogleCredential]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signIn(email.trim(), password);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Incorrect email or password.');
    } finally {
      setSigningIn(false);
    }
  };

  const handlePermanentDelete = async () => {
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteAccount();
      setDeletedSuccess(true);
      setShowConfirm(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-slate-50 dark:bg-[#0d0b18] text-slate-900 dark:text-slate-100 py-8 px-4 flex flex-col items-center">
      <div className="w-full max-w-xl space-y-5">
        <div className="flex items-center justify-between">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7560DF] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Ethio Chat</span>
          </a>
          <span className="text-[11px] font-semibold text-slate-400">
            Ethio Chat · Ruube Studio
          </span>
        </div>

        <div className="bg-white dark:bg-[#16132b] rounded-3xl p-6 shadow-xl border border-slate-200/80 dark:border-purple-950/60 space-y-5">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="Ethio Chat"
              className="w-12 h-12 rounded-2xl shadow-md object-cover shrink-0"
            />
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Ethio Chat — Delete Account
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permanently delete your Ethio Chat account and associated personal data
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#201c38] border border-slate-200/80 dark:border-purple-950/60 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-bold text-slate-900 dark:text-white">
              How to delete your account:
            </p>
            <ol className="list-decimal list-inside space-y-1">
              <li>
                Open <strong>Ethio Chat</strong> → <strong>Settings</strong> → tap{' '}
                <strong>Delete Account</strong>, OR sign in below on this page.
              </li>
              <li>Confirm permanent deletion when prompted.</li>
            </ol>
            <p className="pt-1 font-bold text-slate-900 dark:text-white">
              Data deleted immediately:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Profile details, display name, username, bio, profile &amp; cover photos</li>
              <li>Posts, stories, comments, followers/following records, and notifications</li>
              <li>Direct messages, media uploads, and linked device sessions</li>
              <li>Your authentication credentials (cannot be recovered once deleted)</li>
            </ul>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              Note: Minimal non-personal moderation or payment fraud-prevention records may be retained strictly as required for security and legal compliance.
            </p>
          </div>

          {deletedSuccess ? (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h2 className="font-extrabold text-base text-emerald-900 dark:text-emerald-200">
                  Account Deleted Permanently
                </h2>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Your Ethio Chat account and personal data have been permanently deleted.
                </p>
              </div>
              <a
                href="/"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-2xl bg-[#7560DF] hover:bg-[#624ec7] text-white font-bold text-xs shadow-md"
              >
                Return to Home
              </a>
            </div>
          ) : loading ? (
            <div className="py-6 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#7560DF]" />
            </div>
          ) : currentUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    Signed in as {userProfile?.displayName || currentUser.displayName || 'Ethio Chat User'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {userProfile?.username ? `@${userProfile.username} · ` : ''}
                    {userProfile?.email || currentUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#201c38] border border-slate-200 dark:border-purple-900/50 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0"
                >
                  Switch Account
                </button>
              </div>

              {!showConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  className="w-full py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-red-600/20"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete My Account Permanently</span>
                </button>
              ) : (
                <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-900/60 space-y-3 text-center">
                  <AlertTriangle className="w-7 h-7 text-red-600 mx-auto" />
                  <p className="text-xs font-bold text-red-800 dark:text-red-200">
                    Are you sure? This permanently deletes your Ethio Chat account and cannot be undone.
                  </p>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setShowConfirm(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white dark:bg-[#201c38] text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-purple-900/50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handlePermanentDelete}
                      className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Yes, Delete Forever</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Sign in to delete your account from the web:
              </p>

              <form onSubmit={handleEmailSignIn} className="space-y-2.5">
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Account email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#201c38] border border-slate-200 dark:border-purple-950/60 text-sm outline-none focus:ring-2 focus:ring-[#7560DF]"
                  />
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#201c38] border border-slate-200 dark:border-purple-950/60 text-sm outline-none focus:ring-2 focus:ring-[#7560DF]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full py-3 rounded-2xl bg-[#7560DF] hover:bg-[#624ec7] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Sign In to Continue</span>
                </button>
              </form>

              <div className="space-y-2">
                <div ref={googleBtnRef} className="flex justify-center min-h-[42px]" />
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle().catch((err: any) => setErrorMsg(err?.message || 'Google sign-in failed.'))}
                  className="w-full py-2.5 rounded-2xl bg-slate-100 dark:bg-[#201c38] hover:bg-slate-200 dark:hover:bg-[#2b254b] text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Or continue with Google Sign-In
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
