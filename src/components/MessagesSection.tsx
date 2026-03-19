import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageCircle, 
  Send, 
  ArrowLeft, 
  User, 
  Search,
  ShieldCheck,
  Check,
  CheckCheck,
  Circle
} from 'lucide-react';
import { Language, UserProfile, Message, Conversation } from '../types';
import { db, handleFirestoreError, OperationType, collection, addDoc, onSnapshot, query, where, orderBy, doc, setDoc, getDocs, updateDoc, limit } from '../firebase';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MessagesSectionProps {
  lang: Language;
  t: (kaz: string, rus: string) => string;
  userProfile: UserProfile | null;
  initialRecipient?: UserProfile | null;
  onRecipientConsumed?: () => void;
  onViewProfile?: (profile: UserProfile) => void;
}

export default function MessagesSection({ 
  lang, 
  t, 
  userProfile,
  initialRecipient,
  onRecipientConsumed,
  onViewProfile
}: MessagesSectionProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [isCurrentlyTyping, setIsCurrentlyTyping] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Track online status
  useEffect(() => {
    if (!userProfile?.id) return;
    
    // Set self as online
    const userRef = doc(db, 'users', userProfile.id);
    setDoc(userRef, { lastSeen: Date.now(), isOnline: true }, { merge: true }).catch(() => {});
    
    // Heartbeat every 30 seconds
    const heartbeat = setInterval(() => {
      setDoc(userRef, { lastSeen: Date.now(), isOnline: true }, { merge: true }).catch(() => {});
    }, 30000);
    
    // Set offline on unmount
    return () => {
      clearInterval(heartbeat);
      setDoc(userRef, { isOnline: false, lastSeen: Date.now() }, { merge: true }).catch(() => {});
    };
  }, [userProfile?.id]);

  // Load conversations
  useEffect(() => {
    if (!userProfile?.id) {
      setLoading(false);
      return;
    }

    const path = 'conversations';
    const q = query(
      collection(db, path),
      where('participants', 'array-contains', userProfile.id),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const convos: Conversation[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Conversation));
      setConversations(convos);
      setLoading(false);
      
      // Track online status from participant data
      const participantIds = new Set<string>();
      convos.forEach(c => c.participants.forEach(p => {
        if (p !== userProfile.id) participantIds.add(p);
      }));
      
      // Check online status for all participants
      participantIds.forEach(pid => {
        getDocs(query(collection(db, 'users'), where('id', '==', pid))).then(snap => {
          if (!snap.empty) {
            const userData = snap.docs[0].data();
            const isOnline = userData.isOnline && (Date.now() - (userData.lastSeen || 0)) < 60000;
            setOnlineUsers(prev => {
              const next = new Set(prev);
              if (isOnline) next.add(pid);
              else next.delete(pid);
              return next;
            });
          }
        }).catch(() => {});
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [userProfile?.id]);

  // Handle initial recipient (open conversation from profile)
  useEffect(() => {
    if (initialRecipient && userProfile && !loading) {
      openOrCreateConversation(initialRecipient);
      onRecipientConsumed?.();
    }
  }, [initialRecipient, loading]);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeConversation?.id) {
      setMessages([]);
      return;
    }

    const path = `conversations/${activeConversation.id}/messages`;
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Message));
      setMessages(msgs);
      
      // Mark unread messages as read
      if (userProfile?.id) {
        msgs.forEach(msg => {
          if (msg.senderId !== userProfile.id && !msg.read) {
            const msgRef = doc(db, `conversations/${activeConversation.id}/messages`, msg.id);
            updateDoc(msgRef, { read: true, readAt: Date.now() }).catch(() => {});
          }
        });
        
        // Reset unread count for current user
        const convRef = doc(db, 'conversations', activeConversation.id);
        setDoc(convRef, {
          unreadCount: {
            ...activeConversation.unreadCount,
            [userProfile.id]: 0
          }
        }, { merge: true }).catch(() => {});
      }
      
      // Scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [activeConversation?.id, userProfile?.id]);

  // Watch typing status
  useEffect(() => {
    if (!activeConversation?.id) return;
    
    const convRef = doc(db, 'conversations', activeConversation.id);
    const unsubscribe = onSnapshot(
      query(collection(db, 'conversations'), where('id', '==', activeConversation.id)),
      (snapshot) => {
        if (!snapshot.empty) {
          const data = snapshot.docs[0].data();
          const typing = data.typing || {};
          setTypingUsers(typing);
        }
      },
      () => {}
    );
    
    return () => unsubscribe();
  }, [activeConversation?.id]);

  // Handle typing indicator
  const handleTyping = useCallback(() => {
    if (!activeConversation?.id || !userProfile?.id) return;
    
    if (!isCurrentlyTyping) {
      setIsCurrentlyTyping(true);
      const convRef = doc(db, 'conversations', activeConversation.id);
      setDoc(convRef, { typing: { [userProfile.id]: true } }, { merge: true }).catch(() => {});
    }
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsCurrentlyTyping(false);
      const convRef = doc(db, 'conversations', activeConversation.id);
      setDoc(convRef, { typing: { [userProfile.id]: false } }, { merge: true }).catch(() => {});
    }, 2000);
  }, [activeConversation?.id, userProfile?.id, isCurrentlyTyping]);

  const openOrCreateConversation = async (recipient: UserProfile) => {
    if (!userProfile) return;

    // Check if conversation already exists - query Firestore directly to avoid race conditions
    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', userProfile.id)
      );
      const snapshot = await getDocs(q);
      const existing = snapshot.docs.find(d => 
        (d.data().participants as string[]).includes(recipient.id)
      );

      if (existing) {
        setActiveConversation({ id: existing.id, ...existing.data() } as Conversation);
        return;
      }
    } catch (error) {
      // Fallback to local state check
      const localExisting = conversations.find(c => 
        c.participants.includes(recipient.id) && c.participants.includes(userProfile.id)
      );
      if (localExisting) {
        setActiveConversation(localExisting);
        return;
      }
    }

    // Create new conversation
    const convData: Omit<Conversation, 'id'> = {
      participants: [userProfile.id, recipient.id],
      participantNames: {
        [userProfile.id]: userProfile.name,
        [recipient.id]: recipient.name
      },
      participantPhotos: {
        [userProfile.id]: userProfile.photo || '',
        [recipient.id]: recipient.photo || ''
      },
      lastMessage: '',
      lastMessageTime: Date.now(),
      lastMessageSenderId: '',
      unreadCount: {
        [userProfile.id]: 0,
        [recipient.id]: 0
      }
    };

    try {
      const docRef = await addDoc(collection(db, 'conversations'), convData);
      setActiveConversation({ id: docRef.id, ...convData });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'conversations');
    }
  };

  const sendMessage = async () => {
    if (!messageInput.trim() || !activeConversation || !userProfile) return;

    const text = messageInput.trim();
    setMessageInput('');
    
    // Stop typing indicator
    setIsCurrentlyTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    const convTypingRef = doc(db, 'conversations', activeConversation.id);
    setDoc(convTypingRef, { typing: { [userProfile.id]: false } }, { merge: true }).catch(() => {});

    const msgData = {
      conversationId: activeConversation.id,
      senderId: userProfile.id,
      senderName: userProfile.name,
      senderPhoto: userProfile.photo || '',
      text,
      read: false,
      readAt: 0,
      createdAt: Date.now()
    };

    try {
      // Add message
      await addDoc(
        collection(db, `conversations/${activeConversation.id}/messages`), 
        msgData
      );

      // Update conversation metadata
      const otherUserId = activeConversation.participants.find(p => p !== userProfile.id) || '';
      const currentUnread = activeConversation.unreadCount || {};
      
      await setDoc(doc(db, 'conversations', activeConversation.id), {
        lastMessage: text,
        lastMessageTime: Date.now(),
        lastMessageSenderId: userProfile.id,
        unreadCount: {
          ...currentUnread,
          [otherUserId]: (currentUnread[otherUserId] || 0) + 1
        }
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `conversations/${activeConversation.id}/messages`);
    }
  };

  const getOtherParticipant = (conversation: Conversation) => {
    if (!userProfile) return { name: '', photo: '' };
    const otherId = conversation.participants.find(p => p !== userProfile.id) || '';
    return {
      id: otherId,
      name: conversation.participantNames?.[otherId] || t('Белгісіз', 'Неизвестный'),
      photo: conversation.participantPhotos?.[otherId] || ''
    };
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return t("Жаңа ғана", "Сейчас");
    if (mins < 60) return `${mins}${t("м", "м")}`;
    if (hours < 24) return `${hours}${t("с", "ч")}`;
    return `${days}${t("к", "д")}`;
  };

  if (!userProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <MessageCircle size={64} className="mx-auto mb-6 text-white/10" />
        <h3 className="text-xl font-serif font-bold text-white/40 mb-2">
          {t("Хабарламалар", "Сообщения")}
        </h3>
        <p className="text-white/20 text-sm">
          {t("Хабарлама жіберу үшін тіркеліңіз", "Зарегистрируйтесь, чтобы отправлять сообщения")}
        </p>
      </div>
    );
  }

  // Active chat view
  if (activeConversation) {
    const other = getOtherParticipant(activeConversation);
    return (
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden h-[calc(100vh-160px)] flex flex-col">
          {/* Chat Header */}
          <div className="px-6 py-4 border-b border-white/5 flex items-center gap-4 bg-white/[0.02]">
            <button 
              onClick={() => setActiveConversation(null)}
              className="p-2 hover:bg-white/5 rounded-xl transition-colors"
            >
              <ArrowLeft size={20} className="text-white/60" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center overflow-hidden border border-white/10">
              {other.photo ? (
                <img src={other.photo} alt={other.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User size={20} className="text-white/40" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[#F0ECD8] truncate">{other.name}</h3>
              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold flex items-center gap-1.5">
                {onlineUsers.has(other.id || '') ? (
                  <><Circle size={6} className="fill-green-400 text-green-400" />{t("Онлайн", "Онлайн")}</>
                ) : (
                  t("Жеке чат", "Личный чат")
                )}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
            {messages.length === 0 && (
              <div className="text-center py-16 text-white/20">
                <MessageCircle size={40} className="mx-auto mb-4 opacity-20" />
                <p className="text-sm">{t("Алғашқы хабарламаңызды жазыңыз!", "Напишите первое сообщение!")}</p>
              </div>
            )}
            {messages.map((msg) => {
              const isMine = msg.senderId === userProfile.id;
              return (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={cn("flex", isMine ? "justify-end" : "justify-start")}
                >
                  <div className={cn(
                    "max-w-[75%] relative group",
                    isMine ? "order-2" : "order-1"
                  )}>
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-sm leading-relaxed",
                      isMine 
                        ? "bg-gradient-to-br from-[#C8A84B] to-[#B8983B] text-black rounded-br-md" 
                        : "bg-white/[0.06] text-[#F0ECD8] border border-white/5 rounded-bl-md"
                    )}>
                      {msg.text}
                    </div>
                    <div className={cn(
                      "text-[9px] text-white/20 mt-1 px-1 flex items-center gap-1",
                      isMine ? "justify-end" : "justify-start"
                    )}>
                      {formatTime(msg.createdAt)}
                      {isMine && (
                        msg.read 
                          ? <CheckCheck size={10} className="text-[#C8A84B]" />
                          : <Check size={10} className="text-white/30" />
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
            {/* Typing indicator */}
            {activeConversation && userProfile && (() => {
              const otherId = activeConversation.participants.find(p => p !== userProfile.id);
              const isOtherTyping = otherId && typingUsers[otherId];
              if (!isOtherTyping) return null;
              return (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white/[0.06] border border-white/5 px-4 py-3 rounded-2xl rounded-bl-md">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </motion.div>
              );
            })()}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="p-4 border-t border-white/5 bg-white/[0.02]">
            <div className="flex gap-3 items-end">
              <textarea
                value={messageInput}
                onChange={(e) => {
                  setMessageInput(e.target.value);
                  handleTyping();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={t("Хабарлама жазыңыз...", "Напишите сообщение...")}
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-sm focus:outline-none focus:border-[#C8A84B]/50 resize-none max-h-32 min-h-[44px] placeholder:text-white/15"
                rows={1}
              />
              <button
                onClick={sendMessage}
                disabled={!messageInput.trim()}
                className="p-3 bg-gradient-to-br from-[#C8A84B] to-[#B8983B] text-black rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:hover:scale-100 shadow-lg shadow-[#C8A84B]/10"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Conversations list
  const filteredConversations = conversations.filter(c => {
    if (!searchQuery) return true;
    const other = getOtherParticipant(c);
    return other.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-serif font-bold text-[#F0ECD8] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center border border-[#C8A84B]/20">
            <MessageCircle size={20} className="text-[#C8A84B]" />
          </div>
          {t("Хабарламалар", "Сообщения")}
        </h2>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/15" size={18} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("Чат іздеу...", "Поиск чата...")}
          className="w-full pl-12 pr-6 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-sm focus:outline-none focus:border-[#C8A84B]/40 placeholder:text-white/15 transition-all"
        />
      </div>

      {/* Conversations */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-20 text-white/20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C8A84B] border-t-transparent rounded-full mx-auto mb-4" />
            {t("Жүктелуде...", "Загрузка...")}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="text-center py-20 bg-white/[0.02] border border-white/5 rounded-3xl">
            <MessageCircle size={48} className="mx-auto mb-4 text-white/5" />
            <p className="text-white/20 text-sm mb-2">
              {t("Әзірге чаттар жоқ", "Пока нет чатов")}
            </p>
            <p className="text-white/10 text-xs">
              {t("Адамдар бөлімінен біреуге хабарлама жіберіңіз", "Отправьте сообщение кому-нибудь из раздела Люди")}
            </p>
          </div>
        ) : (
          filteredConversations.map((convo, idx) => {
            const other = getOtherParticipant(convo);
            const unread = convo.unreadCount?.[userProfile.id] || 0;
            const isLastMine = convo.lastMessageSenderId === userProfile.id;

            return (
              <motion.button
                key={convo.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => setActiveConversation(convo)}
                className={cn(
                  "w-full flex items-center gap-4 p-4 rounded-2xl border transition-all text-left group",
                  unread > 0
                    ? "bg-[#C8A84B]/[0.06] border-[#C8A84B]/15 hover:bg-[#C8A84B]/[0.1]"
                    : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
                )}
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center overflow-hidden border border-white/10 group-hover:scale-105 transition-transform">
                    {other.photo ? (
                      <img src={other.photo} alt={other.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={22} className="text-white/30" />
                    )}
                  </div>
                  {onlineUsers.has(other.id || '') && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-[#0A0C10]" />
                  )}
                  {unread > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#C8A84B] text-black text-[9px] font-black flex items-center justify-center rounded-full border-2 border-[#0A0C10]">
                      {unread > 9 ? '9+' : unread}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className={cn("font-bold text-sm truncate", unread > 0 ? "text-[#F0ECD8]" : "text-white/70")}>
                      {other.name}
                    </span>
                    <span className="text-[10px] text-white/20 shrink-0 ml-2">
                      {convo.lastMessageTime ? formatTime(convo.lastMessageTime) : ''}
                    </span>
                  </div>
                  <p className={cn(
                    "text-xs truncate",
                    unread > 0 ? "text-white/50 font-medium" : "text-white/25"
                  )}>
                    {isLastMine && <span className="text-white/15">{t("Сіз: ", "Вы: ")}</span>}
                    {convo.lastMessage || t("Жаңа чат", "Новый чат")}
                  </p>
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </div>
  );
}
