import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  clampStr,
  db,
  handleFirestoreError,
  makeConversationId,
  makeSafeId,
  OperationType,
  sanitizeUsername,
  storage,
} from './firebase';
import {
  GENERATED_MEDIA,
  NINU_LIMITS,
  type AppNotification,
  type AspectRatioType,
  type FollowEdge,
  type MediaType,
  type NotificationType,
  type Post,
  type PostCategory,
  type PostType,
  type StoryBackdrop,
  type UserProfile,
  type UserSecret,
} from '../types/ninu';

function deriveUsername(user: User): string {
  const base = user.email
    ? user.email.split('@')[0]
    : user.displayName || 'ninu_creator';
  return sanitizeUsername(base.replace(/\s+/g, '_'));
}

export async function ensureUserDocuments(user: User): Promise<{
  profile: UserProfile;
  secret: UserSecret;
}> {
  const profileRef = doc(db, 'users', user.uid);
  const secretRef = doc(db, 'userSecrets', user.uid);

  let existingProfile: UserProfile | null = null;
  let existingSecret: UserSecret | null = null;

  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      existingProfile = snap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (!existingProfile) {
    const username = deriveUsername(user);
    const displayName = clampStr(
      user.displayName || username,
      NINU_LIMITS.DISPLAY_NAME_MAX,
    );
    const photoURL = clampStr(user.photoURL || GENERATED_MEDIA.avatarBloom, NINU_LIMITS.URL_MAX);

    const newProfile = {
      uid: user.uid,
      username,
      usernameLower: username.toLowerCase(),
      displayName: displayName || 'NINU Creator',
      bio: 'Sharing moments in blush & light on NINU.',
      website: '',
      photoURL,
      isPrivate: false,
      isPublicDirectory: true,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(profileRef, newProfile);
      const fresh = await getDoc(profileRef);
      existingProfile = fresh.data() as UserProfile;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    }
  }

  try {
    const snap = await getDoc(secretRef);
    if (snap.exists()) {
      existingSecret = snap.data() as UserSecret;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userSecrets/${user.uid}`);
  }

  if (!existingSecret) {
    const newSecret = {
      uid: user.uid,
      email: clampStr(user.email || '', NINU_LIMITS.EMAIL_MAX),
      theme: 'light' as const,
      notificationsEnabled: true,
      allowMessages: true,
      hasSeededDemo: false,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(secretRef, newSecret);
      const fresh = await getDoc(secretRef);
      existingSecret = fresh.data() as UserSecret;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `userSecrets/${user.uid}`);
    }
  }

  return {
    profile: existingProfile!,
    secret: existingSecret!,
  };
}

export async function updateUserProfile(
  uid: string,
  updates: {
    username: string;
    displayName: string;
    bio: string;
    website: string;
    photoURL: string;
    isPrivate: boolean;
  },
): Promise<void> {
  const path = `users/${uid}`;
  const cleanUsername = sanitizeUsername(updates.username);
  try {
    await updateDoc(doc(db, 'users', uid), {
      username: cleanUsername,
      usernameLower: cleanUsername.toLowerCase(),
      displayName: clampStr(updates.displayName || cleanUsername, NINU_LIMITS.DISPLAY_NAME_MAX),
      bio: clampStr(updates.bio, NINU_LIMITS.BIO_MAX),
      website: clampStr(updates.website, NINU_LIMITS.WEBSITE_MAX),
      photoURL: clampStr(updates.photoURL, NINU_LIMITS.URL_MAX),
      isPrivate: Boolean(updates.isPrivate),
      isPublicDirectory: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserSecret(
  uid: string,
  updates: Partial<Pick<UserSecret, 'theme' | 'notificationsEnabled' | 'allowMessages' | 'hasSeededDemo'>>,
): Promise<void> {
  const path = `userSecrets/${uid}`;
  try {
    await updateDoc(doc(db, 'userSecrets', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function uploadMediaFile(
  uid: string,
  file: File,
  folder: 'posts' | 'stories' | 'avatars',
  onProgress?: (percent: number) => void,
): Promise<string> {
  const safeExt = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const objectPath = `${folder}/${uid}/${makeSafeId(folder)}.${safeExt}`;
  const storageRef = ref(storage, objectPath);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    const timeout = window.setTimeout(() => {
      task.cancel();
      reject(new Error('Upload timed out. You can paste a direct HTTPS image or video URL instead.'));
    }, 30000);

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => {
        window.clearTimeout(timeout);
        reject(err);
      },
      async () => {
        window.clearTimeout(timeout);
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

export async function createPost(
  author: UserProfile,
  payload: {
    type: PostType;
    mediaType: MediaType;
    mediaUrl: string;
    thumbnailUrl?: string;
    aspectRatio: AspectRatioType;
    caption: string;
    location: string;
    category: PostCategory;
    audioTitle: string;
    visibility?: 'public' | 'private';
  },
): Promise<string> {
  const id = makeSafeId(payload.type === 'reel' ? 'reel' : 'post');
  const postRef = doc(db, 'posts', id);
  const userRef = doc(db, 'users', author.uid);

  const batch = writeBatch(db);
  batch.set(postRef, {
    id,
    authorUid: author.uid,
    authorUsername: clampStr(author.username, NINU_LIMITS.USERNAME_MAX),
    authorDisplayName: clampStr(author.displayName, NINU_LIMITS.DISPLAY_NAME_MAX),
    authorPhotoURL: clampStr(author.photoURL, NINU_LIMITS.URL_MAX),
    type: payload.type,
    mediaType: payload.mediaType,
    mediaUrl: clampStr(payload.mediaUrl, NINU_LIMITS.MEDIA_URL_MAX),
    thumbnailUrl: clampStr(
      payload.thumbnailUrl || (payload.mediaType === 'image' ? payload.mediaUrl : ''),
      NINU_LIMITS.MEDIA_URL_MAX,
    ),
    aspectRatio: payload.aspectRatio,
    caption: clampStr(payload.caption, NINU_LIMITS.CAPTION_MAX),
    location: clampStr(payload.location, NINU_LIMITS.LOCATION_MAX),
    category: payload.category,
    audioTitle: clampStr(payload.audioTitle, NINU_LIMITS.AUDIO_MAX),
    visibility: payload.visibility || 'public',
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(userRef, {
    postsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${id}`);
  }
}

