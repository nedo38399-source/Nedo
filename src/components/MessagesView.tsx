import React, { useEffect, useState } from 'react';
import { Ban, Check, CheckCheck, Flag, Image as ImageIcon, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchUsersByIds,
  markConversationRead,
  sendDirectMessage,
  startOrOpenConversation,
  subscribeConversationMessages,
  subscribeConversations,
} from '../services/vybeData';
import type { Conversation, DirectMessage, UserPublic } from '../types/vybe';
import { compressImageFile, formatRelativeTime } from '../utils/imageCompressor';
import { ImageLightboxModal, MediaImage, UserAvatar } from './MediaImage';

interface MessagesViewProps {
  users: UserPublic[];
  usersMap?: Record<string, UserPublic>;
  initialConversationId?: string | null;
  blockedUserIds: string[];
  onBlockUser: (uid: string) => void;
  onReportUser: (uid: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  users,
  usersMap,
  initialConversationId,
  blockedUserIds,
  onBlockUser,
  onReportUser,
}) => {
  const { profile } = useAuth();
  const { t, language } = useLanguage();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [msgError, setMsgError] = useState('');
  const [fetchedPeers, setFetchedPeers] = useState<Record<string, UserPublic>>({});
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (initialConversationId) setActiveId(initialConversationId);
  }, [initialConversationId]);

  useEffect(() => {
    if (!profile) return;
    return subscribeConversations(profile.uid, (items) => {
      setConversations(items);
      if (!activeId && items.length > 0) {
        setActiveId(items[0].id);
      }
    });
  }, [profile?.uid]);

  const activeConv = conversations.find((c) => c.id === activeId) || null;

  useEffect(() => {
    if (!activeConv || !profile) {
      setMessages([]);
      return;
    }
    return subscribeConversationMessages(activeConv.id, (msgs) => {
      setMessages(msgs);
      markConversationRead(activeConv, profile.uid, msgs);
    });
  }, [activeConv?.id, profile?.uid]);

  useEffect(() => {
    if (!profile || conversations.length === 0) return;
    const missingIds = conversations
      .map((c) => c.participantIds.find((id) => id !== profile.uid) || '')
      .filter(
        (uid) =>
          uid &&
          !usersMap?.[uid] &&
          !users.some((u) => u.uid === uid) &&
          !fetchedPeers[uid]
      );
    if (missingIds.length === 0) return;
    let active = true;
    fetchUsersByIds(missingIds)
      .then((list) => {
        if (!active || list.length === 0) return;
        setFetchedPeers((prev) => {
          const next = { ...prev };
          list.forEach((u) => {
            next[u.uid] = u;
          });
          return next;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [conversations, profile?.uid, users, usersMap]);

  const getOtherInfo = (conv: Conversation) => {
    const otherUid = conv.participantIds.find((id) => id !== profile?.uid) || '';
    const sum = conv.participantSummary?.[otherUid];
    const fromUsers =
      usersMap?.[otherUid] || fetchedPeers[otherUid] || users.find((u) => u.uid === otherUid);
    return {
      uid: otherUid,
      displayName: fromUsers?.displayName || sum?.displayName || 'User',
      username: fromUsers?.username || sum?.username || 'vybe_user',
      photoURL: fromUsers ? fromUsers.photoURL : sum?.photoURL,
    };
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeConv || !text.trim() || sending) return;
    setSending(true);
    setMsgError('');
    try {
      await sendDirectMessage({
        conversation: activeConv,
        sender: profile,
        text,
      });
      setText('');
    } catch (err) {
      setMsgError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSending(false);
    }
  };

  const handleImageAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !profile || !activeConv) return;
    setSending(true);
    setMsgError('');
    try {
      const img = await compressImageFile(file, 960, 120000);
      await sendDirectMessage({
        conversation: activeConv,
        sender: profile,
        imageUrl: img,
      });
    } catch (err) {
      setMsgError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSending(false);
    }
  };

  const other = activeConv ? getOtherInfo(activeConv) : null;
  const isOtherBlocked = other ? blockedUserIds.includes(other.uid) : false;

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] overflow-hidden grid md:grid-cols-12 min-h-[70vh]">
      {/* Left Conversation List */}
      <aside className="md:col-span-5 lg:col-span-4 border-b md:border-b-0 md:border-e border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {t('messagesTitle')}
          </h1>
          {/* Quick start chat with active users */}
          {users.filter((u) => u.uid !== profile?.uid).length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {users
                .filter((u) => u.uid !== profile?.uid && !blockedUserIds.includes(u.uid))
                .slice(0, 6)
                .map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={async () => {
                      if (!profile) return;
                      const id = await startOrOpenConversation(profile, u);
                      setActiveId(id);
                    }}
                    className="flex flex-col items-center gap-1 shrink-0"
                    title={u.displayName}
                  >
                    <UserAvatar src={u.photoURL} name={u.displayName} sizeClass="w-10 h-10" />
                    <span className="text-[10px] text-slate-600 dark:text-slate-300 max-w-[56px] truncate">
                      {u.displayName.split(' ')[0]}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {conversations.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">{t('noConversations')}</p>
          ) : (
            conversations.map((conv) => {
              const info = getOtherInfo(conv);
              const unread = conv.unreadBy?.includes(profile?.uid || '');
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`w-full p-3.5 flex items-center gap-3 text-start transition-colors ${
                    conv.id === activeId
                      ? 'bg-violet-50/80 dark:bg-violet-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <UserAvatar src={info.photoURL} name={info.displayName} sizeClass="w-11 h-11" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {info.displayName}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatRelativeTime(conv.lastMessageAt, language)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {conv.lastMessage || '...'}
                      </p>
                      {unread && (
                        <span className="px-1.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold">
                          1
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Chat Thread */}
      <section className="md:col-span-7 lg:col-span-8 flex flex-col max-h-[75vh]">
        {!activeConv || !other ? (
          <div className="flex-1 flex items-center justify-center p-8 text-center">
            <p className="text-sm text-slate-500">{t('selectConversation')}</p>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar src={other.photoURL} name={other.displayName} sizeClass="w-10 h-10" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {other.displayName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">@{other.username}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onBlockUser(other.uid)}
                  title={t('blockUser')}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600"
                >
                  <Ban className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onReportUser(other.uid)}
                  title={t('report')}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600"
                >
                  <Flag className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => {
                const mine = m.senderId === profile?.uid;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        mine
                          ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      }`}
                    >
                      {m.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(m.imageUrl!)}
                          aria-label={t('viewFullImage')}
                          className="mb-2 rounded-xl overflow-hidden max-w-[240px] max-h-[240px] bg-black/10 block cursor-zoom-in"
                        >
                          <MediaImage
                            src={m.imageUrl}
                            alt="Attachment"
                            className="w-auto h-auto max-w-full max-h-[240px] object-contain"
                          />
                        </button>
                      )}
                      {m.text && <p className="break-words">{m.text}</p>}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                      <span>{formatRelativeTime(m.createdAt, language)}</span>
                      {mine &&
                        (m.read ? (
                          <CheckCheck className="w-3 h-3 text-cyan-500" />
                        ) : (
                          <Check className="w-3 h-3" />
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {msgError && (
              <p className="px-4 py-1.5 text-xs text-rose-600 border-t border-slate-100 dark:border-slate-800">
                {msgError}
              </p>
            )}
            {isOtherBlocked ? (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-rose-600">
                {t('blockUser')}
              </div>
            ) : (
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
              >
                <label className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0">
                  <ImageIcon className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageAttach}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t('typeMessage')}
                  maxLength={2000}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="w-11 h-11 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </>
        )}
      </section>
      <ImageLightboxModal
        src={lightboxImage}
        alt="Attachment"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
