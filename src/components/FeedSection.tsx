import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  User, 
  MoreHorizontal, 
  ShieldCheck, 
  History, 
  TreePine, 
  Sword, 
  HelpCircle, 
  Quote, 
  Database, 
  Users,
  Send,
  Trash2
} from 'lucide-react';
import { Language, Post, UserProfile } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { 
  getDoc,
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  updateDoc, 
  doc, 
  deleteDoc,
  serverTimestamp,
  where,
  increment
} from 'firebase/firestore';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Comment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  content: string;
  createdAt: number;
}

const REACTION_TYPES = [
  { id: 'rahmet', icon: Heart, label: { kaz: 'Рахмет', rus: 'Рахмет', eng: 'Thanks' } },
  { id: 'maktanysh', icon: () => <span className="text-base">🔥</span>, label: { kaz: 'Мақтаныш', rus: 'Гордость', eng: 'Pride' } },
  { id: 'suraq', icon: MessageCircle, label: { kaz: 'Сұрақ', rus: 'Вопрос', eng: 'Question' } },
  { id: 'tuys', icon: Users, label: { kaz: 'Туыс', rus: 'Родня', eng: 'Relative' } },
  { id: 'derekter', icon: ShieldCheck, label: { kaz: 'Деректер', rus: 'Данные', eng: 'Data' } },
];

