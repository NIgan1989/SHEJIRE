import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Search, 
  User, 
  MapPin, 
  ShieldCheck, 
  MessageCircle,
  UserPlus,
  UserCheck,
  Filter
} from 'lucide-react';
import { Language, UserProfile } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { SHEJIRE_DB } from '../constants';
import { DEMO_USERS } from '../utils/mockData';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface PeopleSectionProps {
  lang: Language;
  t: (kaz: string, rus: string) => string;
  userProfile: UserProfile | null;
  onViewProfile?: (profile: UserProfile) => void;
  onFollow?: (id: string) => void;
  onUnfollow?: (id: string) => void;
  onMessage?: (profile: UserProfile) => void;
}

export default function PeopleSection({ 
  lang, 
  t, 
  userProfile,
  onViewProfile,
  onFollow,
  onUnfollow,
  onMessage
}: PeopleSectionProps) {
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterZhuz, setFilterZhuz] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const path = 'users';
        const q = query(collection(db, path), orderBy('name'), limit(100));
        const snapshot = await getDocs(q);
        const users: UserProfile[] = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        } as UserProfile));
        
        // Merge with demo users for a richer experience
        const allPeople = [...users];
        DEMO_USERS.forEach(demo => {
          if (!allPeople.find(u => u.id === demo.id)) {
            allPeople.push(demo);
          }
        });
        
        setPeople(allPeople);
      } catch (error) {
        // Fallback to demo users
        setPeople(DEMO_USERS);
      } finally {
        setLoading(false);
      }
    };

    fetchPeople();
  }, []);

  const filteredPeople = people.filter(person => {
    if (person.id === userProfile?.id) return false;
    
    const matchesSearch = !searchQuery || 
      person.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      person.clanName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      person.region?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesZhuz = filterZhuz === 'all' || person.zhuzId === filterZhuz;
    
    return matchesSearch && matchesZhuz;
  });

  const getZhuzColor = (zhuzId: string) => {
    const zhuz = SHEJIRE_DB.find(z => z.id === zhuzId);
    return zhuz?.color || '#C8A84B';
  };

  const getZhuzName = (zhuzId: string) => {
    const zhuz = SHEJIRE_DB.find(z => z.id === zhuzId);
    if (!zhuz) return '';
    return lang === 'kaz' ? zhuz.name_kaz : zhuz.name_rus;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-serif font-bold text-[#F0ECD8] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center border border-[#C8A84B]/20">
              <Users size={20} className="text-[#C8A84B]" />
            </div>
            {t("Қауымдастық", "Сообщество")}
          </h2>
          <p className="text-white/30 text-sm">
            {t("Өз руыңыздың адамдарын тауып, байланысыңыз", "Найдите людей из своего рода и свяжитесь с ними")}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/15" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Адам іздеу... (есімі, руы, өңірі)", "Поиск людей... (имя, род, регион)")}
            className="w-full pl-12 pr-6 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-sm focus:outline-none focus:border-[#C8A84B]/40 placeholder:text-white/15 transition-all"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            "px-5 py-3.5 rounded-2xl border text-sm font-bold flex items-center gap-2 transition-all",
            showFilters 
              ? "bg-[#C8A84B]/10 border-[#C8A84B]/30 text-[#C8A84B]" 
              : "bg-white/[0.03] border-white/10 text-white/40 hover:text-white/60"
          )}
        >
          <Filter size={16} />
          {t("Сүзгі", "Фильтр")}
        </button>
      </div>

      {/* Filter Options */}
      {showFilters && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="flex flex-wrap gap-2"
        >
          <button
            onClick={() => setFilterZhuz('all')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
              filterZhuz === 'all' 
                ? "bg-[#C8A84B] text-black border-[#C8A84B]" 
                : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
            )}
          >
            {t("Барлығы", "Все")}
          </button>
          {SHEJIRE_DB.map(z => (
            <button
              key={z.id}
              onClick={() => setFilterZhuz(z.id)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                filterZhuz === z.id
                  ? "text-black border-transparent"
                  : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
              )}
              style={filterZhuz === z.id ? { backgroundColor: z.color } : undefined}
            >
              {lang === 'kaz' ? z.name_kaz : z.name_rus}
            </button>
          ))}
        </motion.div>
      )}

      {/* People Grid */}
      {loading ? (
        <div className="text-center py-20 text-white/20">
          <div className="animate-spin w-8 h-8 border-2 border-[#C8A84B] border-t-transparent rounded-full mx-auto mb-4" />
          {t("Жүктелуде...", "Загрузка...")}
        </div>
      ) : filteredPeople.length === 0 ? (
        <div className="text-center py-20 bg-white/[0.02] border border-white/5 rounded-3xl">
          <Users size={48} className="mx-auto mb-4 text-white/5" />
          <p className="text-white/20 text-sm">
            {t("Ешкім табылмады", "Никто не найден")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPeople.map((person, idx) => {
            const isFollowing = userProfile?.following?.includes(person.id);
            const isSameClan = userProfile?.clanName && person.clanName && 
              userProfile.clanName.toLowerCase() === person.clanName.toLowerCase();

            return (
              <motion.div
                key={person.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-5 space-y-4 group hover:bg-white/[0.05] hover:border-white/15 transition-all relative overflow-hidden"
              >
                {/* Clan match indicator */}
                {isSameClan && (
                  <div className="absolute top-0 right-0 px-3 py-1 bg-[#C8A84B]/15 text-[#C8A84B] text-[8px] font-black uppercase tracking-widest rounded-bl-xl border-l border-b border-[#C8A84B]/20">
                    {t("Руластар", "Сородич")}
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <div 
                    onClick={() => onViewProfile?.(person)}
                    className="w-14 h-14 rounded-xl bg-white/5 flex items-center justify-center overflow-hidden border border-white/10 shrink-0 cursor-pointer group-hover:scale-105 transition-transform"
                  >
                    {person.photo ? (
                      <img src={person.photo} alt={person.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={26} className="text-white/20" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div 
                      className="flex items-center gap-1.5 cursor-pointer"
                      onClick={() => onViewProfile?.(person)}
                    >
                      <span className="font-bold text-[#F0ECD8] truncate hover:text-[#C8A84B] transition-colors">{person.name}</span>
                      {person.verified && <ShieldCheck size={14} className="text-[#C8A84B] shrink-0" />}
                    </div>
                    {person.clanName && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <span 
                          className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: getZhuzColor(person.zhuzId) }}
                        />
                        <span className="text-[10px] text-[#C8A84B] font-bold uppercase tracking-widest truncate">
                          {person.clanName}
                        </span>
                        {person.zhuzId && (
                          <span className="text-[9px] text-white/20 truncate">
                            · {getZhuzName(person.zhuzId)}
                          </span>
                        )}
                      </div>
                    )}
                    {person.region && (
                      <div className="flex items-center gap-1 mt-1 text-white/25">
                        <MapPin size={10} />
                        <span className="text-[10px] truncate">{person.region}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Badges */}
                {person.badges && person.badges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {person.badges.slice(0, 3).map((badge, i) => (
                      <span 
                        key={i} 
                        className="px-2 py-0.5 bg-white/5 border border-white/5 rounded-md text-[9px] text-white/40 font-bold"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                {userProfile && (
                  <div className="flex gap-2 pt-2 border-t border-white/5">
                    <button
                      onClick={() => {
                        if (isFollowing) {
                          onUnfollow?.(person.id);
                        } else {
                          onFollow?.(person.id);
                        }
                      }}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all border",
                        isFollowing 
                          ? "bg-white/5 border-white/10 text-white/40 hover:border-red-500/30 hover:text-red-400" 
                          : "bg-[#C8A84B]/10 border-[#C8A84B]/20 text-[#C8A84B] hover:bg-[#C8A84B]/20"
                      )}
                    >
                      {isFollowing ? <UserCheck size={13} /> : <UserPlus size={13} />}
                      {isFollowing ? t("Жазылдым", "Подписан") : t("Жазылу", "Подписаться")}
                    </button>
                    <button
                      onClick={() => onMessage?.(person)}
                      className="py-2 px-4 rounded-xl text-xs font-bold bg-white/5 border border-white/10 text-white/40 hover:text-[#C8A84B] hover:border-[#C8A84B]/20 transition-all flex items-center gap-1.5"
                    >
                      <MessageCircle size={13} />
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
