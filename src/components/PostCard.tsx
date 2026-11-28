import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Edit3,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  addPostComment,
  checkPostLiked,
  deletePost,
  fetchPostComments,
  incrementPostShare,
  togglePostLike,
} from '../services/vybeData';
import type { Post, PostComment } from '../types/vybe';
import { formatRelativeTime, sanitizeExternalUrl } from '../utils/imageCompressor';
import { MediaImage, UserAvatar } from './MediaImage';

interface PostCardProps {
  post: Post;
  isFollowingAuthor: boolean;
  isSaved: boolean;
  onToggleFollowAuthor: (authorId: string) => void;
  onToggleSave: (postId: string) => void;
  onOpenProfile: (uid: string) => void;
  onSelectHashtag: (tag: string) => void;
  onEditPost: (post: Post) => void;
  onReportPost: (postId: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  isFollowingAuthor,
  isSaved,
  onToggleFollowAuthor,
  onToggleSave,
  onOpenProfile,
  onSelectHashtag,
  onEditPost,
  onReportPost,
}) => {
  const { profile } = useAuth();
  const { t, language } = useLanguage();
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setLikesCount(post.likesCount || 0);
  }, [post.likesCount]);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;
    checkPostLiked(post.id, profile.uid)
      .then((res) => {
        if (mounted) setLiked(res);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [post.id, profile?.uid]);

  const handleLike = async () => {
    if (!profile) return;
    const prev = liked;
    setLiked(!prev);
    setLikesCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    try {
      await togglePostLike(post, profile, prev);
    } catch {
      setLiked(prev);
      setLikesCount(post.likesCount || 0);
    }
  };

  const handleOpenComments = async () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next) {
      setCommentsLoading(true);
      try {
        const list = await fetchPostComments(post.id);
        setComments(list);
      } finally {
        setCommentsLoading(false);
      }
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await addPostComment(post, profile, commentText);
      setCommentText('');
      const list = await fetchPostComments(post.id);
      setComments(list);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = async () => {
    await incrementPostShare(post.id).catch(() => {});
    const shareUrl = `${window.location.origin}/?post=${post.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const isOwn = profile?.uid === post.authorId;

  return (
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-4 sm:p-5 transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenProfile(post.authorId)}
          className="flex items-center gap-3 text-start min-w-0 group"
        >
          <UserAvatar src={post.authorPhoto} name={post.authorName} sizeClass="w-10 h-10" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-cyan-400 truncate">
                {post.authorName}
              </span>
              {post.authorVerified && (
                <span
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white shrink-0"
                  title={t('verifiedAccount')}
                >
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">@{post.authorUsername}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{formatRelativeTime(post.createdAt, language)}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap capitalize">{post.privacy}</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isOwn && (
            <button
              type="button"
              onClick={() => onToggleFollowAuthor(post.authorId)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                isFollowingAuthor
                  ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  : 'bg-violet-600 hover:bg-violet-700 text-white'
              }`}
            >
              {isFollowingAuthor ? t('unfollow') : t('follow')}
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Post options"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute end-0 mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 z-20">
                {isOwn && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEditPost(post);
                      }}
                      className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t('edit')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        if (profile) await deletePost(post.id, post.authorId, profile.uid);
                      }}
                      className="w-full px-3.5 py-2 text-start text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReportPost(post.id);
                  }}
                  className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t('report')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body text */}
      {post.content && (
        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
          {post.content}
        </p>
      )}

      {/* Interactive Hashtags */}
      {post.hashtags && post.hashtags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1">
          {post.hashtags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectHashtag(tag)}
              className="text-xs font-medium text-violet-600 dark:text-cyan-400 hover:underline"
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Media */}
      {post.mediaUrls && post.mediaUrls.length > 0 && (
        <div className="mt-3">
          {post.type === 'video' ? (
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 aspect-video">
              <video
                src={sanitizeExternalUrl(post.mediaUrls[0])}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            </div>
          ) : post.mediaUrls.length === 1 ? (
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/3] bg-slate-100 dark:bg-slate-900">
              <MediaImage src={post.mediaUrls[0]} alt={post.authorName} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {post.mediaUrls.slice(0, 4).map((url, idx) => (
                <div
                  key={idx}
                  className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-square bg-slate-100 dark:bg-slate-900"
                >
                  <MediaImage src={url} alt={`${post.authorName} ${idx + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors min-h-[40px] ${
              liked
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenComments}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="tabular-nums">{post.commentsCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
          >
            <Share2 className="w-4 h-4" />
            <span className="tabular-nums">{copiedShare ? 'Copied' : post.sharesCount || 0}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(post.id)}
          aria-label={isSaved ? t('savedPost') : t('savePost')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors min-h-[40px] ${
            isSaved
              ? 'text-violet-600 dark:text-cyan-400 bg-violet-50 dark:bg-violet-950/40'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">{isSaved ? t('savedPost') : t('savePost')}</span>
        </button>
      </div>

      {/* Comments Drawer */}
      {commentsOpen && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {commentsLoading ? (
            <p className="text-xs text-slate-500">{t('loading')}</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-500">{t('writeComment')}</p>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pe-1">
              {comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <UserAvatar src={c.authorPhoto} name={c.authorName} sizeClass="w-7 h-7" />
                  <div className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-900 px-3 py-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {c.authorName}
                      </span>
                      <span className="text-slate-400">@{c.authorUsername}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-200">
                      {c.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t('writeComment')}
              maxLength={800}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[40px]"
            />
            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
              className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
};