export default function FeedSection({ 
  lang, 
  t, 
  userProfile,
  onViewProfile
}: { 
  lang: Language, 
  t: any, 
  userProfile: UserProfile | null,
  onViewProfile?: (profile: UserProfile) => void
}) {
  const [posts, setPosts] = useState<any[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedType, setSelectedType] = useState<Post['type']>('history');
  const [loading, setLoading] = useState(true);
  const [activeComments, setActiveComments] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string | 'all'>('all');

  useEffect(() => {
    const path = 'posts';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const handleReaction = async (post: any, type: string) => {
    if (!userProfile || userProfile.id === post.authorId) return;
    const postRef = doc(db, 'posts', post.id);
    const path = `posts/${post.id}`;
    try {
      await updateDoc(postRef, {
        [`reactions.${type}`]: increment(1)
      });

      // Trigger Notification
      const notifPath = 'notifications';
      try {
        await addDoc(collection(db, notifPath), {
          userId: post.userId,
          fromId: userProfile.id,
          fromName: userProfile.name,
          type: 'reaction',
          postId: post.id,
          content: type,
          read: false,
          createdAt: Date.now()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, notifPath);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim() || !userProfile) return;
    
    const postData = {
      authorId: userProfile.id,
      userName: userProfile.name || t("Аноним", "Аноним"),
      userClan: userProfile.clanName || '',
      userPhoto: userProfile.photo || '',
      type: selectedType,
      content: newPostContent,
      reactions: { rahmet: 0, maktanysh: 0, suraq: 0, tuys: 0, derekter: 0 },
      createdAt: Date.now()
    };

    const path = 'posts';
    try {
      await addDoc(collection(db, path), {
        ...postData,
        verified: userProfile.verified || false
      });
      setNewPostContent('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleShare = async (post: any) => {
    const shareData = {
      title: t("AI SHEJIRE - Жазба", "AI SHEJIRE - Публикация"),
      text: `${post.userName}: ${post.content}`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert(t("Сілтеме көшірілді!", "Ссылка скопирована!"));
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm(t("Постты өшіруді растайсыз ба?", "Вы уверены, что хотите удалить пост?"))) return;
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (error) {
      console.error("Error deleting post:", error);
    }
  };

  const getPostTypeLabel = (type: string) => {
    switch (type) {
      case 'shejire': return t("Шежіре-Пост", "Шежире-Пост");
      case 'history': return t("Тарих", "История");
      case 'batyr': return t("Батыр / Герой", "Батыр / Герой");
      case 'suraq': return t("Сұрақ", "Вопрос");
      case 'tamasha': return t("Тамаша", "Тамаша");
      case 'maqal': return t("Мақал", "Пословица");
      default: return "";
    }
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return t("Жаңа ғана", "Только что");
    if (mins < 60) return `${mins} ${t("минут бұрын", "минут назад")}`;
    if (hours < 24) return `${hours} ${t("сағат бұрын", "часов назад")}`;
    return `${days} ${t("күн бұрын", "дней назад")}`;
  };

  const handleViewProfile = async (userId: string) => {
    if (!onViewProfile) return;
    const userRef = doc(db, 'users', userId);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        onViewProfile(snap.data() as UserProfile);
      }
    } catch (err) {
      console.error("Error fetching user profile:", err);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      {/* Create Post */}
      {userProfile && (
        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row gap-5 group relative overflow-hidden transition-all hover:bg-white/[0.05]">
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />
          
          <div className="w-12 h-12 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center shrink-0 overflow-hidden border border-[#C8A84B]/20 group-hover:scale-105 transition-transform">
            {userProfile.photo ? (
              <img src={userProfile.photo} alt={userProfile.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User size={24} className="text-[#C8A84B]" />
            )}
          </div>
          <div className="flex-1 space-y-4 relative z-10">
            <textarea 
              value={newPostContent}
              onChange={e => setNewPostContent(e.target.value)}
              placeholder={t("Жаңалықпен бөлісіңіз немесе сұрақ қойыңыз...", "Поделитесь новостью или задайте вопрос...")}
              className="w-full bg-transparent border-none focus:ring-0 resize-none text-[#F0ECD8] text-base placeholder:text-white/20 outline-none min-h-[80px]"
              rows={3}
            />
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-white/5">
              <div className="flex gap-1.5 flex-wrap justify-center">
                {['history', 'shejire', 'batyr', 'suraq', 'maqal'].map((type) => (
                  <button 
                    key={type} 
                    onClick={() => setSelectedType(type as any)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-widest font-black transition-all border",
                      selectedType === type 
                        ? "bg-[#C8A84B] text-black border-[#C8A84B] shadow-lg shadow-[#C8A84B]/20" 
                        : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10"
                    )}
                  >
                    {getPostTypeLabel(type as any)}
                  </button>
                ))}
              </div>
              
              {auth.currentUser ? (
                <button 
                  onClick={handleCreatePost}
                  disabled={!newPostContent.trim()}
                  className="w-full sm:w-auto px-8 py-2.5 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-black rounded-xl hover:scale-105 active:scale-95 transition-all shadow-xl shadow-[#C8A84B]/20 disabled:opacity-50 disabled:hover:scale-100 text-sm"
                >
                  {t("Жариялау", "Опубликовать")}
                </button>
              ) : (
                <button 
                  onClick={async () => {
                    const provider = new GoogleAuthProvider();
                    try {
                      await signInWithPopup(auth, provider);
                    } catch (err) {
                      console.error("Login error:", err);
                    }
                  }}
                  className="w-full sm:w-auto px-8 py-2.5 bg-white/10 text-white font-black rounded-xl hover:bg-white/20 transition-all border border-white/20 text-sm"
                >
                  {t("Кіру және жариялау", "Войти и опубликовать")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Feed Filters */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
        {['all', 'history', 'shejire', 'batyr', 'suraq', 'maqal'].map((type) => (
          <button 
            key={type} 
            onClick={() => setFilterType(type)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 border",
              filterType === type 
                ? "bg-[#C8A84B] text-black border-[#C8A84B]" 
                : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
            )}
          >
            {type === 'all' ? t("Барлығы", "Все") : getPostTypeLabel(type)}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="space-y-6">
        {loading ? (
          <div className="text-center py-20 text-white/20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C8A84B] border-t-transparent rounded-full mx-auto mb-4" />
            {t("Жүктелуде...", "Загрузка...")}
          </div>
        ) : posts.filter(p => filterType === 'all' || p.type === filterType).length === 0 ? (
          <div className="text-center py-20 text-white/20">
            <Users size={48} className="mx-auto mb-4 opacity-20" />
            {t("Әзірге ешқандай жазба жоқ", "Пока нет никаких записей")}
          </div>
        ) : (
          posts
            .filter(p => filterType === 'all' || p.type === filterType)
            .map((post, idx) => (
            <motion.div 
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4 relative overflow-hidden group hover:bg-white/[0.05] transition-all"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />

              {/* Type Badge */}
              <div className="absolute top-0 right-0 px-4 py-1.5 bg-[#C8A84B]/10 text-[#C8A84B] text-[9px] font-black uppercase tracking-widest rounded-bl-xl border-l border-b border-white/5">
                {getPostTypeLabel(post.type)}
              </div>

              {/* Header */}
              <div className="flex justify-between items-start relative z-10">
                <div className="flex gap-3 items-center">
                  <div 
                    onClick={() => handleViewProfile(post.authorId)}
                    className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center overflow-hidden border border-white/10 group-hover:scale-105 transition-transform cursor-pointer"
                  >
                    {post.userPhoto ? (
                      <img src={post.userPhoto} alt={post.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={20} className="text-white/40" />
                    )}
                  </div>
                  <div className="cursor-pointer" onClick={() => handleViewProfile(post.authorId)}>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-[#F0ECD8] tracking-tight hover:text-[#C8A84B] transition-colors">{post.userName}</span>
                      {post.verified && <ShieldCheck size={14} className="text-[#C8A84B]" />}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-white/30 font-medium">
                      <span className="text-[#C8A84B] uppercase tracking-widest font-black text-[9px]">{post.userClan}</span>
                      <span>•</span>
                      <span>{formatTime(post.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {userProfile?.id === post.authorId && (
                    <button 
                      onClick={() => handleDeletePost(post.id)}
                      className="p-1.5 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                  <button className="p-1.5 text-white/20 hover:text-white hover:bg-white/5 rounded-lg transition-all">
                    <MoreHorizontal size={18} />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="relative z-10">
                <p className="text-[#F0ECD8]/80 leading-relaxed whitespace-pre-wrap text-base font-serif italic">
                  {post.content}
                </p>
              </div>

              {/* Reactions */}
              <div className="flex gap-1.5 pt-4 border-t border-white/5 overflow-x-auto scrollbar-hide relative z-10">
                {REACTION_TYPES.map((reaction) => (
                  <button 
                    key={reaction.id}
                    onClick={() => handleReaction(post, reaction.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shrink-0 border",
                      post.reactions?.[reaction.id] > 0
                        ? "bg-[#C8A84B]/20 text-[#C8A84B] border-[#C8A84B]/30 shadow-lg shadow-[#C8A84B]/10"
                        : "bg-white/5 text-white/40 hover:bg-white/10 border-white/5 hover:border-white/10"
                    )}
                  >
                    {typeof reaction.icon === 'function' ? <reaction.icon size={12} /> : <reaction.icon size={12} />}
                    <span>{post.reactions?.[reaction.id] || 0}</span>
                    <span className="opacity-40">{reaction.label[lang]}</span>
                  </button>
                ))}
                <button 
                  onClick={() => setActiveComments(activeComments === post.id ? null : post.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shrink-0 border",
                    activeComments === post.id 
                      ? "bg-white/20 text-white border-white/30" 
                      : "bg-white/5 text-white/40 hover:bg-white/10 border-white/5"
                  )}
                >
                  <MessageCircle size={12} />
                  <span>{t("Пікірлер", "Комментарии")}</span>
                </button>
                <button 
                  onClick={() => handleShare(post)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shrink-0 bg-white/5 text-white/40 hover:bg-white/10 border border-white/5"
                >
                  <Share2 size={12} />
                  <span>{t("Бөлісу", "Поделиться")}</span>
                </button>
              </div>

              {/* Comments Section */}
              <AnimatePresence>
                {activeComments === post.id && (
                  <CommentSection 
                    post={post} 
                    userProfile={userProfile} 
                    lang={lang} 
                    t={t} 
                  />
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

function CommentSection({ post, userProfile, lang, t }: { post: any, userProfile: UserProfile | null, lang: Language, t: any }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'comments'), where('postId', '==', post.id), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment));
      setComments(fetched);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [post.id]);

  const handleSendComment = async () => {
    if (!newComment.trim() || !userProfile) return;
    const commentData = {
      postId: post.id,
      userId: userProfile.id,
      userName: userProfile.name || t("Аноним", "Аноним"),
      userPhoto: userProfile.photo || '',
      content: newComment,
      createdAt: Date.now()
    };
    try {
      await addDoc(collection(db, 'comments'), commentData);
      
      // Trigger Notification if not self
      if (userProfile.id !== post.authorId) {
        await addDoc(collection(db, 'notifications'), {
          userId: post.authorId,
          fromId: userProfile.id,
          fromName: userProfile.name,
          type: 'comment',
          postId: post.id,
          content: newComment.substring(0, 50),
          read: false,
          createdAt: Date.now()
        });
      }

      setNewComment('');
    } catch (error) {
      console.error("Error sending comment:", error);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm(t("Пікірді өшіруді растайсыз ба?", "Вы уверены, что хотите удалить комментарий?"))) return;
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (error) {
      console.error("Error deleting comment:", error);
    }
  };

  return (
    <motion.div 
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      className="pt-4 space-y-4"
    >
      <div className="space-y-2 max-h-60 overflow-y-auto pr-2 scrollbar-hide">
        {loading ? (
          <div className="text-center text-[10px] text-white/20 py-1">{t("Жүктелуде...", "Загрузка...")}</div>
        ) : comments.length === 0 ? (
          <div className="text-center text-[10px] text-white/20 py-1">{t("Пікірлер жоқ", "Нет комментариев")}</div>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="flex gap-2">
              <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                {comment.userPhoto ? (
                  <img src={comment.userPhoto} alt={comment.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User size={10} className="text-white/40" />
                )}
              </div>
              <div className="flex-1 bg-white/5 rounded-xl p-2.5 text-[11px]">
                <div className="flex justify-between items-start">
                  <div className="font-bold text-[#C8A84B] mb-0.5">{comment.userName}</div>
                  {userProfile?.id === comment.userId && (
                    <button 
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-white/20 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
                <div className="text-white/70">{comment.content}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {userProfile && (
        <div className="flex gap-2 items-center">
          <input 
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSendComment()}
            placeholder={t("Пікір қалдырыңыз...", "Оставьте комментарий...")}
            className="flex-1 bg-white/5 border border-white/10 rounded-full px-3 py-1.5 text-[11px] text-white/80 focus:outline-none focus:border-[#C8A84B]/50"
          />
          <button 
            onClick={handleSendComment}
            className="p-1.5 bg-[#C8A84B] text-black rounded-full hover:scale-105 transition-transform"
          >
            <Send size={12} />
          </button>
        </div>
      )}
    </motion.div>
  );
}
