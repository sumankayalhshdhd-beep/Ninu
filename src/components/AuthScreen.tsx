import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, Download, Heart, MessageCircle, Play, ShieldCheck } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { auth, googleProvider } from '../lib/firebase';
import { GENERATED_MEDIA } from '../types/ninu';
import { InstallAppModal } from './InstallAppModal';
import { NinuLogo } from './NinuLogo';
import { SafeImage } from './SafeImage';

export function AuthScreen() {
  const { isInstalled } = usePWAInstall();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showInstall, setShowInstall] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else if (msg.includes('popup-blocked')) {
        setError('Please allow popups for this site and try again.');
      } else {
        setError(msg);
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9FB] dark:bg-[#140D11] text-[#24161D] dark:text-[#FDF2F6] flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <NinuLogo size="md" />
        <div className="flex items-center gap-2 shrink-0">
          {!isInstalled && (
            <button
              onClick={() => setShowInstall(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F2DFE6] dark:border-[#3B2632] bg-white dark:bg-[#1E141A] text-xs font-semibold text-[#24161D] dark:text-[#FDF2F6] hover:bg-[#FDF0F5] dark:hover:bg-[#331A26] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#E83E79]" />
              <span>Get App</span>
            </button>
          )}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#E83E79] hover:bg-[#FDF0F5] dark:hover:bg-[#331A26] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </header>

      {/* Main Split Showcase */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <section className="lg:col-span-5 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wider text-[#E83E79] mb-4">
            Original Social Journal · Stories &amp; Reels
          </p>
          <h1
            className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#24161D] dark:text-[#FDF2F6] leading-[1.08] mb-5"
            style={{ textWrap: 'balance' }}
          >
            Share your world in rose and white.
          </h1>
          <p className="text-base text-[#6B515C] dark:text-[#CFAEB9] leading-relaxed mb-8 max-w-md">
            NINU brings together everyday photos, 24-hour stories, vertical reels, and real-time messages in a calm, responsive space built for phone and desktop.
          </p>

          <div className="flex flex-col gap-3 max-w-sm">
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full h-12 rounded-2xl bg-[#E83E79] hover:bg-[#C92862] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Connecting account...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {error && (
              <p className="text-xs text-[#C92862] dark:text-[#FF85B3] bg-[#FDF0F5] dark:bg-[#3A1E2B] px-3.5 py-2.5 rounded-xl border border-[#F2DFE6] dark:border-[#552A3E]">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 text-xs text-[#6B515C] dark:text-[#B996A4] pt-2">
              <ShieldCheck className="w-4 h-4 text-[#E83E79] shrink-0" />
              <span>Protected with Google sign-in and private account settings.</span>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#F2DFE6] dark:border-[#34212C] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6B515C] dark:text-[#B996A4]">
            <span>Feed &amp; Stories</span>
            <span aria-hidden="true">·</span>
            <span>Vertical Reels</span>
            <span aria-hidden="true">·</span>
            <span>Direct Messages</span>
            <span aria-hidden="true">·</span>
            <span>Secure Uploads</span>
          </div>
        </section>

        {/* Visual Editorial Collage */}
        <section className="lg:col-span-7 grid grid-cols-12 gap-4 items-stretch">
          <div className="col-span-7 flex flex-col gap-4">
            <div className="relative rounded-3xl overflow-hidden border border-[#F2DFE6] dark:border-[#3B2632] aspect-[4/5] bg-white dark:bg-[#1E141A]">
              <SafeImage
                src={GENERATED_MEDIA.streetwear}
                alt="Editorial portrait in rose silk scarf"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 via-black/25 to-transparent text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeImage
                    src={GENERATED_MEDIA.avatarBloom}
                    alt="Creator avatar"
                    isAvatar
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-[#F472A8]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">Golden hour stroll</p>
                    <p className="text-[11px] text-white/80 truncate">Style · 2m ago</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-white/90">
                  <Heart className="w-4 h-4 fill-[#F472A8] text-[#F472A8]" />
                  <MessageCircle className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-5 flex flex-col gap-4">
            <div className="relative rounded-3xl overflow-hidden border border-[#F2DFE6] dark:border-[#3B2632] aspect-square bg-white dark:bg-[#1E141A]">
              <SafeImage
                src={GENERATED_MEDIA.cafe}
                alt="Blush latte and fresh pink peony"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="relative rounded-3xl overflow-hidden border border-[#F2DFE6] dark:border-[#3B2632] flex-1 min-h-[210px] bg-white dark:bg-[#1E141A]">
              <SafeImage
                src={GENERATED_MEDIA.sunset}
                alt="Rose pink coastal twilight reel"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15 flex flex-col justify-between p-4 text-white">
                <div className="self-end w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Rose Dusk Reel</p>
                  <p className="text-[11px] text-white/80">Coastal twilight</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      {showInstall && <InstallAppModal onClose={() => setShowInstall(false)} />}
    </div>
  );
}