export async function deletePost(authorUid: string, postId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId));
  batch.update(doc(db, 'users', authorUid), {
    postsCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function createStory(
  author: UserProfile,
  payload: {
    mediaType: 'image' | 'video' | 'text';
    mediaUrl: string;
    caption: string;
    backdrop: StoryBackdrop;
  },
): Promise<string> {
  const id = makeSafeId('story');
  const storyRef = doc(db, 'stories', id);
  const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;

  try {
    await setDoc(storyRef, {
      id,
      authorUid: author.uid,
      authorUsername: clampStr(author.username, NINU_LIMITS.USERNAME_MAX),
      authorPhotoURL: clampStr(author.photoURL, NINU_LIMITS.URL_MAX),
      mediaType: payload.mediaType,
      mediaUrl: clampStr(payload.mediaUrl, NINU_LIMITS.MEDIA_URL_MAX),
      caption: clampStr(payload.caption, NINU_LIMITS.STORY_CAPTION_MAX),
      backdrop: payload.backdrop,
      visibility: 'public',
      expiresAtMs,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `stories/${id}`);
  }
}

export async function deleteStory(storyId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function createNotification(
  recipientUid: string,
  actor: UserProfile,
  type: NotificationType,
  message: string,
  postId = '',
  postThumbnailUrl = '',
): Promise<void> {
  if (!recipientUid || recipientUid === actor.uid) return;
  const id = makeSafeId('notif');
  const path = `users/${recipientUid}/notifications/${id}`;
  try {
    await setDoc(doc(db, 'users', recipientUid, 'notifications', id), {
      id,
      recipientUid,
      actorUid: actor.uid,
      actorUsername: clampStr(actor.username, NINU_LIMITS.USERNAME_MAX),
      actorPhotoURL: clampStr(actor.photoURL, NINU_LIMITS.URL_MAX),
      type,
      postId: clampStr(postId, NINU_LIMITS.ID_MAX),
      postThumbnailUrl: clampStr(postThumbnailUrl, NINU_LIMITS.MEDIA_URL_MAX),
      message: clampStr(message, NINU_LIMITS.NOTIF_MESSAGE_MAX),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Non-fatal logging if notification fails
    console.warn('Notification skipped:', err);
  }
}

export async function markNotificationsRead(
  uid: string,
  unread: AppNotification[],
): Promise<void> {
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.slice(0, 50).forEach((n) => {
    batch.update(doc(db, 'users', uid, 'notifications', n.id), { read: true });
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

export async function toggleLike(
  post: Post,
  actor: UserProfile,
  isCurrentlyLiked: boolean,
): Promise<boolean> {
  const likeRef = doc(db, 'posts', post.id, 'likes', actor.uid);
  const postRef = doc(db, 'posts', post.id);
  const batch = writeBatch(db);

  if (isCurrentlyLiked) {
    batch.delete(likeRef);
    batch.update(postRef, {
      likesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      postId: post.id,
      userId: actor.uid,
      username: clampStr(actor.username, NINU_LIMITS.USERNAME_MAX),
      createdAt: serverTimestamp(),
    });
    batch.update(postRef, {
      likesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    if (!isCurrentlyLiked && post.authorUid !== actor.uid) {
      void createNotification(
        post.authorUid,
        actor,
        'like',
        `liked your ${post.type === 'reel' ? 'reel' : 'post'}.`,
        post.id,
        post.thumbnailUrl || (post.mediaType === 'image' ? post.mediaUrl : ''),
      );
    }
    return !isCurrentlyLiked;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}/likes/${actor.uid}`);
  }
}

export async function addComment(
  post: Post,
  actor: UserProfile,
  text: string,
): Promise<string> {
  const cleanText = clampStr(text, NINU_LIMITS.COMMENT_MAX);
  if (!cleanText) throw new Error('Comment cannot be empty.');
  const commentId = makeSafeId('cmt');
  const batch = writeBatch(db);

  batch.set(doc(db, 'posts', post.id, 'comments', commentId), {
    id: commentId,
    postId: post.id,
    authorUid: actor.uid,
    authorUsername: clampStr(actor.username, NINU_LIMITS.USERNAME_MAX),
    authorPhotoURL: clampStr(actor.photoURL, NINU_LIMITS.URL_MAX),
    text: cleanText,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'posts', post.id), {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    if (post.authorUid !== actor.uid) {
      void createNotification(
        post.authorUid,
        actor,
        'comment',
        `commented: "${cleanText.slice(0, 80)}"`,
        post.id,
        post.thumbnailUrl || (post.mediaType === 'image' ? post.mediaUrl : ''),
      );
    }
    return commentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}/comments/${commentId}`);
  }
}

export async function deleteComment(postId: string, commentId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId, 'comments', commentId));
  batch.update(doc(db, 'posts', postId), {
    commentsCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
  }
}

export async function incrementPostShare(postId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function toggleSavedPost(
  uid: string,
  postId: string,
  currentlySaved: boolean,
): Promise<boolean> {
  const savedRef = doc(db, 'users', uid, 'savedPosts', postId);
  try {
    if (currentlySaved) {
      await deleteDoc(savedRef);
      return false;
    }
    await setDoc(savedRef, {
      userId: uid,
      postId,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/savedPosts/${postId}`);
  }
}

export async function toggleFollow(
  actor: UserProfile,
  target: UserProfile,
  currentlyFollowing: boolean,
): Promise<boolean> {
  if (actor.uid === target.uid) return false;
  const followerEdgeRef = doc(db, 'users', target.uid, 'followers', actor.uid);
  const followingEdgeRef = doc(db, 'users', actor.uid, 'following', target.uid);
  const targetUserRef = doc(db, 'users', target.uid);
  const actorUserRef = doc(db, 'users', actor.uid);

  const batch = writeBatch(db);

  if (currentlyFollowing) {
    batch.delete(followerEdgeRef);
    batch.delete(followingEdgeRef);
    batch.update(targetUserRef, {
      followersCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    batch.update(actorUserRef, {
      followingCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    const edgeData = {
      followerUid: actor.uid,
      targetUid: target.uid,
      followerUsername: clampStr(actor.username, NINU_LIMITS.USERNAME_MAX),
      followerDisplayName: clampStr(actor.displayName, NINU_LIMITS.DISPLAY_NAME_MAX),
      followerPhotoURL: clampStr(actor.photoURL, NINU_LIMITS.URL_MAX),
      targetUsername: clampStr(target.username, NINU_LIMITS.USERNAME_MAX),
      targetDisplayName: clampStr(target.displayName, NINU_LIMITS.DISPLAY_NAME_MAX),
      targetPhotoURL: clampStr(target.photoURL, NINU_LIMITS.URL_MAX),
      createdAt: serverTimestamp(),
    };
    batch.set(followerEdgeRef, edgeData);
    batch.set(followingEdgeRef, edgeData);
    batch.update(targetUserRef, {
      followersCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.update(actorUserRef, {
      followingCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    if (!currentlyFollowing) {
      void createNotification(target.uid, actor, 'follow', 'started following you.');
    }
    return !currentlyFollowing;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${target.uid}/followers/${actor.uid}`);
  }
}

export async function fetchFollowList(
  uid: string,
  kind: 'followers' | 'following',
): Promise<FollowEdge[]> {
  const path = `users/${uid}/${kind}`;
  try {
    const field = kind === 'followers' ? 'targetUid' : 'followerUid';
    const q = query(collection(db, 'users', uid, kind), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FollowEdge);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function sendDirectMessage(
  sender: UserProfile,
  recipient: { uid: string; username: string; displayName: string; photoURL: string },
  text: string,
  sharedPost?: Post,
): Promise<string> {
  const cleanText = clampStr(text, NINU_LIMITS.MESSAGE_MAX);
  if (!cleanText) throw new Error('Message cannot be empty.');
  const conversationId = makeConversationId(sender.uid, recipient.uid);
  const convRef = doc(db, 'conversations', conversationId);
  const participantIds = [sender.uid, recipient.uid].sort();
  const participantProfiles = {
    [sender.uid]: {
      uid: sender.uid,
      username: clampStr(sender.username, NINU_LIMITS.USERNAME_MAX),
      displayName: clampStr(sender.displayName, NINU_LIMITS.DISPLAY_NAME_MAX),
      photoURL: clampStr(sender.photoURL, NINU_LIMITS.URL_MAX),
    },
    [recipient.uid]: {
      uid: recipient.uid,
      username: clampStr(recipient.username, NINU_LIMITS.USERNAME_MAX),
      displayName: clampStr(recipient.displayName, NINU_LIMITS.DISPLAY_NAME_MAX),
      photoURL: clampStr(recipient.photoURL, NINU_LIMITS.URL_MAX),
    },
  };

  try {
    const convSnap = await getDoc(convRef);
    const preview = clampStr(cleanText, NINU_LIMITS.LAST_MESSAGE_MAX);

    if (!convSnap.exists()) {
      await setDoc(convRef, {
        id: conversationId,
        participantIds,
        participantProfiles,
        lastMessageText: preview,
        lastSenderId: sender.uid,
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        participantProfiles,
        lastMessageText: preview,
        lastSenderId: sender.uid,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const msgId = makeSafeId('msg');
    await setDoc(doc(db, 'conversations', conversationId, 'messages', msgId), {
      id: msgId,
      conversationId,
      senderId: sender.uid,
      text: cleanText,
      sharedPostId: sharedPost ? clampStr(sharedPost.id, NINU_LIMITS.ID_MAX) : '',
      sharedPostMediaUrl: sharedPost
        ? clampStr(
            sharedPost.thumbnailUrl || (sharedPost.mediaType === 'image' ? sharedPost.mediaUrl : ''),
            NINU_LIMITS.MEDIA_URL_MAX,
          )
        : '',
      sharedPostCaption: sharedPost
        ? clampStr(sharedPost.caption, NINU_LIMITS.STORY_CAPTION_MAX)
        : '',
      createdAt: serverTimestamp(),
    });

    if (sharedPost) {
      void incrementPostShare(sharedPost.id);
    }

    void createNotification(
      recipient.uid,
      sender,
      'message',
      sharedPost ? 'sent you a post in Messages.' : `sent a message: "${preview.slice(0, 60)}"`,
      sharedPost?.id || '',
      sharedPost?.thumbnailUrl || '',
    );

    return conversationId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `conversations/${conversationId}`);
  }
}

export async function seedStarterShowcase(author: UserProfile): Promise<void> {
  // Explicitly triggered once by user; publishes 4 curated posts/reels + 1 story using generated assets
  const items: Array<{
    type: PostType;
    mediaType: MediaType;
    mediaUrl: string;
    aspectRatio: AspectRatioType;
    caption: string;
    location: string;
    category: PostCategory;
    audioTitle: string;
  }> = [
    {
      type: 'photo',
      mediaType: 'image',
      mediaUrl: GENERATED_MEDIA.cafe,
      aspectRatio: 'square',
      caption: 'Slow Sunday morning ritual — blush ceramics, warm rosetta latte, and fresh peonies in soft window light. #cafe #minimal #pinkaesthetic',
      location: 'Petal & Pour Cafe',
      category: 'Cafe',
      audioTitle: '',
    },
    {
      type: 'photo',
      mediaType: 'image',
      mediaUrl: GENERATED_MEDIA.streetwear,
      aspectRatio: 'portrait',
      caption: 'Golden hour walks through limestone alleys. Linen blazer paired with a dusty rose silk scarf. #style #ootd #editorial',
      location: 'Old Quarter Terrace',
      category: 'Style',
      audioTitle: '',
    },
    {
      type: 'photo',
      mediaType: 'image',
      mediaUrl: GENERATED_MEDIA.studio,
      aspectRatio: 'landscape',
      caption: 'Resetting the desk corner with handmade stoneware vases and morning sunlight shadows. #design #interiors #studio',
      location: 'Ateliers Studio',
      category: 'Design',
      audioTitle: '',
    },
    {
      type: 'reel',
      mediaType: 'image',
      mediaUrl: GENERATED_MEDIA.sunset,
      aspectRatio: 'vertical',
      caption: 'Cotton-candy twilight rolling softly over calm coastal water. Breathing in the end of the day. #travel #sunset #reels',
      location: 'Amalfi Bluff',
      category: 'Travel',
      audioTitle: 'Rose Dusk · Ambient Loop',
    },
  ];

  for (const item of items) {
    await createPost(author, {
      ...item,
      thumbnailUrl: item.mediaUrl,
      visibility: 'public',
    });
  }

  await createStory(author, {
    mediaType: 'image',
    mediaUrl: GENERATED_MEDIA.sunset,
    caption: 'Welcome to my NINU journal',
    backdrop: 'rose',
  });

  await updateUserSecret(author.uid, { hasSeededDemo: true });
}

export async function fetchUserProfileById(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}
