import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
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
  getFollowerIds,
  getFollowingIds,
  getUserPublic,
  updateUserPublicProfile,
} from '../services/vybeData';
import type { Post, UserPublic } from '../types/vybe';
import { compressImageFile } from '../utils/imageCompressor';
import { MediaImage, UserAvatar } from './MediaImage';
import { PostCard } from './PostCard';

interface UserProfileViewProps {
  targetUid: string;
  allPosts: Post[];
  followingIds: string[];
  savedPostIds: string[];
  blockedUserIds: string[];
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

  const isOwn = profile?.uid === targetUid;

  useEffect(() => {
    let active = true;
    if (isOwn && profile) {
      setUser(profile);
    } else {
      getUserPublic(targetUid).then((u) => {
        if (active) setUser(u);
      });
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

  const shownPosts =
    tab === 'saved'
      ? allPosts.filter((p) => savedPostIds.includes(p.id))
      : tab === 'media'
      ? userPosts.filter((p) => p.mediaUrls && p.mediaUrls.length > 0)
      : userPosts;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] overflow-hidden">
        {/* Cover */}
        <div className="h-36 sm:h-48 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 relative">
          {user.coverURL && (
            <MediaImage src={user.coverURL} alt={`${user.displayName} cover`} />
          )}
        </div>

        <div className="px-5 pb-6">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            <div className="rounded-full p-1 bg-white dark:bg-[#0D1426]">
              <UserAvatar src={user.photoURL} name={user.displayName} sizeClass="w-24 h-24" />
            </div>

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
                    onClick={() => onToggleFollow(user.uid)}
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

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  useEffect(() => {
    getFollowerIds(targetUid).then(setFollowerUids).catch(() => {});
    getFollowingIds(targetUid).then(setFollowingUids).catch(() => {});
  }, [targetUid]);

  const activeIds = tab === 'followers' ? followerUids : followingUids;
  const list = users.filter((u) => activeIds.includes(u.uid));

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
      >
        <BackIcon className="w-4 h-4" />
        <span>{t('back')}</span>
      </button>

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
          {t('followers')} ({followerUids.length})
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
          {t('following')} ({followingUids.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] divide-y divide-slate-100 dark:divide-slate-800">
        {list.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">-</p>
        ) : (
          list.map((u) => {
            const isF = myFollowingIds.includes(u.uid);
            return (
              <div key={u.uid} className="p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenProfile(u.uid)}
                  className="flex items-center gap-3 text-start min-w-0"
                >
                  <UserAvatar src={u.photoURL} name={u.displayName} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {u.displayName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">@{u.username}</p>
                  </div>
                </button>
                {u.uid !== profile?.uid && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(u.uid)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium ${
                      isF
                        ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        : 'bg-violet-600 text-white'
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
