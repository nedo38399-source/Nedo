import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BarChart3,
  Camera,
  Check,
  Edit3,
  Flag,
  MapPin,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchUserPosts,
  fetchUsersByIds,
  getFollowerIds,
  getFollowingIds,
  getUserPublic,
  updateUserPublicProfile,
} from '../services/vybeData';
import type { Post, UserPublic } from '../types/vybe';
import { compressImageFile } from '../utils/imageCompressor';
import { ImageLightboxModal, MediaImage, UserAvatar } from './MediaImage';
import { PostCard } from './PostCard';

interface UserProfileViewProps {
  targetUid: string;
  allPosts: Post[];
  followingIds: string[];
  savedPostIds: string[];
  blockedUserIds: string[];
  isAdmin?: boolean;
  onToggleFollow: (uid: string) => void;
  onToggleSave: (postId: string) => void;
  onEditProfile: () => void;
  onOpenFollowersFollowing: (uid: string, initialTab: 'followers' | 'following') => void;
  onMessageUser: (user: UserPublic) => void;
  onBlockUser: (uid: string) => void;
  onReportUser: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  onEditPost: (post: Post) => void;
  onReportPost: (postId: string) => void;
  onSelectHashtag: (tag: string) => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  targetUid,
  allPosts,
  followingIds,
  savedPostIds,
  blockedUserIds,
  isAdmin = false,
  onToggleFollow,
  onToggleSave,
  onEditProfile,
  onOpenFollowersFollowing,
  onMessageUser,
  onBlockUser,
  onReportUser,
  onOpenProfile,
  onEditPost,
  onReportPost,
  onSelectHashtag,
}) => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [tab, setTab] = useState<'posts' | 'media' | 'saved'>('posts');
  const [copied, setCopied] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  const isOwn = profile?.uid === targetUid;

  useEffect(() => {
    let active = true;
    if (isOwn && profile) {
      setUser(profile);
    } else {
      getUserPublic(targetUid)
        .then((u) => {
          if (active) setUser(u);
        })
        .catch(() => {});
    }
    fetchUserPosts(targetUid)
      .then((list) => {
        if (active) setUserPosts(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [targetUid, isOwn, profile]);

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-10 text-center">
        <p className="text-sm text-slate-500">{t('loading')}</p>
      </div>
    );
  }

  const isFollowing = followingIds.includes(user.uid);
  const isBlocked = blockedUserIds.includes(user.uid);

  const handleProfileFollowClick = () => {
    if (!isOwn) {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              followersCount: Math.max(0, (prev.followersCount || 0) + (isFollowing ? -1 : 1)),
            }
          : prev
      );
    }
    onToggleFollow(user.uid);
  };

  const shownPosts =
    tab === 'saved'
      ? allPosts.filter((p) => savedPostIds.includes(p.id))
      : tab === 'media'
      ? userPosts.filter((p) => p.mediaUrls && p.mediaUrls.length > 0)
      : userPosts;

  const creatorStats = useMemo(() => {
    const likes = userPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0);
    const comments = userPosts.reduce((sum, p) => sum + (p.commentsCount || 0), 0);
    const shares = userPosts.reduce((sum, p) => sum + (p.sharesCount || 0), 0);
    const totalInteractions = likes + comments + shares;
    const avgPerPost =
      userPosts.length > 0 ? (totalInteractions / userPosts.length).toFixed(1) : '0.0';
    const topPost =
      userPosts.length > 0
        ? [...userPosts].sort(
            (a, b) =>
              (b.likesCount || 0) +
              (b.commentsCount || 0) * 2 +
              (b.sharesCount || 0) * 2 -
              ((a.likesCount || 0) + (a.commentsCount || 0) * 2 + (a.sharesCount || 0) * 2)
          )[0]
        : null;
    return { likes, comments, shares, totalInteractions, avgPerPost, topPost };
  }, [userPosts]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] overflow-hidden">
        {/* Cover Photo (Ambient blur backdrop + full aspect object-contain foreground) */}
        <div className="relative w-full h-44 sm:h-60 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 overflow-hidden">
          {user.coverURL && (
            <button
              type="button"
              onClick={() =>
                setLightboxImage({
                  src: user.coverURL!,
                  alt: `${user.displayName} cover`,
                })
              }
              aria-label={t('viewFullImage')}
              className="relative w-full h-full flex items-center justify-center cursor-zoom-in"
            >
              <img
                src={user.coverURL}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-60"
              />
              <MediaImage
                src={user.coverURL}
                alt={`${user.displayName} cover`}
                className="relative z-[1] w-full h-full object-contain"
              />
            </button>
          )}
        </div>

        <div className="px-5 pb-6">
          <div className="-mt-12 relative z-10 flex flex-wrap items-end justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                if (user.photoURL) {
                  setLightboxImage({
                    src: user.photoURL,
                    alt: user.displayName,
                  });
                }
              }}
              aria-label={user.photoURL ? t('viewFullImage') : user.displayName}
              className={`rounded-full p-1 bg-white dark:bg-[#0D1426] ${
                user.photoURL ? 'cursor-zoom-in' : 'cursor-default'
              }`}
            >
              <UserAvatar src={user.photoURL} name={user.displayName} sizeClass="w-24 h-24" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pt-3">
              {isOwn ? (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t('editProfile')}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleProfileFollowClick}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
                      isFollowing
                        ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        : 'bg-violet-600 text-white hover:bg-violet-700'
                    }`}
                  >
                    {isFollowing ? t('unfollow') : t('follow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onMessageUser(user)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white min-h-[40px]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{t('navMessages')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBlockUser(user.uid)}
                    title={isBlocked ? t('unblockUser') : t('blockUser')}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 min-h-[40px]"
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReportUser(user.uid)}
                    title={t('report')}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 min-h-[40px]"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/?u=${user.username}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 min-h-[40px]"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copied ? t('profileLinkCopied') : t('shareProfile')}</span>
              </button>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {user.displayName}
              </h1>
              {user.isVerified && (
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">@{user.username}</p>
            {user.bio && (
              <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200 max-w-2xl">
                {user.bio}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {user.country && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {user.country}
                </span>
              )}
              {user.interests && user.interests.length > 0 && (
                <span>{user.interests.join(' · ')}</span>
              )}
            </div>

            {/* Stats */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-6">
              <div>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {user.postsCount || userPosts.length}
                </span>{' '}
                <span className="text-xs text-slate-500">{t('posts')}</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenFollowersFollowing(user.uid, 'followers')}
                className="hover:text-violet-600"
              >
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {user.followersCount || 0}
                </span>{' '}
                <span className="text-xs text-slate-500">{t('followers')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFollowersFollowing(user.uid, 'following')}
                className="hover:text-violet-600"
              >
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {user.followingCount || 0}
                </span>{' '}
                <span className="text-xs text-slate-500">{t('following')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Creator Engagement Statistics (own profile) */}
      {isOwn && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-600 dark:text-cyan-400" />
              <span>{t('creatorStatsTitle')}</span>
            </h2>
            <span className="text-xs font-mono text-violet-600 dark:text-cyan-400 tabular-nums">
              {creatorStats.avgPerPost} avg/post
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: t('likes'), val: creatorStats.likes },
              { label: t('comments'), val: creatorStats.comments },
              { label: t('shares'), val: creatorStats.shares },
              { label: t('posts'), val: userPosts.length },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-2.5"
              >
                <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {item.val}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{item.label}</p>
              </div>
            ))}
          </div>
          {creatorStats.topPost && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Top post: “{creatorStats.topPost.content.slice(0, 80)}” (
              {creatorStats.topPost.likesCount} {t('likes')})
            </p>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
        {(
          [
            ['posts', t('posts')],
            ['media', t('media')],
            ...(isOwn ? [['saved', t('saved')]] : []),
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as 'posts' | 'media' | 'saved')}
            className={`py-2 rounded-lg text-xs font-semibold ${
              tab === k
                ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-cyan-400'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {shownPosts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-10 text-center">
            <p className="text-sm text-slate-500">{t('noPostsYet')}</p>
          </div>
        ) : (
          shownPosts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              isFollowingAuthor={followingIds.includes(p.authorId)}
              isSaved={savedPostIds.includes(p.id)}
              isAdmin={isAdmin}
              onToggleFollowAuthor={onToggleFollow}
              onToggleSave={onToggleSave}
              onOpenProfile={onOpenProfile}
              onSelectHashtag={onSelectHashtag}
              onEditPost={onEditPost}
              onReportPost={onReportPost}
            />
          ))
        )}
      </div>

      <ImageLightboxModal
        src={lightboxImage?.src || null}
        alt={lightboxImage?.alt || ''}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};

