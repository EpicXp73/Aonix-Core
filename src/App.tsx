import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from './lib/firebase.ts';
import { PublicSite } from './components/PublicSite.tsx';
import { DashboardApp } from './components/DashboardApp.tsx';
import type { PublicPage } from './types/aonix.ts';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [view, setView] = useState<'public' | 'dashboard'>('public');
  const [publicPage, setPublicPage] = useState<PublicPage>('landing');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      setView('dashboard');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setView('public');
    setPublicPage('landing');
  };

  const handleOpenConsole = () => {
    if (user) {
      setView('dashboard');
    } else {
      setPublicPage('login');
      setView('public');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050506] flex items-center justify-center text-sm text-zinc-400">
        Loading AONIX CORE...
      </div>
    );
  }

  if (view === 'dashboard' && user) {
    return (
      <DashboardApp
        userEmail={user.email || user.displayName || 'Operator'}
        onExitToSite={() => {
          setView('public');
          setPublicPage('landing');
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <PublicSite
      page={publicPage}
      onNavigate={setPublicPage}
      onOpenConsole={handleOpenConsole}
      onSignIn={handleSignIn}
      authError={authError}
      authLoading={authLoading}
      isSignedIn={Boolean(user)}
    />
  );
}
