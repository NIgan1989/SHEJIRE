import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  MapPin, 
  ShieldCheck, 
  Edit3, 
  Share2, 
  Award, 
  Users, 
  Download, 
  Camera,
  ChevronRight,
  Settings,
  LogOut,
  Check,
  TreePine,
  X as CloseIcon,
  MessageCircle
} from 'lucide-react';
import { Language, UserProfile } from '../types';
import { SHEJIRE_DB, JETI_ATA_LABELS } from '../constants';
import { DEMO_USERS, findTuys, calculateBadges } from '../utils/mockData';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { toPng } from 'html-to-image';
import { db } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function ProfileSection({ 
  profile, 
  isOwnProfile = true,
  lang, 
  t,
  onUpdateProfile,
  onFollow,
  onUnfollow,
  currentUser,
  onCloseViewing,
  onViewProfile,
  onMessage
}: { 
  profile: UserProfile | null, 
  isOwnProfile?: boolean,
  lang: Language, 
  t: any,
  onUpdateProfile: (profile: UserProfile) => void,
  onFollow?: (id: string) => void,
  onUnfollow?: (id: string) => void,
  currentUser?: UserProfile | null,
  onCloseViewing?: () => void,
  onViewProfile?: (profile: UserProfile) => void,
  onMessage?: (profile: UserProfile) => void
}) {
  const [showRelatives, setShowRelatives] = React.useState(false);
  const [showPassport, setShowPassport] = React.useState(false);
  const [showFollowers, setShowFollowers] = React.useState(false);
  const [showFollowing, setShowFollowing] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [isEditingJetiAta, setIsEditingJetiAta] = React.useState(false);
  const [editData, setEditData] = React.useState<UserProfile | null>(profile);
  const [editJetiAtaData, setEditJetiAtaData] = React.useState(profile?.jetiAta || []);
  const passportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [foundRelatives, setFoundRelatives] = React.useState<{user: UserProfile, matchLevel: number}[]>([]);

  const isFollowing = currentUser?.following?.includes(profile?.id || '');

  React.useEffect(() => {
    setEditData(profile);
    setEditJetiAtaData(profile?.jetiAta || []);
  }, [profile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setEditData(prev => prev ? { ...prev, photo: base64String } : null);
        if (!isEditing) setIsEditing(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Close modal on Escape key
  React.useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowPassport(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const downloadPassport = async () => {
    if (!passportRef.current) return;
    try {
      const dataUrl = await toPng(passportRef.current, {
        backgroundColor: '#151921',
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `ru-passport-${profile?.name || 'shejire'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate passport image', err);
    }
  };

  const handleFindRelatives = async () => {
    if (!profile) return;
    
    try {
      // Query users with the same clan name to find potential relatives
      const q = query(
        collection(db, 'users'),
        where('clanName', '==', profile.clanName)
      );
      
      const querySnapshot = await getDocs(q);
      const allUsers: UserProfile[] = [];
      querySnapshot.forEach((doc) => {
        allUsers.push(doc.data() as UserProfile);
      });

      // Also include demo users for variety in this preview
      const combinedUsers = [...allUsers, ...DEMO_USERS];
      
      const matches = findTuys(profile, combinedUsers);
      setFoundRelatives(matches);
      setShowRelatives(true);
    } catch (error) {
      console.error("Error finding relatives:", error);
      // Fallback to demo users if query fails
      const matches = findTuys(profile, DEMO_USERS);
      setFoundRelatives(matches);
      setShowRelatives(true);
    }
  };

  const handleAddRelative = (relativeId: string) => {
    if (!profile) return;
    const currentRelatives = profile.relatives || [];
    if (!currentRelatives.includes(relativeId)) {
      onUpdateProfile({
        ...profile,
        relatives: [...currentRelatives, relativeId]
      });
    }
  };

  const handleSaveProfile = () => {
    if (editData) {
      onUpdateProfile(editData);
      setIsEditing(false);
    }
  };

  const handleSaveJetiAta = () => {
    if (profile && editJetiAtaData) {
      onUpdateProfile({
        ...profile,
        jetiAta: editJetiAtaData
      });
      setIsEditingJetiAta(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-white/40">
        <User size={64} className="mb-4 opacity-20" />
        <p>{t("Профиль табылмады", "Профиль не найден")}</p>
      </div>
    );
  }

  const zhuz = SHEJIRE_DB.find(z => z.id === profile.zhuzId);
  const tribe = zhuz?.tribes.find(t => t.id === profile.tribeId);
  const badges = calculateBadges(profile);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6 relative overflow-hidden">
      {/* User List Modals */}
      <AnimatePresence>
        {showFollowers && (
          <UserListModal 
            title={t("Жазылушылар", "Подписчики")} 
            userIds={profile?.followers || []} 
            onClose={() => setShowFollowers(false)} 
            onViewProfile={onViewProfile}
            t={t}
          />
        )}
        {showFollowing && (
          <UserListModal 
            title={t("Жазылымдар", "Подписки")} 
            userIds={profile?.following || []} 
            onClose={() => setShowFollowing(false)} 
            onViewProfile={onViewProfile}
            t={t}
          />
        )}
      </AnimatePresence>

      {/* Back Button for Viewing Mode */}
      {!isOwnProfile && onCloseViewing && (
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={onCloseViewing}
          className="flex items-center gap-2 text-white/40 hover:text-[#C8A84B] transition-colors mb-4 group"
        >
          <div className="p-2 bg-white/5 rounded-xl group-hover:bg-[#C8A84B]/10 transition-colors">
            <ChevronRight size={18} className="rotate-180" />
          </div>
          <span className="text-xs font-black uppercase tracking-widest">{t("Артқа", "Назад")}</span>
        </motion.button>
      )}
      {/* Background Animated Blobs */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-[#C8A84B]/10 rounded-full blur-[120px] animate-blob" />
      <div className="absolute top-1/2 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-[150px] animate-blob [animation-delay:2s]" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-purple-500/5 rounded-full blur-[130px] animate-blob [animation-delay:4s]" />

      {/* Hero Section: Bento Grid Style */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
        {/* Main Profile Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 relative glass-card rounded-3xl overflow-hidden group border-white/5"
        >
          {/* Subtle Glow Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-[#C8A84B]/10 via-transparent to-[#C8A84B]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000 blur-3xl" />
          
          {/* Dynamic Banner */}
          <div 
            className="h-40 relative overflow-hidden"
            style={{ backgroundColor: zhuz?.color + '10' }}
          >
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10 mix-blend-overlay scale-150 animate-pulse" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0C10] via-[#0A0C10]/40 to-transparent" />
            
            {/* Animated Shine */}
            <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />
            
            {/* Clan Symbol Background (Subtle) */}
            <div className="absolute right-10 top-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
              <TreePine size={240} className="text-[#C8A84B]" />
            </div>
          </div>

          <div className="px-6 pb-6 relative -mt-12">
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-end">
              {/* Avatar with Modern Ring */}
              <div className="relative group/avatar">
                <div className="absolute -inset-2 bg-gradient-to-br from-[#C8A84B] to-[#E5C76B] rounded-2xl opacity-20 blur-xl group-hover/avatar:opacity-40 transition-opacity duration-500" />
                <div 
                  onClick={() => isOwnProfile && fileInputRef.current?.click()}
                  className={cn(
                    "w-28 h-28 rounded-2xl border-4 border-[#0A0C10] bg-[#151921] flex items-center justify-center relative shadow-2xl shrink-0 overflow-hidden transition-all duration-700 group-hover/avatar:scale-[1.02] group-hover/avatar:rotate-1",
                    isOwnProfile && "cursor-pointer"
                  )}
                >
                  {isEditing ? (
                    <img src={editData?.photo || profile.photo} alt={profile.name} className="w-full h-full object-cover transition-transform duration-700 group-hover/avatar:scale-110" />
                  ) : profile.photo ? (
                    <img src={profile.photo} alt={profile.name} className="w-full h-full object-cover transition-transform duration-700 group-hover/avatar:scale-110" />
                  ) : (
                    <User size={64} className="text-[#C8A84B]/40" />
                  )}
                  {profile.verified && (
                    <div className="absolute top-3 right-3 bg-[#0A0C10]/90 backdrop-blur-md rounded-2xl p-1.5 border border-[#C8A84B]/40 shadow-lg">
                      <ShieldCheck size={20} className="text-[#C8A84B]" />
                    </div>
                  )}
                  
                  {isOwnProfile && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity">
                      <Camera size={28} className="text-white" />
                    </div>
                  )}
                </div>
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              <div className="flex-1 min-w-0 pt-4 md:pt-0">
                <AnimatePresence mode="wait">
                  {isEditing && isOwnProfile ? (
                    <motion.div 
                      key="edit-form"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="space-y-6 w-full"
                    >
                      <div className="grid grid-cols-1 gap-6">
                        <div className="relative group/input">
                          <input 
                            type="text"
                            value={editData?.name || ''}
                            onChange={e => setEditData(prev => prev ? { ...prev, name: e.target.value } : null)}
                            className="peer w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-[#C8A84B]/30 focus:border-[#C8A84B]/50 transition-all placeholder-transparent"
                            placeholder={t("Атыңыз", "Ваше имя")}
                            id="name-input"
                          />
                          <label 
                            htmlFor="name-input"
                            className="absolute left-6 -top-2.5 px-2 bg-[#0A0C10] text-[10px] uppercase tracking-[0.2em] text-[#C8A84B] font-black transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-white/30 peer-placeholder-shown:top-5 peer-focus:-top-2.5 peer-focus:text-[10px] peer-focus:text-[#C8A84B]"
                          >
                            {t("Атыңыз", "Ваше имя")}
                          </label>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="relative group/input">
                          <input 
                            type="text"
                            value={editData?.clanName || ''}
                            onChange={e => setEditData(prev => prev ? { ...prev, clanName: e.target.value } : null)}
                            className="peer w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-[#C8A84B] font-black focus:outline-none focus:ring-2 focus:ring-[#C8A84B]/30 focus:border-[#C8A84B]/50 transition-all placeholder-transparent"
                            id="clan-input"
                          />
                          <label 
                            htmlFor="clan-input"
                            className="absolute left-6 -top-2.5 px-2 bg-[#0A0C10] text-[10px] uppercase tracking-[0.2em] text-[#C8A84B] font-black transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-white/30 peer-placeholder-shown:top-5 peer-focus:-top-2.5 peer-focus:text-[10px] peer-focus:text-[#C8A84B]"
                          >
                            {t("Руыңыз", "Ваш род")}
                          </label>
                        </div>
                        <div className="relative group/input">
                          <input 
                            type="text"
                            value={editData?.region || ''}
                            onChange={e => setEditData(prev => prev ? { ...prev, region: e.target.value } : null)}
                            className="peer w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-white/70 focus:outline-none focus:ring-2 focus:ring-[#C8A84B]/30 focus:border-[#C8A84B]/50 transition-all placeholder-transparent"
                            id="region-input"
                          />
                          <label 
                            htmlFor="region-input"
                            className="absolute left-6 -top-2.5 px-2 bg-[#0A0C10] text-[10px] uppercase tracking-[0.2em] text-[#C8A84B] font-black transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-white/30 peer-placeholder-shown:top-5 peer-focus:-top-2.5 peer-focus:text-[10px] peer-focus:text-[#C8A84B]"
                          >
                            {t("Өңіріңіз", "Ваш регион")}
                          </label>
                        </div>
                      </div>

                      <div className="flex gap-4 pt-4">
                        <button 
                          onClick={handleSaveProfile}
                          className="flex-1 py-4 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-black rounded-xl hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-xl shadow-[#C8A84B]/20 relative overflow-hidden group/save"
                        >
                          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-full group-hover/save:animate-shine" />
                          <Check size={18} />
                          {t("Сақтау", "Сохранить")}
                        </button>
                        <button 
                          onClick={() => setIsEditing(false)}
                          className="px-6 py-4 bg-white/5 text-white/60 font-black rounded-xl hover:bg-white/10 hover:text-white transition-all border border-white/10"
                        >
                          {t("Болдырмау", "Отмена")}
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="view-info"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <h1 className="text-2xl md:text-3xl font-serif font-black text-[#F0ECD8] tracking-tight bg-gradient-to-r from-[#F0ECD8] via-[#F0ECD8] to-[#C8A84B] bg-clip-text text-transparent text-glow leading-tight">
                        {profile.name}
                      </h1>
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="px-4 py-1.5 bg-white/[0.02] rounded-full border border-white/10 flex items-center gap-2.5 text-white/70 hover:bg-white/[0.05] transition-all cursor-default group/badge">
                          <span className="w-2.5 h-2.5 rounded-full animate-pulse shadow-[0_0_8px_rgba(200,168,75,0.5)]" style={{ backgroundColor: zhuz?.color || '#C8A84B' }} />
                          <span className="font-medium tracking-wide">
                            {zhuz ? (lang === 'kaz' ? zhuz.name_kaz : zhuz.name_rus) : t("Белгісіз жүз", "Неизвестный жуз")}
                          </span>
                        </div>
                        <div className="px-4 py-1.5 bg-[#C8A84B]/10 rounded-full border border-[#C8A84B]/30 text-[#C8A84B] font-black hover:bg-[#C8A84B]/20 transition-all cursor-default tracking-wide">
                          {tribe ? (lang === 'kaz' ? tribe.name_kaz : tribe.name_rus) : ''} {profile.clanName}
                        </div>
                        <div className="flex items-center gap-2 text-white/40 hover:text-white/60 transition-colors cursor-default font-medium">
                          <MapPin size={16} className="text-[#C8A84B]/60" />
                          {profile.region || t("Белгісіз өңір", "Неизвестный регион")}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {!isEditing && isOwnProfile && (
                <div className="flex flex-col gap-3 w-full md:w-auto">
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="p-4 bg-white/[0.02] text-white/40 rounded-[1.5rem] hover:bg-white/[0.05] hover:text-[#C8A84B] transition-all border border-white/10 group shadow-xl"
                    title={t("Өңдеу", "Редактировать")}
                  >
                    <Settings size={22} className="group-hover:rotate-90 transition-transform duration-700" />
                  </button>
                </div>
              )}

              {!isOwnProfile && (
                <div className="flex flex-col gap-3 w-full md:w-auto">
                  {isFollowing ? (
                    <button 
                      onClick={() => onUnfollow?.(profile.id)}
                      className="px-8 py-4 bg-white/5 text-white/60 font-black rounded-2xl hover:bg-white/10 hover:text-white transition-all border border-white/10 shadow-xl"
                    >
                      {t("Жазылудан бас тарту", "Отписаться")}
                    </button>
                  ) : (
                    <button 
                      onClick={() => onFollow?.(profile.id)}
                      className="px-8 py-4 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-black rounded-2xl hover:brightness-110 active:scale-[0.98] transition-all shadow-xl shadow-[#C8A84B]/20 relative overflow-hidden group/follow"
                    >
                      <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-full group-hover/follow:animate-shine" />
                      {t("Жазылу", "Подписаться")}
                    </button>
                  )}
                  {onMessage && (
                    <button 
                      onClick={() => onMessage(profile)}
                      className="px-8 py-4 bg-white/[0.03] text-white/50 font-black rounded-2xl hover:bg-white/[0.06] hover:text-[#C8A84B] transition-all border border-white/10 shadow-xl flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={18} />
                      {t("Хабарлама жіберу", "Написать")}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Quick Actions Card */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card rounded-3xl p-6 flex flex-col justify-between group relative overflow-hidden border-white/5"
        >
          {/* Animated Shine for Quick Actions */}
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />

          <div className="space-y-8 relative z-10">
            <h3 className="text-[10px] uppercase tracking-[0.4em] text-white/20 font-black">{t("Әрекеттер", "Действия")}</h3>
            <div className="space-y-4">
              {isOwnProfile && (
                <button 
                  onClick={handleFindRelatives}
                  className="w-full p-5 bg-[#C8A84B]/5 text-[#C8A84B] rounded-2xl hover:bg-[#C8A84B]/10 transition-all flex items-center justify-between group/btn border border-[#C8A84B]/20 shadow-lg shadow-[#C8A84B]/5"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#C8A84B]/10 rounded-xl group-hover/btn:scale-110 group-hover/btn:rotate-3 transition-all duration-500">
                      <Users size={20} />
                    </div>
                    <span className="font-black text-sm tracking-wide">{t("Туыстарды іздеу", "Найти родных")}</span>
                  </div>
                  <ChevronRight size={18} className="group-hover/btn:translate-x-1.5 transition-transform duration-500" />
                </button>
              )}

              <button 
                onClick={() => setShowPassport(true)}
                className="w-full p-5 bg-white/[0.02] text-white/80 rounded-2xl hover:bg-white/[0.05] transition-all flex items-center justify-between group/btn2 border border-white/10 shadow-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/5 rounded-xl group-hover/btn2:scale-110 group-hover/btn2:-rotate-3 transition-all duration-500">
                    <ShieldCheck size={20} />
                  </div>
                  <span className="font-black text-sm tracking-wide">{t("Ру Паспорты", "Ру Паспорт")}</span>
                </div>
                <ChevronRight size={18} className="group-hover/btn2:translate-x-1.5 transition-transform duration-500" />
              </button>
            </div>
          </div>

          {isOwnProfile && (
            <button 
              onClick={() => {
                localStorage.removeItem('user_profile');
                window.location.reload();
              }}
              className="w-full p-5 mt-8 bg-red-500/[0.03] text-red-500/60 rounded-2xl hover:bg-red-500/10 hover:text-red-500 transition-all flex items-center justify-center gap-3 font-black text-sm border border-red-500/10 group/logout"
            >
              <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
              {t("Шығу", "Выйти")}
            </button>
          )}
        </motion.div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative z-10">
        {[
          { label: t("Туыстар", "Родственники"), value: profile.relatives?.length || 0, icon: Users, color: 'from-blue-500/20', onClick: () => {} },
          { label: t("Жазылушылар", "Подписчики"), value: profile.followers?.length || 0, icon: Award, color: 'from-emerald-500/20', onClick: () => setShowFollowers(true) },
          { label: t("Жазылымдар", "Подписки"), value: profile.following?.length || 0, icon: ShieldCheck, color: 'from-[#C8A84B]/20', onClick: () => setShowFollowing(true) },
          { label: t("Рейтинг", "Рейтинг"), value: "Top 5%", icon: Award, color: 'from-purple-500/20', onClick: () => {} },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            onClick={stat.onClick}
            className={cn(
              "glass-card rounded-2xl p-5 flex flex-col items-center justify-center gap-2 hover:bg-white/[0.05] transition-all group overflow-hidden relative border-white/5 cursor-pointer",
              "before:absolute before:inset-0 before:bg-gradient-to-br before:to-transparent before:opacity-0 hover:before:opacity-100 before:transition-opacity",
              stat.color
            )}
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />
            <div className="p-2 bg-white/5 rounded-xl mb-1 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
              <stat.icon size={18} className="text-[#C8A84B]" />
            </div>
            <div className="text-2xl font-black text-[#F0ECD8] group-hover:text-[#C8A84B] transition-colors tracking-tight">{stat.value}</div>
            <div className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-black">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Jeti Ata Timeline */}
        <div className="lg:col-span-2 space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-3xl p-6 shadow-2xl border-white/5 relative overflow-hidden"
          >
            {/* Background Decorative Element */}
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#C8A84B]/5 rounded-full blur-3xl" />

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 relative z-10">
              <div className="space-y-1">
                <h2 className="text-2xl font-serif font-black text-[#C8A84B] tracking-tight">{t("Жеті Ата", "Семь предков")}</h2>
                <p className="text-[9px] text-white/20 uppercase tracking-[0.4em] font-black">{t("Сіздің тегіңіздің негізі", "Основа вашей родословной")}</p>
              </div>
              {isOwnProfile && (
                <button 
                  onClick={() => setIsEditingJetiAta(!isEditingJetiAta)}
                  className="px-6 py-3 bg-white/[0.02] text-white/40 hover:text-[#C8A84B] hover:bg-white/[0.05] rounded-2xl border border-white/10 transition-all flex items-center gap-3 text-xs font-black uppercase tracking-widest shadow-lg"
                >
                  {isEditingJetiAta ? <CloseIcon size={16} /> : <Edit3 size={16} />}
                  {isEditingJetiAta ? t("Болдырмау", "Отмена") : t("Өңдеу", "Редактировать")}
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {isEditingJetiAta ? (
                <motion.div 
                  key="jeti-ata-edit"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6 relative z-10"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {editJetiAtaData.map((ata, idx) => (
                      <div key={idx} className="relative group/item">
                        <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-[#C8A84B]/10 border border-[#C8A84B]/30 flex items-center justify-center text-[11px] font-black text-[#C8A84B] group-focus-within/item:scale-110 group-focus-within/item:bg-[#C8A84B] group-focus-within/item:text-black transition-all duration-500">
                          {idx + 1}
                        </div>
                        <div className="pl-16 pr-6 py-4 bg-white/[0.02] border border-white/10 rounded-2xl group-focus-within/item:border-[#C8A84B]/50 group-focus-within/item:bg-white/[0.05] transition-all duration-500">
                          <label className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-black block mb-1">
                            {JETI_ATA_LABELS[lang][idx]}
                          </label>
                          <input 
                            type="text"
                            value={ata.name}
                            onChange={e => {
                              const newData = [...editJetiAtaData];
                              newData[idx] = { ...ata, name: e.target.value };
                              setEditJetiAtaData(newData);
                            }}
                            className="w-full bg-transparent text-[#F0ECD8] font-black focus:outline-none text-base placeholder:text-white/10"
                            placeholder="..."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={handleSaveJetiAta}
                    className="w-full mt-8 py-5 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-black rounded-2xl hover:brightness-110 active:scale-[0.98] transition-all shadow-2xl shadow-[#C8A84B]/20 relative overflow-hidden group/save2"
                  >
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-full group-hover/save2:animate-shine" />
                    {t("Өзгерістерді сақтау", "Сохранить изменения")}
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="jeti-ata-view"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="relative space-y-10 z-10"
                >
                  {/* Modern Timeline Line */}
                  <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-[#C8A84B] via-[#C8A84B]/20 to-transparent" />
                  
                  {profile.jetiAta.map((ata, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1 }}
                      className="relative pl-16 group"
                    >
                      <div className="absolute left-0 top-1.5 w-10 h-10 rounded-2xl bg-[#0A0C10] border-2 border-[#C8A84B]/30 flex items-center justify-center text-[11px] font-black text-[#C8A84B] group-hover:scale-110 group-hover:border-[#C8A84B] group-hover:bg-[#C8A84B] group-hover:text-black transition-all duration-500 z-10 shadow-xl">
                        {idx + 1}
                      </div>
                      <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl group-hover:bg-white/[0.04] group-hover:border-white/10 transition-all duration-500 relative overflow-hidden">
                        {/* Subtle Shine on Hover */}
                        <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/[0.02] to-transparent -skew-x-12 -translate-x-full group-hover:animate-shine" />
                        
                        <div className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-black mb-1">
                          {JETI_ATA_LABELS[lang][idx]}
                        </div>
                        <div className="text-xl font-serif font-black text-[#F0ECD8] group-hover:text-[#C8A84B] transition-colors tracking-tight">
                          {ata.name || <span className="text-white/5 italic font-normal text-base">{t("Белгісіз", "Неизвестно")}</span>}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Right Column: Badges & Info */}
        <div className="space-y-8">
          {/* Badges Bento */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card rounded-3xl p-6 shadow-2xl border-white/5"
          >
            <h3 className="text-[9px] uppercase tracking-[0.4em] text-white/20 font-black mb-6 flex items-center gap-3">
              <Award size={14} className="text-[#C8A84B]" />
              {t("Төсбелгілер", "Значки")}
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {badges.length > 0 ? (
                badges.map((badge, idx) => (
                  <div key={idx} className="p-4 bg-white/[0.02] border border-white/10 rounded-2xl flex flex-col items-center text-center gap-3 group hover:bg-[#C8A84B]/5 hover:border-[#C8A84B]/30 transition-all duration-500 shadow-lg">
                    <div className="w-12 h-12 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center border border-[#C8A84B]/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-inner">
                      {badge === 'Расталған' ? <ShieldCheck size={24} className="text-[#C8A84B]" /> : <Award size={24} className="text-[#C8A84B]" />}
                    </div>
                    <span className="text-[9px] font-black text-white/40 group-hover:text-[#C8A84B] uppercase tracking-[0.2em] leading-tight transition-colors">{badge}</span>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-8">
                  <Award size={32} className="mx-auto mb-3 text-white/5" />
                  <p className="text-[9px] text-white/20 uppercase font-black tracking-[0.3em]">{t("Төсбелгілер жоқ", "Значков пока нет")}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Info Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-[#C8A84B]/10 via-[#C8A84B]/5 to-transparent border border-[#C8A84B]/20 rounded-3xl p-6 relative overflow-hidden group shadow-2xl"
          >
            <div className="absolute -right-16 -bottom-16 opacity-5 group-hover:scale-110 group-hover:-rotate-12 transition-transform duration-1000">
              <TreePine size={240} />
            </div>
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#C8A84B]/20 rounded-xl">
                  <TreePine size={18} className="text-[#C8A84B]" />
                </div>
                <h3 className="text-xl font-serif font-black text-[#C8A84B] tracking-tight">{t("Шежіре мәртебесі", "Статус Шежире")}</h3>
              </div>
              <p className="text-sm text-white/50 leading-relaxed font-medium">
                {t("Сіздің родословнаяңыз 85% толтырылған. Толық мәртебе алу үшін туыстарыңызды қосыңыз.", "Ваша родословная заполнена на 85%. Для получения полного статуса добавьте родственников.")}
              </p>
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black text-[#C8A84B] uppercase tracking-widest">Progress</span>
                  <span className="text-lg font-black text-[#F0ECD8]">85%</span>
                </div>
                <div className="h-3 w-full bg-black/40 rounded-full overflow-hidden border border-white/5 p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '85%' }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] rounded-full shadow-[0_0_15px_rgba(200,168,75,0.4)]"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Relatives Modal */}
      <AnimatePresence>
        {showRelatives && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A0C10]/95 flex items-center justify-center p-4 backdrop-blur-md"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="max-w-xl w-full bg-[#151921] border border-white/10 rounded-2xl p-6 relative shadow-2xl overflow-hidden"
            >
              {/* Background Glow */}
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#C8A84B]/10 rounded-full blur-3xl" />
              
              <button 
                onClick={() => setShowRelatives(false)}
                className="absolute top-8 right-8 text-white/20 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl z-20"
              >
                <CloseIcon size={20} />
              </button>
              
              <div className="relative z-10">
                <h2 className="text-2xl font-serif font-black text-[#C8A84B] mb-2 tracking-tight">
                  {t("Туыстарды іздеу", "Поиск родственников")}
                </h2>
                <p className="text-xs text-white/40 mb-6 leading-relaxed max-w-md">
                  {t("Жеті атаңызға негізделген алгоритм сіздің туыстарыңызды іздеуде...", "Алгоритм на основе ваших Жеті Ата ищет ваших родственников...")}
                </p>
                
                <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 scrollbar-hide">
                  {foundRelatives.length > 0 ? (
                    foundRelatives.map((match, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex items-center justify-between group hover:bg-white/[0.05] transition-all duration-300"
                      >
                        <div className="flex items-center gap-5 cursor-pointer" onClick={() => onViewProfile?.(match.user)}>
                          <div className="relative">
                            <div className="absolute -inset-1 bg-[#C8A84B]/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center overflow-hidden border border-white/10 relative group-hover:scale-105 transition-transform duration-500">
                              {match.user.photo ? (
                                <img src={match.user.photo} alt={match.user.name} className="w-full h-full object-cover" />
                              ) : (
                                <User size={28} className="text-white/20" />
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="font-black text-[#F0ECD8] text-lg tracking-tight group-hover:text-[#C8A84B] transition-colors">{match.user.name}</div>
                            <div className="text-[10px] text-[#C8A84B] uppercase tracking-widest font-black mt-1 flex items-center gap-2">
                              <span className="w-1 h-1 rounded-full bg-[#C8A84B]" />
                              {t("Сәйкестік", "Совпадение")}: <span className="text-white/60">{JETI_ATA_LABELS[lang][match.matchLevel]}</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleAddRelative(match.user.id)}
                          disabled={profile.relatives?.includes(match.user.id)}
                          className={cn(
                            "px-6 py-3 text-xs font-black rounded-xl transition-all uppercase tracking-widest relative overflow-hidden group/add",
                            profile.relatives?.includes(match.user.id)
                              ? "bg-white/5 text-white/20 cursor-not-allowed"
                              : "bg-[#C8A84B] text-black hover:scale-105 hover:brightness-110 shadow-lg shadow-[#C8A84B]/10"
                          )}
                        >
                          {!profile.relatives?.includes(match.user.id) && (
                            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-full group-hover/add:animate-shine" />
                          )}
                          {profile.relatives?.includes(match.user.id) ? t("Қосылды", "Добавлен") : t("Қосу", "Добавить")}
                        </button>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center py-16 bg-white/[0.01] rounded-[2.5rem] border-2 border-dashed border-white/5">
                      <Users size={48} className="mx-auto mb-4 text-white/5" />
                      <p className="text-xs text-white/20 uppercase font-black tracking-[0.3em] max-w-[200px] mx-auto leading-loose">
                        {t("Әзірше туыстар табылмады. Шежіреңізді толықтырыңыз.", "Пока родственники не найдены. Дополните ваше шежире.")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Passport Modal */}
      <AnimatePresence>
        {showPassport && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A0C10]/95 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              exit={{ opacity: 0, scale: 0.9, rotateY: 10 }}
              className="max-w-md w-full my-8 relative perspective-1000"
            >
              <button 
                onClick={() => setShowPassport(false)}
                className="absolute -top-16 right-0 text-white/40 hover:text-[#C8A84B] flex items-center gap-2 font-black text-[10px] uppercase tracking-[0.3em] transition-colors"
              >
                <CloseIcon size={16} />
                {t("Жабу", "Закрыть")}
              </button>
              
              {/* The Passport Card to be exported */}
              <div 
                ref={passportRef}
                className="bg-[#151921] border border-[#C8A84B]/30 rounded-2xl p-6 relative overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8),0_0_50px_rgba(200,168,75,0.1)] group/passport"
              >
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-5 mix-blend-overlay scale-150" />
                
                {/* Decorative Corner */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#C8A84B]/10 rounded-full blur-3xl group-hover/passport:scale-150 transition-transform duration-1000" />
                
                <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                  <div className="relative">
                    <div className="absolute -inset-4 bg-[#C8A84B]/20 rounded-full blur-xl animate-pulse" />
                    <ShieldCheck size={48} className="text-[#C8A84B] relative" />
                  </div>
                  
                  <div>
                    <h2 className="text-2xl font-serif font-black text-[#F0ECD8] mb-1 tracking-tight">{profile.name}</h2>
                    <div className="text-[#C8A84B] tracking-[0.4em] uppercase text-[9px] font-black opacity-60">
                      {t("Ру Паспорты", "Ру Паспорт")}
                    </div>
                  </div>

                  <div className="w-full h-px bg-gradient-to-r from-transparent via-[#C8A84B]/30 to-transparent" />

                  <div className="w-full space-y-4 text-left">
                    <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5 shadow-inner">
                      <div className="text-[8px] uppercase tracking-[0.3em] text-white/30 font-black mb-1">{t("Жүз", "Жуз")}</div>
                      <div className="font-serif text-lg text-[#F0ECD8] font-black">{zhuz ? (lang === 'kaz' ? zhuz.name_kaz : zhuz.name_rus) : '-'}</div>
                    </div>
                    <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5 shadow-inner">
                      <div className="text-[8px] uppercase tracking-[0.3em] text-white/30 font-black mb-1">{t("Тайпа", "Племя")}</div>
                      <div className="font-serif text-lg text-[#F0ECD8] font-black">{tribe ? (lang === 'kaz' ? tribe.name_kaz : tribe.name_rus) : '-'}</div>
                    </div>
                    <div className="bg-[#C8A84B]/10 rounded-xl p-5 border border-[#C8A84B]/30 shadow-lg">
                      <div className="text-[8px] uppercase tracking-[0.3em] text-[#C8A84B] font-black mb-1">{t("Ру", "Род")}</div>
                      <div className="font-serif text-2xl text-[#C8A84B] font-black tracking-tight">{profile.clanName || '-'}</div>
                    </div>
                  </div>

                  {tribe?.uran && (
                    <div className="w-full text-center pt-1">
                      <div className="text-[8px] uppercase tracking-[0.3em] text-white/20 font-black mb-1">{t("Ұран", "Уран")}</div>
                      <div className="font-serif italic text-xl text-[#F0ECD8] font-black opacity-80">"{tribe.uran}"</div>
                    </div>
                  )}
                  
                  <div className="w-full pt-8 flex justify-between items-end border-t border-white/5 mt-4">
                    <div className="text-left space-y-1">
                      <div className="text-[9px] text-white/20 font-black uppercase tracking-widest">ID: {profile.id.toUpperCase()}</div>
                      <div className="text-[9px] text-[#C8A84B] font-black tracking-[0.2em]">AI SHEJIRE • 2024</div>
                    </div>
                    <div className="relative group/qr">
                      <div className="absolute -inset-2 bg-white/10 rounded-xl blur opacity-0 group-hover/qr:opacity-100 transition-opacity" />
                      <div className="w-20 h-20 bg-white p-2 rounded-xl relative shadow-2xl">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://shejire.app/p/${profile.id}&color=151921`} 
                          alt="QR" 
                          className="w-full h-full opacity-90" 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button 
                onClick={downloadPassport}
                className="w-full mt-8 py-5 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black rounded-[1.5rem] hover:scale-[1.02] active:scale-[0.98] transition-all font-black flex items-center justify-center gap-3 shadow-2xl shadow-[#C8A84B]/20 relative overflow-hidden group/dl"
              >
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-full group-hover/dl:animate-shine" />
                <Download size={20} />
                {t("Жүктеп алу (PNG)", "Скачать (PNG)")}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserListModal({ title, userIds, onClose, onViewProfile, t }: { 
  title: string, 
  userIds: string[], 
  onClose: () => void, 
  onViewProfile?: (profile: UserProfile) => void,
  t: any
}) {
  const [users, setUsers] = React.useState<UserProfile[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchUsers = async () => {
      const fetched: UserProfile[] = [];
      for (const id of userIds) {
        try {
          const snap = await getDoc(doc(db, 'users', id));
          if (snap.exists()) {
            fetched.push(snap.data() as UserProfile);
          }
        } catch (err) {
          console.error("Error fetching user:", err);
        }
      }
      setUsers(fetched);
      setLoading(false);
    };
    fetchUsers();
  }, [userIds]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-md bg-[#151921] border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-xl font-serif font-bold text-[#C8A84B]">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
            <CloseIcon size={20} className="text-white/40" />
          </button>
        </div>
        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2 scrollbar-hide">
          {loading ? (
            <div className="text-center py-8 text-white/20">{t("Жүктелуде...", "Загрузка...")}</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-white/20">{t("Тізім бос", "Список пуст")}</div>
          ) : (
            users.map(user => (
              <button
                key={user.id}
                onClick={() => {
                  onViewProfile?.(user);
                  onClose();
                }}
                className="w-full p-3 flex items-center gap-4 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-2xl transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center shrink-0 overflow-hidden border border-[#C8A84B]/20 group-hover:scale-105 transition-transform">
                  {user.photo ? (
                    <img src={user.photo} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User size={24} className="text-[#C8A84B]/40" />
                  )}
                </div>
                <div className="text-left">
                  <div className="font-bold text-white group-hover:text-[#C8A84B] transition-colors">{user.name}</div>
                  <div className="text-[10px] text-white/40 uppercase tracking-widest">{user.clanName}</div>
                </div>
                <ChevronRight size={16} className="ml-auto text-white/20 group-hover:text-[#C8A84B] transition-colors" />
              </button>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