export const EditProfileView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [interests, setInterests] = useState((profile?.interests || []).join(', '));
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [coverURL, setCoverURL] = useState(profile?.coverURL || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError('');
    try {
      const parsedInterests = interests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      await updateUserPublicProfile(profile.uid, {
        displayName: displayName.trim().slice(0, 60),
        username: username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 30),
        bio: bio.trim().slice(0, 300),
        country: country.trim().slice(0, 64),
        interests: parsedInterests,
        photoURL: photoURL || undefined,
        coverURL: coverURL || undefined,
      });
      onBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
      >
        <BackIcon className="w-4 h-4" />
        <span>{t('back')}</span>
      </button>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-6 space-y-4"
      >
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {t('editProfile')}
        </h1>

        {coverURL && (
          <div className="relative h-36 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
            <img
              src={coverURL}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-50"
            />
            <MediaImage
              src={coverURL}
              alt={t('changeCover')}
              className="relative z-[1] w-full h-full object-contain"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar src={photoURL} name={displayName || 'V'} sizeClass="w-16 h-16" />
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
            <Camera className="w-4 h-4" />
            <span>{t('changeAvatar')}</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPhotoURL(await compressImageFile(f, 512, 90000));
              }}
              className="hidden"
            />
          </label>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
            <Camera className="w-4 h-4" />
            <span>{t('changeCover')}</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCoverURL(await compressImageFile(f, 1200, 120000));
              }}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('displayName')}
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('username')}
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('bio')}
          </label>
          <textarea
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('country')}
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('interests')}
            </label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-sm font-semibold min-h-[44px]"
        >
          {busy ? t('loading') : t('save')}
        </button>
      </form>
    </div>
  );
};

