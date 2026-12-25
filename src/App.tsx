/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Camera, Plus, WifiOff } from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  addComment,
  deletePost,
  ensureUserDocuments,
  fetchUserProfileById,
  markNotificationsRead,
  seedStarterShowcase,
  toggleFollow,
  toggleLike,
  toggleSavedPost,
  updateUserProfile,
  updateUserSecret,
} from './lib/ninuService';
import type {
  AppNotification,
  Conversation,
  NavTab,
  Post,
  Story,
  UserProfile,
  UserSecret,
} from './types/ninu';
import { AuthScreen } from './components/AuthScreen';
import { CreateModal } from './components/CreateModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { InstallAppModal } from './components/InstallAppModal';
import { MessagesView } from './components/MessagesView';
import { Navigation } from './components/Navigation';
import { NinuLogo } from './components/NinuLogo';
import { NotificationsView } from './components/NotificationsView';
import { PostCard } from './components/PostCard';
import { PostDetailModal } from './components/PostDetailModal';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { SafeImage } from './components/SafeImage';
import { SettingsView } from './components/SettingsView';
import { ShareModal } from './components/ShareModal';
import {
  StoriesTray,
  StoryViewerModal,
  type StoryGroup,
} from './components/StoriesTray';

function NinuApp() {
  const isOnline = useOnlineStatus();
  const { isInstalled } = usePWAInstall();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [secret, setSecret] = useState<UserSecret | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [feedFilter, setFeedFilter] = useState<'all' | 'following'>('all');
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);

  // Live collections
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  // Ephemeral UI state
  const [seenStoryIds, setSeenStoryIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('ninu_seen_stories');
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [createModalMode, setCreateModalMode] = useState<'post' | 'reel' | 'story' | null>(null);
  const [activeStory, setActiveStory] = useState<{ group: StoryGroup; startIndex: number } | null>(null);
  const [activePostModal, setActivePostModal] = useState<Post | null>(null);
  const [shareModalPost, setShareModalPost] = useState<Post | null>(null);
  const [pendingDmRecipient, setPendingDmRecipient] = useState<UserProfile | null>(null);
  const [pendingConvId, setPendingConvId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const docs = await ensureUserDocuments(user);
        setProfile(docs.profile);
        setSecret(docs.secret);
      } else {
        setProfile(null);
        setSecret(null);
        setPosts([]);
        setStories([]);
        setUsers([]);
        setFollowingIds(new Set());
        setSavedPostIds(new Set());
        setLikedPostIds(new Set());
        setNotifications([]);
        setConversations([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const isDark = secret?.theme === 'dark';
    document.documentElement.classList.toggle('dark', Boolean(isDark));
  }, [secret?.theme]);

  const uid = firebaseUser?.uid;

  // Subscribe to own profile & secret
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );
    const unsubSecret = onSnapshot(
      doc(db, 'userSecrets', uid),
      (snap) => {
        if (snap.exists()) setSecret(snap.data() as UserSecret);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `userSecrets/${uid}`),
    );
    return () => {
      unsubProfile();
      unsubSecret();
    };
  }, [authReady, uid]);

  // Subscribe to public posts & reels
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Post);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setPosts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts'),
    );
    return unsub;
  }, [authReady, uid]);

  // Check liked state for loaded posts once when post IDs change
  const postIdKey = useMemo(() => posts.map((p) => p.id).join(','), [posts]);
  useEffect(() => {
    if (!authReady || !uid || posts.length === 0) return;
    let active = true;
    const checkLikes = async () => {
      const next = new Set<string>();
      await Promise.all(
        posts.slice(0, 40).map(async (p) => {
          try {
            const snap = await getDoc(doc(db, 'posts', p.id, 'likes', uid));
            if (snap.exists()) next.add(p.id);
          } catch {
            // ignore individual lookup errors
          }
        }),
      );
      if (active) setLikedPostIds(next);
    };
    void checkLikes();
    return () => {
      active = false;
    };
  }, [authReady, uid, postIdKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to stories
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(collection(db, 'stories'), where('visibility', '==', 'public'), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Story);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setStories(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'stories'),
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to public user directory
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(collection(db, 'users'), where('isPublicDirectory', '==', true), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to own following list
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/following`;
    const q = query(collection(db, 'users', uid, 'following'), where('followerUid', '==', uid), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFollowingIds(new Set(snap.docs.map((d) => d.id)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to saved posts
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/savedPosts`;
    const q = query(collection(db, 'users', uid, 'savedPosts'), where('userId', '==', uid), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setSavedPostIds(new Set(snap.docs.map((d) => d.id)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to notifications
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/notifications`;
    const q = query(
      collection(db, 'users', uid, 'notifications'),
      where('recipientUid', '==', uid),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AppNotification);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to conversations
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', uid),
      limit(40),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Conversation);
        list.sort((a, b) => (b.lastMessageAt?.toMillis?.() ?? 0) - (a.lastMessageAt?.toMillis?.() ?? 0));
        setConversations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'conversations'),
    );
    return unsub;
  }, [authReady, uid]);

  // Keep activePostModal synced with live post counters
  const liveActivePost = useMemo(() => {
    if (!activePostModal) return null;
    return posts.find((p) => p.id === activePostModal.id) || activePostModal;
  }, [activePostModal, posts]);

  // Handlers
  const handleMarkStorySeen = useCallback((storyId: string) => {
    setSeenStoryIds((prev) => {
      if (prev.has(storyId)) return prev;
      const next = new Set(prev);
      next.add(storyId);
      try {
        localStorage.setItem('ninu_seen_stories', JSON.stringify(Array.from(next).slice(-100)));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleLike = useCallback(
    async (post: Post) => {
      if (!profile) return;
      const currently = likedPostIds.has(post.id);
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        if (currently) next.delete(post.id);
        else next.add(post.id);
        return next;
      });
      try {
        await toggleLike(post, profile, currently);
      } catch {
        setLikedPostIds((prev) => {
          const next = new Set(prev);
          if (currently) next.add(post.id);
          else next.delete(post.id);
          return next;
        });
      }
    },
    [profile, likedPostIds],
  );

  const handleToggleSave = useCallback(
    async (post: Post) => {
      if (!profile) return;
      const currently = savedPostIds.has(post.id);
      await toggleSavedPost(profile.uid, post.id, currently);
      showToast(currently ? 'Removed from saved' : 'Saved to your collection');
    },
    [profile, savedPostIds, showToast],
  );

  const handleQuickComment = useCallback(
    async (post: Post, text: string) => {
      if (!profile) return;
      await addComment(post, profile, text);
      showToast('Comment posted');
    },
    [profile, showToast],
  );

  const handleDeletePost = useCallback(
    async (post: Post) => {
      if (!profile || post.authorUid !== profile.uid) return;
      await deletePost(profile.uid, post.id);
      showToast('Post deleted');
    },
    [profile, showToast],
  );

  const handleToggleFollow = useCallback(
    async (targetUid: string) => {
      if (!profile || targetUid === profile.uid) return;
      const targetUser =
        users.find((u) => u.uid === targetUid) || (await fetchUserProfileById(targetUid));
      if (!targetUser) return;
      const currently = followingIds.has(targetUid);
      await toggleFollow(profile, targetUser, currently);
      if (viewedProfile && viewedProfile.uid === targetUid) {
        const refreshed = await fetchUserProfileById(targetUid);
        if (refreshed) setViewedProfile(refreshed);
      }
      showToast(currently ? `Unfollowed @${targetUser.username}` : `Following @${targetUser.username}`);
    },
    [profile, users, followingIds, viewedProfile, showToast],
  );

  const handleOpenProfile = useCallback(
    async (targetUid: string) => {
      if (!profile) return;
      if (targetUid === profile.uid) {
        setViewedProfile(null);
        setActiveTab('profile');
        return;
      }
      const found = users.find((u) => u.uid === targetUid) || (await fetchUserProfileById(targetUid));
      if (found) {
        setViewedProfile(found);
        setActiveTab('profile');
      }
    },
    [profile, users],
  );

  const handleOpenPostById = useCallback(
    async (postId: string) => {
      const local = posts.find((p) => p.id === postId);
      if (local) {
        setActivePostModal(local);
        return;
      }
      const snap = await getDoc(doc(db, 'posts', postId));
      if (snap.exists()) setActivePostModal(snap.data() as Post);
    },
    [posts],
  );

  const handleSeedShowcase = useCallback(async () => {
    if (!profile || seeding) return;
    setSeeding(true);
    try {
      await seedStarterShowcase(profile);
      showToast('Starter showcase added to your feed');
    } finally {
      setSeeding(false);
    }
  }, [profile, seeding, showToast]);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    if (!profile) return;
    const unread = notifications.filter((n) => !n.read);
    await markNotificationsRead(profile.uid, unread);
    showToast('All caught up');
  }, [profile, notifications, showToast]);

  const handleOpenNotification = useCallback(
    (n: AppNotification) => {
      if (n.type === 'message') {
        const match = conversations.find((c) => c.participantIds.includes(n.actorUid));
        if (match) setPendingConvId(match.id);
        setActiveTab('messages');
      } else if (n.postId) {
        void handleOpenPostById(n.postId);
      } else {
        void handleOpenProfile(n.actorUid);
      }
      if (!n.read && profile) {
        void markNotificationsRead(profile.uid, [n]);
      }
    },
    [conversations, handleOpenPostById, handleOpenProfile, profile],
  );

  const handleRefreshViewedProfile = useCallback(async () => {
    if (!profile) return;
    const fresh = await fetchUserProfileById(profile.uid);
    if (fresh) setProfile(fresh);
  }, [profile]);

  const handleClearInitialDm = useCallback(() => {
    setPendingConvId(null);
    setPendingDmRecipient(null);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFF9FB] dark:bg-[#140D11] flex flex-col items-center justify-center gap-4">
        <NinuLogo size="lg" />
        <p className="text-xs font-medium text-[#9A7D89]">Loading your journal...</p>
      </div>
    );
  }

  if (!firebaseUser || !profile || !secret) {
    return <AuthScreen />;
  }

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = notifications.filter((n) => !n.read && n.type === 'message').length;

  const feedPosts =
    feedFilter === 'following'
      ? posts.filter((p) => p.authorUid === profile.uid || followingIds.has(p.authorUid))
      : posts;
  const reels = posts.filter((p) => p.type === 'reel');
  const suggestedUsers = users.filter((u) => u.uid !== profile.uid && !followingIds.has(u.uid)).slice(0, 5);
  const profileToDisplay = viewedProfile && activeTab === 'profile' ? viewedProfile : profile;
  const profilePosts = posts.filter((p) => p.authorUid === profileToDisplay.uid);

  const handleRefreshStories = async () => {
    const q = query(collection(db, 'stories'), where('visibility', '==', 'public'), limit(40));
    const snap = await getDocs(q);
    setStories(snap.docs.map((d) => d.data() as Story));
  };

  return (
    <div className="min-h-screen bg-[#FFF9FB] dark:bg-[#140D11] text-[#24161D] dark:text-[#FDF2F6]">
      <Navigation
        activeTab={activeTab}
        profile={profile}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        isInstalled={isInstalled}
        onSelectTab={(tab) => {
          if (tab === 'profile') setViewedProfile(null);
          setActiveTab(tab);
        }}
        onOpenCreate={() => setCreateModalMode('post')}
        onOpenInstallApp={() => setInstallModalOpen(true)}
      />

      {/* Main Content Area offset for sidebar on md/lg */}
      <main className="md:pl-20 lg:pl-60 min-h-screen">
        {activeTab === 'home' && (
          <div className="w-full max-w-[1040px] mx-auto px-0 sm:px-6 py-4 sm:py-6 pb-24 md:pb-12 grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Primary Feed Column */}
            <div className="xl:col-span-8 w-full max-w-[600px] mx-auto space-y-5">
              {/* Stories Row */}
              <div className="px-3 sm:px-0">
                <StoriesTray
                  stories={stories}
                  currentUser={profile}
                  seenStoryIds={seenStoryIds}
                  onOpenStoryGroup={(group, startIndex = 0) =>
                    setActiveStory({ group, startIndex })
                  }
                  onCreateStory={() => setCreateModalMode('story')}
                />
              </div>

              {/* Feed Filter Tabs */}
              <div className="px-4 sm:px-0 flex items-center justify-between border-b border-[#F2DFE6] dark:border-[#34212C] pb-2">
                <div className="flex items-center gap-5">
                  <button
                    onClick={() => setFeedFilter('all')}
                    className={`text-sm font-semibold pb-2 -mb-[9px] border-b-2 transition-colors cursor-pointer ${
                      feedFilter === 'all'
                        ? 'border-[#E83E79] text-[#24161D] dark:text-[#FDF2F6]'
                        : 'border-transparent text-[#9A7D89] hover:text-[#24161D] dark:hover:text-white'
                    }`}
                  >
                    For you
                  </button>
                  <button
                    onClick={() => setFeedFilter('following')}
                    className={`text-sm font-semibold pb-2 -mb-[9px] border-b-2 transition-colors cursor-pointer ${
                      feedFilter === 'following'
                        ? 'border-[#E83E79] text-[#24161D] dark:text-[#FDF2F6]'
                        : 'border-transparent text-[#9A7D89] hover:text-[#24161D] dark:hover:text-white'
                    }`}
                  >
                    Following
                  </button>
                </div>

                <button
                  onClick={() => setCreateModalMode('post')}
                  className="text-xs font-semibold text-[#E83E79] hover:text-[#C92862] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New post</span>
                </button>
              </div>

              {/* Feed Posts */}
              {feedPosts.length === 0 ? (
                <div className="mx-4 sm:mx-0 bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl p-10 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center mx-auto">
                    <Camera className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
                      Welcome to NINU
                    </h2>
                    <p className="text-sm text-[#6B515C] dark:text-[#B996A4] max-w-sm mx-auto">
                      {feedFilter === 'following'
                        ? 'Follow creators in Explore or switch to For you to see community posts.'
                        : 'Your feed is fresh and ready. Publish your first photo or load a curated starter showcase.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      onClick={() => setCreateModalMode('post')}
                      className="px-5 py-2.5 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
                    >
                      Create first post
                    </button>
                    {!secret.hasSeededDemo && feedFilter === 'all' && (
                      <button
                        onClick={() => void handleSeedShowcase()}
                        disabled={seeding}
                        className="px-5 py-2.5 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] text-sm font-semibold cursor-pointer min-h-[44px] disabled:opacity-60"
                      >
                        {seeding ? 'Adding showcase...' : 'Load starter showcase'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-6">
                  {feedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={profile}
                      isLiked={likedPostIds.has(post.id)}
                      isSaved={savedPostIds.has(post.id)}
                      isFollowingAuthor={followingIds.has(post.authorUid)}
                      onToggleLike={(p) => void handleToggleLike(p)}
                      onToggleSave={(p) => void handleToggleSave(p)}
                      onOpenComments={(p) => setActivePostModal(p)}
                      onShare={(p) => setShareModalPost(p)}
                      onQuickComment={handleQuickComment}
                      onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
                      onToggleFollow={(targetUid) => void handleToggleFollow(targetUid)}
                      onDeletePost={(p) => void handleDeletePost(p)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Right Rail */}
            <aside className="hidden xl:block xl:col-span-4 sticky top-6 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => {
                    setViewedProfile(null);
                    setActiveTab('profile');
                  }}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <SafeImage
                    src={profile.photoURL}
                    alt={profile.displayName}
                    fallbackLabel={profile.displayName}
                    isAvatar
                    className="w-12 h-12 rounded-full object-cover border border-[#F2DFE6] dark:border-[#3B2632] shrink-0"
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
                <button
                  onClick={() => setActiveTab('settings')}
                  className="text-xs font-semibold text-[#E83E79] hover:text-[#C92862] cursor-pointer whitespace-nowrap"
                >
                  Settings
                </button>
              </div>

              <div className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#6B515C] dark:text-[#B996A4]">
                    Suggested for you
                  </p>
                  <button
                    onClick={() => setActiveTab('explore')}
                    className="text-xs font-semibold text-[#24161D] dark:text-[#FDF2F6] hover:text-[#E83E79] cursor-pointer"
                  >
                    See all
                  </button>
                </div>

                {suggestedUsers.length === 0 ? (
                  <p className="text-xs text-[#9A7D89] py-2">
                    Invite friends with your app link to grow your community.
                  </p>
                ) : (
                  suggestedUsers.map((u) => (
                    <div key={u.uid} className="flex items-center justify-between gap-2.5">
                      <button
                        onClick={() => void handleOpenProfile(u.uid)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <SafeImage
                          src={u.photoURL}
                          alt={u.displayName}
                          fallbackLabel={u.displayName}
                          isAvatar
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                            {u.displayName}
                          </p>
                          <p className="text-[11px] text-[#6B515C] dark:text-[#B996A4] truncate">
                            @{u.username}
                          </p>
                        </div>
                      </button>
                      <button
                        onClick={() => void handleToggleFollow(u.uid)}
                        className="text-xs font-semibold text-[#E83E79] hover:text-[#C92862] cursor-pointer shrink-0"
                      >
                        Follow
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="text-[11px] text-[#9A7D89] px-1 space-y-1.5">
                <p>Explore · Reels · Messages · Privacy · Settings</p>
                <p>© {new Date().getFullYear()} NINU</p>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'explore' && (
          <ExploreView
            posts={posts}
            users={users}
            currentUser={profile}
            followingIds={followingIds}
            onOpenPost={(p) => setActivePostModal(p)}
            onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
            onToggleFollow={(targetUid) => void handleToggleFollow(targetUid)}
          />
        )}

        {activeTab === 'reels' && (
          <ReelsView
            reels={reels}
            currentUser={profile}
            likedPostIds={likedPostIds}
            savedPostIds={savedPostIds}
            followingIds={followingIds}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleSave={(p) => void handleToggleSave(p)}
            onOpenComments={(p) => setActivePostModal(p)}
            onShare={(p) => setShareModalPost(p)}
            onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
            onToggleFollow={(targetUid) => void handleToggleFollow(targetUid)}
            onOpenCreateReel={() => setCreateModalMode('reel')}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesView
            currentUser={profile}
            conversations={conversations}
            users={users}
            initialConversationId={pendingConvId}
            initialRecipient={pendingDmRecipient}
            onClearInitial={handleClearInitialDm}
            onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
            onOpenPostById={(id) => void handleOpenPostById(id)}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onMarkAllRead={() => void handleMarkAllNotificationsRead()}
            onOpenNotification={handleOpenNotification}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profileToDisplay}
            currentUser={profile}
            posts={profilePosts}
            savedPostIds={savedPostIds}
            allPosts={posts}
            isFollowing={followingIds.has(profileToDisplay.uid)}
            followingIds={followingIds}
            onToggleFollow={(targetUid) => void handleToggleFollow(targetUid)}
            onMessageUser={(u) => {
              setPendingDmRecipient(u);
              setActiveTab('messages');
            }}
            onOpenPost={(p) => setActivePostModal(p)}
            onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
            onOpenSettings={() => setActiveTab('settings')}
            onOpenCreate={() => setCreateModalMode('post')}
            onProfileUpdated={() => void handleRefreshViewedProfile()}
            onToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            profile={profile}
            secret={secret}
            onToggleTheme={(theme) => void updateUserSecret(profile.uid, { theme })}
            onTogglePrivate={(isPrivate) =>
              void updateUserProfile(profile.uid, {
                username: profile.username,
                displayName: profile.displayName,
                bio: profile.bio,
                website: profile.website,
                photoURL: profile.photoURL,
                isPrivate,
              })
            }
            onToggleNotifications={(notificationsEnabled) =>
              void updateUserSecret(profile.uid, { notificationsEnabled })
            }
            onToggleMessages={(allowMessages) =>
              void updateUserSecret(profile.uid, { allowMessages })
            }
            onSeedShowcase={handleSeedShowcase}
            onOpenInstallApp={() => setInstallModalOpen(true)}
            onSignOut={() => void signOut(auth)}
          />
        )}
      </main>

      {/* Modals */}
      {installModalOpen && (
        <InstallAppModal
          onClose={() => setInstallModalOpen(false)}
          onToast={showToast}
        />
      )}

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 md:top-4 right-4 z-50 px-3.5 py-2 rounded-xl bg-[#24161D] dark:bg-[#FDF2F6] text-white dark:text-[#24161D] text-xs font-semibold shadow-lg flex items-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#F472A8]" />
          <span>Offline — showing cached view</span>
        </div>
      )}
      {createModalMode && (
        <CreateModal
          currentUser={profile}
          initialMode={createModalMode}
          onClose={() => setCreateModalMode(null)}
          onCreated={(m) => {
            if (m === 'reel') setActiveTab('reels');
            else if (m === 'post') setActiveTab('home');
          }}
          onToast={showToast}
        />
      )}

      {activeStory && (
        <StoryViewerModal
          group={activeStory.group}
          startIndex={activeStory.startIndex}
          currentUser={profile}
          onMarkSeen={handleMarkStorySeen}
          onClose={() => setActiveStory(null)}
          onDeleted={() => void handleRefreshStories()}
          onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
          onToast={showToast}
        />
      )}

      {liveActivePost && (
        <PostDetailModal
          post={liveActivePost}
          currentUser={profile}
          isLiked={likedPostIds.has(liveActivePost.id)}
          isSaved={savedPostIds.has(liveActivePost.id)}
          onToggleLike={(p) => void handleToggleLike(p)}
          onToggleSave={(p) => void handleToggleSave(p)}
          onShare={(p) => setShareModalPost(p)}
          onOpenProfile={(targetUid) => void handleOpenProfile(targetUid)}
          onDeletePost={(p) => void handleDeletePost(p)}
          onClose={() => setActivePostModal(null)}
        />
      )}

      {shareModalPost && (
        <ShareModal
          post={shareModalPost}
          currentUser={profile}
          users={users}
          onClose={() => setShareModalPost(null)}
          onToast={showToast}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#24161D] dark:bg-[#FDF2F6] text-white dark:text-[#24161D] text-xs font-semibold shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NinuApp />
    </ErrorBoundary>
  );
}
