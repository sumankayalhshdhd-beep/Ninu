import { useState } from 'react';
import {
  Bell,
  Download,
  Lock,
  LogOut,
  MessageCircle,
  Moon,
  PlusCircle,
  Shield,
  Sun,
} from 'lucide-react';
import type { UserProfile, UserSecret } from '../types/ninu';

interface SettingsViewProps {
  profile: UserProfile;
  secret: UserSecret;
  onToggleTheme: (theme: 'light' | 'dark') => void;
  onTogglePrivate: (isPrivate: boolean) => void;
  onToggleNotifications: (enabled: boolean) => void;
  onToggleMessages: (enabled: boolean) => void;
  onSeedShowcase: () => Promise<void>;
  onOpenInstallApp: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  profile,
  secret,
  onToggleTheme,
  onTogglePrivate,
  onToggleNotifications,
  onToggleMessages,
  onSeedShowcase,
  onOpenInstallApp,
  onSignOut,
}: SettingsViewProps) {
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedShowcase();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#24161D] dark:text-[#FDF2F6]">
          Settings
        </h1>
        <p className="text-sm text-[#6B515C] dark:text-[#B996A4]">
          Manage your appearance, privacy, and account preferences.
        </p>
      </div>

      {/* Appearance */}
      <section className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden divide-y divide-[#FAF0F4] dark:divide-[#291922]">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
              {secret.theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                Appearance
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
                Switch between Porcelain Pink and Midnight Plum
              </p>
            </div>
          </div>
          <div className="flex items-center p-1 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] shrink-0">
            <button
              onClick={() => onToggleTheme('light')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                secret.theme === 'light'
                  ? 'bg-[#E83E79] text-white'
                  : 'text-[#6B515C] dark:text-[#CFAEB9]'
              }`}
            >
              Light
            </button>
            <button
              onClick={() => onToggleTheme('dark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                secret.theme === 'dark'
                  ? 'bg-[#E83E79] text-white'
                  : 'text-[#6B515C] dark:text-[#CFAEB9]'
              }`}
            >
              Dark
            </button>
          </div>
        </div>
      </section>

      {/* Privacy & Communication */}
      <section className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden divide-y divide-[#FAF0F4] dark:divide-[#291922]">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                Private account
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
                Show a privacy indicator on your profile
              </p>
            </div>
          </div>
          <button
            role="switch"
            aria-checked={profile.isPrivate}
            onClick={() => onTogglePrivate(!profile.isPrivate)}
            className={`w-12 h-7 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
              profile.isPrivate ? 'bg-[#E83E79]' : 'bg-[#E6D1DA] dark:bg-[#49303C]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                profile.isPrivate ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                Activity notifications
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
                Receive alerts for likes, comments, and followers
              </p>
            </div>
          </div>
          <button
            role="switch"
            aria-checked={secret.notificationsEnabled}
            onClick={() => onToggleNotifications(!secret.notificationsEnabled)}
            className={`w-12 h-7 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
              secret.notificationsEnabled ? 'bg-[#E83E79]' : 'bg-[#E6D1DA] dark:bg-[#49303C]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                secret.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                Direct messages
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
                Allow members to start a message thread with you
              </p>
            </div>
          </div>
          <button
            role="switch"
            aria-checked={secret.allowMessages}
            onClick={() => onToggleMessages(!secret.allowMessages)}
            className={`w-12 h-7 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
              secret.allowMessages ? 'bg-[#E83E79]' : 'bg-[#E6D1DA] dark:bg-[#49303C]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                secret.allowMessages ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Starter Content */}
      {!secret.hasSeededDemo && (
        <section className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
                Starter showcase posts
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
                Publish 4 curated sample posts, 1 reel, and 1 story to your profile
              </p>
            </div>
          </div>
          <button
            onClick={() => void handleSeed()}
            disabled={seeding}
            className="px-4 py-2 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] disabled:opacity-60"
          >
            {seeding ? 'Adding...' : 'Add showcase'}
          </button>
        </section>
      )}

      {/* Install App / Android APK */}
      <section className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
              Install app / Android APK guide
            </p>
            <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
              Launch NINU from your home screen or package it as an APK
            </p>
          </div>
        </div>
        <button
          onClick={onOpenInstallApp}
          className="px-4 py-2 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] hover:bg-[#FADCE8] dark:hover:bg-[#462133] text-[#E83E79] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
        >
          Install
        </button>
      </section>

      {/* Account Info & Sign Out */}
      <section className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden divide-y divide-[#FAF0F4] dark:divide-[#291922]">
        <div className="p-4 sm:p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
              Private account email
            </p>
            <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
              {secret.email || 'Signed in with Google'} · Visible only to you
            </p>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="w-full p-4 sm:p-5 flex items-center gap-3.5 text-left hover:bg-[#FFF5F9] dark:hover:bg-[#261720] text-[#C92862] dark:text-[#FF85B3] font-semibold text-sm cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign out of NINU</span>
        </button>
      </section>
    </div>
  );
}
