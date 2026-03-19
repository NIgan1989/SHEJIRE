import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Eye,
  User,
  Image,
  Type,
  Quote,
  Send
} from 'lucide-react';
import { Language, Story, UserProfile } from '../types';
import { db, collection, addDoc, onSnapshot, query, where, orderBy, updateDoc, doc, arrayUnion } from '../firebase';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STORY_BACKGROUNDS = [
  'bg-gradient-to-br from-[#C8A84B] to-[#8B6914]',
  'bg-gradient-to-br from-blue-600 to-purple-700',
  'bg-gradient-to-br from-emerald-600 to-teal-700',
  'bg-gradient-to-br from-rose-600 to-pink-700',
  'bg-gradient-to-br from-amber-600 to-orange-700',
  'bg-gradient-to-br from-indigo-600 to-blue-800',
  'bg-gradient-to-br from-[#0A0C10] to-[#1a1d24]',
];

const KAZAKH_PROVERBS = [
  { kaz: "Отан — отбасынан басталады", rus: "Родина начинается с семьи" },
  { kaz: "Жеті атасын білген — текті ел", rus: "Знающий семь предков — благородный народ" },
  { kaz: "Ағайын тату болса — ат көп, абысын тату болса — ас көп", rus: "Если братья дружны — коней много, если невестки дружны — еды много" },
  { kaz: "Бірлік бар жерде — тірлік бар", rus: "Где единство — там и жизнь" },
  { kaz: "Ағаш тамырымен мықты, адам тегімен мықты", rus: "Дерево крепко корнями, человек — родом" },
  { kaz: "Ата тегін білмеген — адасқан жан", rus: "Не знающий свой род — заблудшая душа" },
  { kaz: "Туған жердің жаңбыры да тәтті", rus: "И дождь родной земли сладок" },
  { kaz: "Ел іші — алтын бесік", rus: "Родная земля — золотая колыбель" },
];

interface StoriesCarouselProps {
  lang: Language;
  t: (kaz: string, rus: string) => string;
  userProfile: UserProfile | null;
}

