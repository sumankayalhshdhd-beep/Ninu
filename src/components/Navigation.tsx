import {
  Bell,
  Compass,
  Download,
  Film,
  Home,
  MessageCircle,
  PlusSquare,
  Settings,
  User,
} from 'lucide-react';
import type { NavTab, UserProfile } from '../types/ninu';
import { NinuLogo } from './NinuLogo';
import { SafeImage } from './SafeImage';

interface NavigationProps {
  activeTab: NavTab;
  profile: UserProfile;
  unreadNotifications: number;
  unreadMessages: number;
  isInstalled: boolean;
  onSelectTab: (tab: NavTab) => void;
  onOpenCreate: () => void;
  onOpenInstallApp: () => void;
}

export function Navigation({
  activeTab,
  profile,
  unreadNotifications,
  unreadMessages,
  isInstalled,
  onSelectTab,
  onOpenCreate,
  onOpenInstallApp,
}: NavigationProps) {
  const desktopItems: Array<{
    id: NavTab | 'create';
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'reels', label: 'Reels', icon: Film },
    { id: 'messages', label: 'Messages', icon: MessageCircle, badge: unreadMessages },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'create', label: 'Create', icon: PlusSquare },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col fixed top-0 left-0 bottom-0 w-60 bg-white dark:bg-[#191015] border-r border-[#F2DFE6] dark:border-[#34212C] px-4 py-6 z-30">
        <button
          onClick={() => onSelectTab('home')}
          className="px-3 mb-8 text-left cursor-pointer"
          aria-label="NINU Home"
        >
          <NinuLogo size="md" />
        </button>

        <nav className="flex-1 flex flex-col gap-1" aria-label="Primary navigation">
          {desktopItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id !== 'create' && activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => (item.id === 'create' ? onOpenCreate() : onSelectTab(item.id))}
                className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-[15px] transition-colors min-h-[46px] cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] font-semibold'
                    : 'text-[#3A2730] dark:text-[#EAD8DF] hover:bg-[#FFF5F9] dark:hover:bg-[#261720] font-medium'
                }`}
              >
                <span className="relative flex items-center justify-center shrink-0">
                  {item.id === 'profile' ? (
                    <SafeImage
                      src={profile.photoURL}
                      alt={profile.displayName}
                      fallbackLabel={profile.displayName}
                      isAvatar
                      className={`w-6 h-6 rounded-full object-cover ${
                        isActive ? 'ring-2 ring-[#E83E79]' : ''
                      }`}
                    />
                  ) : (
                    <Icon
                      className="w-[22px] h-[22px]"
                      strokeWidth={isActive ? 2.4 : 1.9}
                    />
                  )}
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E83E79] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {!isInstalled && (
          <button
            onClick={onOpenInstallApp}
            className="mt-2 w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] hover:bg-[#FADCE8] dark:hover:bg-[#462133] text-[#E83E79] text-sm font-semibold transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-[18px] h-[18px] shrink-0" />
            <span>Install App</span>
          </button>
        )}

        <button
          onClick={() => onSelectTab('profile')}
          className="mt-4 pt-4 border-t border-[#F2DFE6] dark:border-[#34212C] flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-[#FFF5F9] dark:hover:bg-[#261720] transition-colors text-left cursor-pointer"
        >
          <SafeImage
            src={profile.photoURL}
            alt={profile.displayName}
            fallbackLabel={profile.displayName}
            isAvatar
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#F2DFE6] dark:border-[#3B2632]"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
              @{profile.username}
            </p>
          </div>
        </button>
      </aside>

      {/* Tablet Icon Rail (md to lg) */}
      <aside className="hidden md:flex lg:hidden flex-col items-center fixed top-0 left-0 bottom-0 w-20 bg-white dark:bg-[#191015] border-r border-[#F2DFE6] dark:border-[#34212C] py-5 z-30">
        <button
          onClick={() => onSelectTab('home')}
          className="mb-7 cursor-pointer"
          aria-label="NINU Home"
        >
          <NinuLogo size="sm" showWordmark={false} />
        </button>

        <nav className="flex-1 flex flex-col items-center gap-2" aria-label="Tablet navigation">
          {desktopItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id !== 'create' && activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => (item.id === 'create' ? onOpenCreate() : onSelectTab(item.id))}
                title={item.label}
                aria-label={item.label}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors relative cursor-pointer ${
                  isActive
                    ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79]'
                    : 'text-[#3A2730] dark:text-[#EAD8DF] hover:bg-[#FFF5F9] dark:hover:bg-[#261720]'
                }`}
              >
                {item.id === 'profile' ? (
                  <SafeImage
                    src={profile.photoURL}
                    alt={profile.displayName}
                    fallbackLabel={profile.displayName}
                    isAvatar
                    className={`w-7 h-7 rounded-full object-cover ${
                      isActive ? 'ring-2 ring-[#E83E79]' : ''
                    }`}
                  />
                ) : (
                  <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 1.9} />
                )}
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E83E79] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Compact Top Header (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/92 dark:bg-[#191015]/92 backdrop-blur-md border-b border-[#F2DFE6] dark:border-[#34212C] px-4 flex items-center justify-between pt-safe">
        <button
          onClick={() => onSelectTab('home')}
          className="cursor-pointer flex items-center min-h-[44px]"
          aria-label="NINU Home"
        >
          <NinuLogo size="sm" />
        </button>

        <div className="flex items-center gap-0.5">
          <button
            onClick={() => onSelectTab('notifications')}
            aria-label="Notifications"
            className={`relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
              activeTab === 'notifications'
                ? 'text-[#E83E79]'
                : 'text-[#3A2730] dark:text-[#EAD8DF]'
            }`}
          >
            <Bell className="w-[22px] h-[22px]" strokeWidth={activeTab === 'notifications' ? 2.4 : 1.9} />
            {unreadNotifications > 0 && (
              <span className="absolute top-2 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#E83E79] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>
          <button
            onClick={() => onSelectTab('messages')}
            aria-label="Messages"
            className={`relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
              activeTab === 'messages'
                ? 'text-[#E83E79]'
                : 'text-[#3A2730] dark:text-[#EAD8DF]'
            }`}
          >
            <MessageCircle className="w-[22px] h-[22px]" strokeWidth={activeTab === 'messages' ? 2.4 : 1.9} />
            {unreadMessages > 0 && (
              <span className="absolute top-2 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#E83E79] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadMessages > 9 ? '9+' : unreadMessages}
              </span>
            )}
          </button>
          <button
            onClick={() => onSelectTab('settings')}
            aria-label="Settings"
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
              activeTab === 'settings'
                ? 'text-[#E83E79]'
                : 'text-[#3A2730] dark:text-[#EAD8DF]'
            }`}
          >
            <Settings className="w-[21px] h-[21px]" strokeWidth={activeTab === 'settings' ? 2.4 : 1.9} />
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (58px, Android thumb zone) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191015]/95 backdrop-blur-md border-t border-[#F2DFE6] dark:border-[#34212C] pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px] items-center">
          {[
            { id: 'home' as const, label: 'Home', icon: Home },
            { id: 'explore' as const, label: 'Explore', icon: Compass },
            { id: 'create' as const, label: 'Create', icon: PlusSquare },
            { id: 'reels' as const, label: 'Reels', icon: Film },
            { id: 'profile' as const, label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = item.id !== 'create' && activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => (item.id === 'create' ? onOpenCreate() : onSelectTab(item.id))}
                aria-label={item.label}
                className={`flex flex-col items-center justify-center min-h-[48px] gap-0.5 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[#E83E79]'
                    : 'text-[#6B515C] dark:text-[#B996A4]'
                }`}
              >
                {item.id === 'profile' ? (
                  <SafeImage
                    src={profile.photoURL}
                    alt={profile.displayName}
                    fallbackLabel={profile.displayName}
                    isAvatar
                    className={`w-[24px] h-[24px] rounded-full object-cover ${
                      isActive ? 'ring-2 ring-[#E83E79]' : ''
                    }`}
                  />
                ) : (
                  <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 1.9} />
                )}
                <span className="text-[10px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