export const FollowersFollowingView: React.FC<{
  targetUid: string;
  initialTab: 'followers' | 'following';
  users: UserPublic[];
  myFollowingIds: string[];
  onToggleFollow: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  onBack: () => void;
}> = ({
  targetUid,
  initialTab,
  users,
  myFollowingIds,
  onToggleFollow,
  onOpenProfile,
  onBack,
}) => {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);
  const [followerUids, setFollowerUids] = useState<string[]>([]);
  const [followingUids, setFollowingUids] = useState<string[]>([]);
  const [resolvedUsers, setResolvedUsers] = useState<Record<string, UserPublic>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadFollowLists = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [followers, following] = await Promise.all([
        getFollowerIds(targetUid),
        getFollowingIds(targetUid),
      ]);
      setFollowerUids(followers);
      setFollowingUids(following);

      const knownByUid = new Map<string, UserPublic>();
      users.forEach((u) => knownByUid.set(u.uid, u));
      if (profile) knownByUid.set(profile.uid, profile);

      const neededUids = Array.from(new Set([...followers, ...following, targetUid]));
      const missingUids = neededUids.filter((uid) => !knownByUid.has(uid));

      if (missingUids.length > 0) {
        const fetched = await fetchUsersByIds(missingUids);
        fetched.forEach((u) => knownByUid.set(u.uid, u));
      }

      const nextMap: Record<string, UserPublic> = {};
      knownByUid.forEach((u, uid) => {
        nextMap[uid] = u;
      });
      setResolvedUsers(nextMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('followersLoadError'));
    } finally {
      setLoading(false);
    }
  }, [targetUid, users, profile, t]);

  useEffect(() => {
    loadFollowLists();
  }, [loadFollowLists]);

  // Reflect immediate follow/unfollow actions on own following list or viewed profile's followers list
  const effectiveFollowerUids = useMemo(() => {
    if (!profile || targetUid === profile.uid) return followerUids;
    const amFollowing = myFollowingIds.includes(targetUid);
    const existsInList = followerUids.includes(profile.uid);
    if (amFollowing && !existsInList) return [profile.uid, ...followerUids];
    if (!amFollowing && existsInList) return followerUids.filter((id) => id !== profile.uid);
    return followerUids;
  }, [followerUids, myFollowingIds, profile, targetUid]);

  const effectiveFollowingUids = useMemo(() => {
    if (profile && targetUid === profile.uid) {
      return myFollowingIds;
    }
    return followingUids;
  }, [followingUids, myFollowingIds, profile, targetUid]);

  const activeIds = tab === 'followers' ? effectiveFollowerUids : effectiveFollowingUids;

  const list = useMemo(() => {
    const items: UserPublic[] = [];
    for (const uid of activeIds) {
      const userObj =
        resolvedUsers[uid] ||
        users.find((u) => u.uid === uid) ||
        (profile && profile.uid === uid ? profile : undefined);
      if (userObj) items.push(userObj);
    }
    return items;
  }, [activeIds, resolvedUsers, users, profile]);

  const targetUser =
    resolvedUsers[targetUid] ||
    users.find((u) => u.uid === targetUid) ||
    (profile && profile.uid === targetUid ? profile : null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <BackIcon className="w-4 h-4" />
          <span>{t('back')}</span>
        </button>
        {targetUser && (
          <span className="text-xs font-medium text-slate-500 truncate">
            {targetUser.displayName} (@{targetUser.username})
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('followers')}
          className={`py-2 rounded-lg text-xs font-semibold ${
            tab === 'followers'
              ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-cyan-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('followers')} ({effectiveFollowerUids.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('following')}
          className={`py-2 rounded-lg text-xs font-semibold ${
            tab === 'following'
              ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-cyan-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('following')} ({effectiveFollowingUids.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-500">{t('loading')}</p>
        ) : error ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-xs text-rose-600">{error}</p>
            <button
              type="button"
              onClick={loadFollowLists}
              className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
            >
              {t('retry')}
            </button>
          </div>
        ) : list.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">
            {tab === 'followers' ? t('noFollowersYet') : t('noFollowingYet')}
          </p>
        ) : (
          list.map((u) => {
            const isF = myFollowingIds.includes(u.uid);
            return (
              <div key={u.uid} className="p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenProfile(u.uid)}
                  className="flex items-center gap-3 text-start min-w-0 flex-1 group"
                >
                  <UserAvatar src={u.photoURL} name={u.displayName} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-cyan-400 truncate">
                        {u.displayName}
                      </p>
                      {u.isVerified && (
                        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">@{u.username}</p>
                  </div>
                </button>
                {u.uid !== profile?.uid && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(u.uid)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium shrink-0 ${
                      isF
                        ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        : 'bg-violet-600 text-white hover:bg-violet-700'
                    }`}
                  >
                    {isF ? t('unfollow') : t('follow')}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