export default function StoriesCarousel({ lang, t, userProfile }: StoriesCarouselProps) {
  const [stories, setStories] = useState<Story[]>([]);
  const [viewingStory, setViewingStory] = useState<Story | null>(null);
  const [viewingIndex, setViewingIndex] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<'text' | 'quote'>('text');
  const [storyContent, setStoryContent] = useState('');
  const [selectedBg, setSelectedBg] = useState(0);
  const [storyProgress, setStoryProgress] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<NodeJS.Timeout | null>(null);

  // Load stories (last 24 hours)
  useEffect(() => {
    const q = query(
      collection(db, 'stories'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const fetchedStories = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as Story))
        .filter(s => s.expiresAt > now - 24 * 60 * 60 * 1000);
      setStories(fetchedStories);
    });

    return () => unsubscribe();
  }, []);

  // Story progress timer
  useEffect(() => {
    if (!viewingStory) return;
    
    setStoryProgress(0);
    const interval = setInterval(() => {
      setStoryProgress(prev => {
        if (prev >= 100) {
          handleNextStory();
          return 0;
        }
        return prev + 2;
      });
    }, 100);

    progressRef.current = interval;
    return () => clearInterval(interval);
  }, [viewingStory?.id]);

  // Group stories by user
  const groupedStories = stories.reduce((acc, story) => {
    if (!acc[story.userId]) {
      acc[story.userId] = [];
    }
    acc[story.userId].push(story);
    return acc;
  }, {} as Record<string, Story[]>);

  const userStoryGroups = Object.entries(groupedStories).map(([userId, userStories]: [string, Story[]]) => ({
    userId,
    userName: userStories[0].userName,
    userPhoto: userStories[0].userPhoto,
    userClan: userStories[0].userClan,
    stories: userStories,
    hasUnviewed: userStories.some(s => !s.viewedBy?.includes(userProfile?.id || ''))
  }));

  const handleCreateStory = async () => {
    if (!storyContent.trim() || !userProfile) return;

    const storyData: Omit<Story, 'id'> = {
      userId: userProfile.id,
      userName: userProfile.name,
      userPhoto: userProfile.photo || '',
      userClan: userProfile.clanName,
      type: createType,
      content: storyContent,
      backgroundColor: STORY_BACKGROUNDS[selectedBg],
      createdAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      viewedBy: []
    };

    try {
      await addDoc(collection(db, 'stories'), storyData);
      setStoryContent('');
      setShowCreateModal(false);
    } catch (error) {
      console.error("Error creating story:", error);
    }
  };

  const handleViewStory = async (story: Story) => {
    setViewingStory(story);
    
    // Mark as viewed
    if (userProfile && !story.viewedBy?.includes(userProfile.id)) {
      try {
        await updateDoc(doc(db, 'stories', story.id), {
          viewedBy: arrayUnion(userProfile.id)
        });
      } catch (error) {
        console.error("Error marking story as viewed:", error);
      }
    }
  };

  const handleNextStory = () => {
    const currentUserStories = groupedStories[viewingStory?.userId || ''] || [];
    const currentIdx = currentUserStories.findIndex(s => s.id === viewingStory?.id);
    
    if (currentIdx < currentUserStories.length - 1) {
      handleViewStory(currentUserStories[currentIdx + 1]);
    } else {
      // Move to next user's stories
      const userIds = Object.keys(groupedStories);
      const currentUserIdx = userIds.indexOf(viewingStory?.userId || '');
      if (currentUserIdx < userIds.length - 1) {
        const nextUserId = userIds[currentUserIdx + 1];
        handleViewStory(groupedStories[nextUserId][0]);
      } else {
        setViewingStory(null);
      }
    }
  };

  const handlePrevStory = () => {
    const currentUserStories = groupedStories[viewingStory?.userId || ''] || [];
    const currentIdx = currentUserStories.findIndex(s => s.id === viewingStory?.id);
    
    if (currentIdx > 0) {
      handleViewStory(currentUserStories[currentIdx - 1]);
    }
  };

  // Demo stories for initial experience
  const demoStories: Story[] = [
    {
      id: 'demo-story-1',
      userId: 'demo-1',
      userName: 'Азамат С.',
      userPhoto: 'https://picsum.photos/seed/azamat/200/200',
      userClan: 'Дулат',
      type: 'quote',
      content: KAZAKH_PROVERBS[0][lang === 'kaz' ? 'kaz' : 'rus'],
      backgroundColor: STORY_BACKGROUNDS[0],
      createdAt: Date.now() - 3600000,
      expiresAt: Date.now() + 20 * 3600000,
      viewedBy: []
    },
    {
      id: 'demo-story-2',
      userId: 'demo-3',
      userName: 'Арман Н.',
      userPhoto: 'https://picsum.photos/seed/arman/200/200',
      userClan: 'Арғын',
      type: 'text',
      content: lang === 'kaz' ? 'Бүгін атамнан ескі суреттер таптым! 📸 Шежіреге қосу керек' : 'Сегодня нашел старые фото у дедушки! 📸 Нужно добавить в шежире',
      backgroundColor: STORY_BACKGROUNDS[1],
      createdAt: Date.now() - 7200000,
      expiresAt: Date.now() + 16 * 3600000,
      viewedBy: []
    },
    {
      id: 'demo-story-3',
      userId: 'demo-5',
      userName: 'Ерлан Б.',
      userPhoto: 'https://picsum.photos/seed/erlan/200/200',
      userClan: 'Шекті',
      type: 'quote',
      content: KAZAKH_PROVERBS[4][lang === 'kaz' ? 'kaz' : 'rus'],
      backgroundColor: STORY_BACKGROUNDS[2],
      createdAt: Date.now() - 1800000,
      expiresAt: Date.now() + 22 * 3600000,
      viewedBy: []
    },
  ];

  const allStories = stories.length > 0 ? stories : demoStories;
  const allGrouped = allStories.reduce((acc, story) => {
    if (!acc[story.userId]) acc[story.userId] = [];
    acc[story.userId].push(story);
    return acc;
  }, {} as Record<string, Story[]>);

  const allUserGroups = Object.entries(allGrouped).map(([userId, userStories]: [string, Story[]]) => ({
    userId,
    userName: userStories[0].userName,
    userPhoto: userStories[0].userPhoto,
    userClan: userStories[0].userClan,
    stories: userStories,
    hasUnviewed: userStories.some(s => !s.viewedBy?.includes(userProfile?.id || ''))
  }));

  return (
    <>
      {/* Stories Carousel */}
      <div className="relative">
        <div 
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 px-1"
        >
          {/* Create Story Button */}
          {userProfile && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex flex-col items-center gap-2 shrink-0"
            >
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C8A84B]/20 to-[#C8A84B]/5 border-2 border-dashed border-[#C8A84B]/30 flex items-center justify-center hover:border-[#C8A84B]/60 transition-all group">
                <Plus size={24} className="text-[#C8A84B] group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-[9px] text-white/40 font-bold truncate w-16 text-center">
                {t("Жаңа", "Новая")}
              </span>
            </button>
          )}

          {/* Story Avatars */}
          {allUserGroups.map((group) => (
            <button
              key={group.userId}
              onClick={() => handleViewStory(group.stories[0])}
              className="flex flex-col items-center gap-2 shrink-0"
            >
              <div className={cn(
                "w-16 h-16 rounded-2xl p-0.5 transition-all hover:scale-105",
                group.hasUnviewed 
                  ? "bg-gradient-to-br from-[#C8A84B] to-[#E5C76B]" 
                  : "bg-white/20"
              )}>
                <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#0A0C10]">
                  {group.userPhoto ? (
                    <img src={group.userPhoto} alt={group.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User size={20} className="text-white/30" />
                    </div>
                  )}
                </div>
              </div>
              <span className="text-[9px] text-white/50 font-bold truncate w-16 text-center">
                {group.userName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Story Viewer Modal */}
      <AnimatePresence>
        {viewingStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
            onClick={() => setViewingStory(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm h-[80vh] max-h-[700px] rounded-3xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Progress Bar */}
              <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-3">
                {(allGrouped[viewingStory.userId] || []).map((s, i) => (
                  <div key={s.id} className="flex-1 h-0.5 bg-white/20 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-white rounded-full transition-all duration-100"
                      style={{ 
                        width: s.id === viewingStory.id ? `${storyProgress}%` : 
                               i < (allGrouped[viewingStory.userId] || []).findIndex(x => x.id === viewingStory.id) ? '100%' : '0%'
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Header */}
              <div className="absolute top-6 left-0 right-0 z-20 px-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
                    {viewingStory.userPhoto ? (
                      <img src={viewingStory.userPhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full bg-white/10 flex items-center justify-center">
                        <User size={14} className="text-white/40" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-white text-xs font-bold">{viewingStory.userName}</p>
                    <p className="text-white/50 text-[9px]">{viewingStory.userClan}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setViewingStory(null)}
                  className="p-2 text-white/60 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Story Content */}
              <div className={cn(
                "w-full h-full flex items-center justify-center p-8",
                viewingStory.backgroundColor || STORY_BACKGROUNDS[0]
              )}>
                <div className="text-center space-y-4">
                  {viewingStory.type === 'quote' && (
                    <Quote size={32} className="mx-auto text-white/40" />
                  )}
                  <p className={cn(
                    "text-white leading-relaxed",
                    viewingStory.type === 'quote' 
                      ? "text-xl font-serif italic" 
                      : "text-lg font-medium"
                  )}>
                    {viewingStory.content}
                  </p>
                  {viewingStory.type === 'quote' && (
                    <div className="w-12 h-0.5 bg-white/30 mx-auto" />
                  )}
                </div>
              </div>

              {/* Navigation Zones */}
              <div className="absolute inset-0 z-10 flex">
                <div className="w-1/3 h-full" onClick={handlePrevStory} />
                <div className="w-1/3 h-full" />
                <div className="w-1/3 h-full" onClick={handleNextStory} />
              </div>

              {/* View Count */}
              <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 text-white/40">
                <Eye size={14} />
                <span className="text-xs">{viewingStory.viewedBy?.length || 0}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Story Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-[#151921] border border-white/10 rounded-3xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#F0ECD8]">
                    {t("Хикая жасау", "Создать историю")}
                  </h3>
                  <button 
                    onClick={() => setShowCreateModal(false)}
                    className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/5"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Type Selection */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setCreateType('text')}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border transition-all",
                      createType === 'text' 
                        ? "bg-[#C8A84B] text-black border-[#C8A84B]" 
                        : "bg-white/5 text-white/40 border-white/10"
                    )}
                  >
                    <Type size={16} />
                    {t("Мәтін", "Текст")}
                  </button>
                  <button
                    onClick={() => setCreateType('quote')}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border transition-all",
                      createType === 'quote' 
                        ? "bg-[#C8A84B] text-black border-[#C8A84B]" 
                        : "bg-white/5 text-white/40 border-white/10"
                    )}
                  >
                    <Quote size={16} />
                    {t("Нақыл", "Цитата")}
                  </button>
                </div>

                {/* Background Selection */}
                <div className="flex gap-2 flex-wrap">
                  {STORY_BACKGROUNDS.map((bg, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedBg(idx)}
                      className={cn(
                        "w-10 h-10 rounded-xl transition-all",
                        bg,
                        selectedBg === idx 
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#151921] scale-110" 
                          : "opacity-60 hover:opacity-100"
                      )}
                    />
                  ))}
                </div>

                {/* Preview */}
                <div className={cn(
                  "w-full aspect-[9/16] max-h-60 rounded-2xl flex items-center justify-center p-6",
                  STORY_BACKGROUNDS[selectedBg]
                )}>
                  <textarea
                    value={storyContent}
                    onChange={(e) => setStoryContent(e.target.value)}
                    placeholder={createType === 'quote' 
                      ? t("Мақал-мәтел немесе нақыл сөз жазыңыз...", "Напишите пословицу или цитату...")
                      : t("Не ойлайсыз? Шежіре туралы бөлісіңіз...", "О чём думаете? Поделитесь о шежире...")
                    }
                    className={cn(
                      "w-full bg-transparent text-center text-white resize-none outline-none placeholder:text-white/30",
                      createType === 'quote' ? "text-lg font-serif italic" : "text-base"
                    )}
                    rows={4}
                  />
                </div>

                {/* Submit */}
                <button
                  onClick={handleCreateStory}
                  disabled={!storyContent.trim()}
                  className="w-full py-4 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Send size={18} />
                  {t("Жариялау", "Опубликовать")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
