import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Plus, 
  Star, 
  ChevronRight,
  X,
  Clock,
  Sparkles
} from 'lucide-react';
import { Language, CulturalEvent, UserProfile } from '../types';
import { db, collection, addDoc, onSnapshot, query, orderBy, updateDoc, doc, arrayUnion, arrayRemove } from '../firebase';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Cultural events calendar
const CULTURAL_EVENTS: Omit<CulturalEvent, 'id'>[] = [
  {
    title: "Наурыз Мейрамы",
    titleKaz: "Наурыз Мейрамы",
    description: "Праздник весеннего равноденствия — самый важный праздник тюркских народов. День обновления природы и начала нового года.",
    descriptionKaz: "Жаңа жылдың басталуын, табиғаттың оянуын білдіретін мейрам. Қазақ халқының ең маңызды мерекесі.",
    date: new Date(2026, 2, 22).getTime(),
    endDate: new Date(2026, 2, 22).getTime(),
    type: 'holiday',
    location: 'Бүкіл Қазақстан',
    imageUrl: 'https://picsum.photos/seed/nauryz/800/400',
    attendees: []
  },
  {
    title: "День единства народа Казахстана",
    titleKaz: "Қазақстан халқының бірлігі күні",
    description: "Праздник, символизирующий единство всех народов, проживающих в Казахстане.",
    descriptionKaz: "Қазақстанда тұратын барлық халықтардың бірлігін білдіретін мереке.",
    date: new Date(2026, 4, 1).getTime(),
    type: 'holiday',
    location: 'Бүкіл Қазақстан',
    attendees: []
  },
  {
    title: "Курбан Айт",
    titleKaz: "Құрбан Айт",
    description: "Один из главных мусульманских праздников. День жертвоприношения и благодарности.",
    descriptionKaz: "Ислам дінінің ең маңызды мерекелерінің бірі. Құрбандық шалу және Аллаһға шүкіршілік күні.",
    date: new Date(2026, 5, 7).getTime(),
    type: 'holiday',
    location: 'Бүкіл Қазақстан',
    attendees: []
  },
  {
    title: "День Конституции",
    titleKaz: "Конституция күні",
    description: "День принятия Конституции Республики Казахстан.",
    descriptionKaz: "Қазақстан Республикасы Конституциясының қабылданған күні.",
    date: new Date(2026, 7, 30).getTime(),
    type: 'holiday',
    location: 'Бүкіл Қазақстан',
    attendees: []
  },
  {
    title: "День Независимости",
    titleKaz: "Тәуелсіздік күні",
    description: "Главный государственный праздник — день обретения независимости Казахстана.",
    descriptionKaz: "Қазақстанның тәуелсіздік алған күні — ең басты мемлекеттік мереке.",
    date: new Date(2026, 11, 16).getTime(),
    type: 'holiday',
    location: 'Бүкіл Қазақстан',
    attendees: []
  },
];

interface EventsSectionProps {
  lang: Language;
  t: (kaz: string, rus: string) => string;
  userProfile: UserProfile | null;
}

export default function EventsSection({ lang, t, userProfile }: EventsSectionProps) {
  const [events, setEvents] = useState<CulturalEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CulturalEvent | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');

  // New event form state
  const [newEvent, setNewEvent] = useState({
    title: '',
    titleKaz: '',
    description: '',
    descriptionKaz: '',
    date: '',
    type: 'gathering' as CulturalEvent['type'],
    location: ''
  });

  // Load events from database
  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedEvents = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as CulturalEvent));
      setEvents(fetchedEvents);
    });
    return () => unsubscribe();
  }, []);

  // Combine DB events with cultural calendar
  const allEvents = [
    ...CULTURAL_EVENTS.map((e, i) => ({ ...e, id: `cultural-${i}` })),
    ...events
  ].sort((a, b) => a.date - b.date);

  const filteredEvents = allEvents.filter(e => 
    filterType === 'all' || e.type === filterType
  );

  // Upcoming events (next 30 days)
  const now = Date.now();
  const thirtyDaysFromNow = now + 30 * 24 * 60 * 60 * 1000;
  const upcomingEvents = allEvents.filter(e => e.date >= now && e.date <= thirtyDaysFromNow);

  const handleCreateEvent = async () => {
    if (!newEvent.title.trim() || !newEvent.date || !userProfile) return;

    const eventData: Omit<CulturalEvent, 'id'> = {
      title: newEvent.title,
      titleKaz: newEvent.titleKaz || newEvent.title,
      description: newEvent.description,
      descriptionKaz: newEvent.descriptionKaz || newEvent.description,
      date: new Date(newEvent.date).getTime(),
      type: newEvent.type,
      location: newEvent.location,
      createdBy: userProfile.id,
      attendees: [userProfile.id]
    };

    try {
      await addDoc(collection(db, 'events'), eventData);
      setShowCreateModal(false);
      setNewEvent({ title: '', titleKaz: '', description: '', descriptionKaz: '', date: '', type: 'gathering', location: '' });
    } catch (error) {
      console.error("Error creating event:", error);
    }
  };

  const handleAttend = async (eventId: string) => {
    if (!userProfile || eventId.startsWith('cultural-')) return;
    try {
      await updateDoc(doc(db, 'events', eventId), {
        attendees: arrayUnion(userProfile.id)
      });
    } catch (error) {
      console.error("Error attending event:", error);
    }
  };

  const handleUnattend = async (eventId: string) => {
    if (!userProfile || eventId.startsWith('cultural-')) return;
    try {
      await updateDoc(doc(db, 'events', eventId), {
        attendees: arrayRemove(userProfile.id)
      });
    } catch (error) {
      console.error("Error unattending event:", error);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const months = lang === 'kaz' 
      ? ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан']
      : ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case 'holiday': return t("Мереке", "Праздник");
      case 'gathering': return t("Жиын", "Собрание");
      case 'memorial': return t("Еске алу", "Поминовение");
      case 'cultural': return t("Мәдениет", "Культура");
      default: return "";
    }
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'holiday': return '#C8A84B';
      case 'gathering': return '#60A5FA';
      case 'memorial': return '#A78BFA';
      case 'cultural': return '#34D399';
      default: return '#C8A84B';
    }
  };

  const getDaysUntil = (timestamp: number) => {
    const days = Math.ceil((timestamp - now) / (24 * 60 * 60 * 1000));
    if (days < 0) return t("Өтіп кетті", "Прошло");
    if (days === 0) return t("Бүгін!", "Сегодня!");
    if (days === 1) return t("Ертең", "Завтра");
    return `${days} ${t("күн", "дней")}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 py-6 space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-serif font-bold text-[#F0ECD8] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C8A84B]/10 flex items-center justify-center border border-[#C8A84B]/20">
              <Calendar size={20} className="text-[#C8A84B]" />
            </div>
            {t("Іс-шаралар", "Мероприятия")}
          </h2>
          <p className="text-white/40 text-sm">
            {t("Мәдени іс-шаралар мен мерекелер күнтізбесі", "Календарь культурных мероприятий и праздников")}
          </p>
        </div>
        {userProfile && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-bold rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-[#C8A84B]/20"
          >
            <Plus size={18} />
            {t("Іс-шара құру", "Создать мероприятие")}
          </button>
        )}
      </div>

      {/* Upcoming Events Highlight */}
      {upcomingEvents.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-[#C8A84B] flex items-center gap-2">
            <Sparkles size={14} />
            {t("Жақында", "Скоро")}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingEvents.slice(0, 3).map((event) => (
              <motion.div
                key={event.id}
                whileHover={{ scale: 1.02 }}
                onClick={() => setSelectedEvent(event)}
                className="relative p-5 rounded-2xl bg-gradient-to-br from-[#C8A84B]/10 to-transparent border border-[#C8A84B]/20 cursor-pointer group overflow-hidden"
              >
                <div className="absolute top-0 right-0 px-3 py-1.5 bg-[#C8A84B] text-black text-[9px] font-black uppercase tracking-widest rounded-bl-xl">
                  {getDaysUntil(event.date)}
                </div>
                <div className="space-y-3 pt-4">
                  <h4 className="font-bold text-[#F0ECD8] text-base">
                    {lang === 'kaz' ? event.titleKaz : event.title}
                  </h4>
                  <div className="flex items-center gap-2 text-white/40 text-xs">
                    <Calendar size={12} />
                    <span>{formatDate(event.date)}</span>
                  </div>
                  {event.location && (
                    <div className="flex items-center gap-2 text-white/40 text-xs">
                      <MapPin size={12} />
                      <span>{event.location}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {['all', 'holiday', 'gathering', 'memorial', 'cultural'].map((type) => (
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
            {type === 'all' ? t("Барлығы", "Все") : getEventTypeLabel(type)}
          </button>
        ))}
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {filteredEvents.map((event, idx) => {
          const isPast = event.date < now;
          const isAttending = event.attendees?.includes(userProfile?.id || '');
          const color = getEventTypeColor(event.type);

          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className={cn(
                "p-6 rounded-2xl border transition-all cursor-pointer group",
                isPast 
                  ? "bg-white/[0.02] border-white/5 opacity-60" 
                  : "bg-white/[0.03] border-white/10 hover:border-white/20 hover:bg-white/[0.05]"
              )}
              onClick={() => setSelectedEvent(event)}
            >
              <div className="flex flex-col md:flex-row gap-6">
                {/* Date Badge */}
                <div className="flex md:flex-col items-center md:items-center gap-3 md:gap-1 shrink-0">
                  <div className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center" style={{ backgroundColor: color + '15' }}>
                    <span className="text-lg font-black" style={{ color }}>{new Date(event.date).getDate()}</span>
                    <span className="text-[8px] uppercase tracking-widest font-bold" style={{ color: color + '99' }}>
                      {new Date(event.date).toLocaleString(lang === 'kaz' ? 'kk-KZ' : 'ru-RU', { month: 'short' })}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span 
                        className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md mb-2 inline-block"
                        style={{ backgroundColor: color + '20', color }}
                      >
                        {getEventTypeLabel(event.type)}
                      </span>
                      <h3 className="text-lg font-bold text-[#F0ECD8]">
                        {lang === 'kaz' ? event.titleKaz : event.title}
                      </h3>
                    </div>
                    <ChevronRight size={18} className="text-white/20 group-hover:text-white/40 transition-colors shrink-0 mt-2" />
                  </div>
                  <p className="text-sm text-white/40 line-clamp-2">
                    {lang === 'kaz' ? event.descriptionKaz : event.description}
                  </p>
                  <div className="flex items-center gap-4 pt-2">
                    {event.location && (
                      <div className="flex items-center gap-1.5 text-white/30 text-xs">
                        <MapPin size={12} />
                        <span>{event.location}</span>
                      </div>
                    )}
                    {event.attendees && event.attendees.length > 0 && (
                      <div className="flex items-center gap-1.5 text-white/30 text-xs">
                        <Users size={12} />
                        <span>{event.attendees.length} {t("қатысушы", "участников")}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-[#151921] border border-white/10 rounded-3xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Image / Color Bar */}
              <div 
                className="h-32 relative"
                style={{ background: `linear-gradient(135deg, ${getEventTypeColor(selectedEvent.type)}33, ${getEventTypeColor(selectedEvent.type)}11)` }}
              >
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10" />
                <button 
                  onClick={() => setSelectedEvent(null)}
                  className="absolute top-4 right-4 p-2 bg-black/40 backdrop-blur-xl rounded-full text-white/60 hover:text-white"
                >
                  <X size={18} />
                </button>
                <div className="absolute bottom-4 left-6">
                  <span 
                    className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-md"
                    style={{ backgroundColor: getEventTypeColor(selectedEvent.type), color: '#000' }}
                  >
                    {getEventTypeLabel(selectedEvent.type)}
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <h3 className="text-2xl font-serif font-bold text-[#F0ECD8]">
                    {lang === 'kaz' ? selectedEvent.titleKaz : selectedEvent.title}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-white/50 text-sm">
                    <Calendar size={16} className="text-[#C8A84B]" />
                    <span>{formatDate(selectedEvent.date)}</span>
                  </div>
                  {selectedEvent.location && (
                    <div className="flex items-center gap-2 text-white/50 text-sm">
                      <MapPin size={16} className="text-[#C8A84B]" />
                      <span>{selectedEvent.location}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-white/50 text-sm">
                    <Clock size={16} className="text-[#C8A84B]" />
                    <span>{getDaysUntil(selectedEvent.date)}</span>
                  </div>
                </div>

                <p className="text-white/60 leading-relaxed">
                  {lang === 'kaz' ? selectedEvent.descriptionKaz : selectedEvent.description}
                </p>

                {/* Attend Button */}
                {userProfile && !selectedEvent.id.startsWith('cultural-') && (
                  <div className="pt-4 border-t border-white/5">
                    {selectedEvent.attendees?.includes(userProfile.id) ? (
                      <button
                        onClick={() => handleUnattend(selectedEvent.id)}
                        className="w-full py-3 bg-white/5 border border-white/10 text-white/60 font-bold rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                      >
                        <Star size={16} className="text-[#C8A84B]" />
                        {t("Қатысасыз ✓", "Вы участвуете ✓")}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAttend(selectedEvent.id)}
                        className="w-full py-3 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <Star size={16} />
                        {t("Қатысу", "Участвовать")}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Event Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-[#151921] border border-white/10 rounded-3xl overflow-hidden max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#F0ECD8]">
                    {t("Іс-шара құру", "Создать мероприятие")}
                  </h3>
                  <button 
                    onClick={() => setShowCreateModal(false)}
                    className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/5"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                      {t("Атауы (орысша)", "Название")}
                    </label>
                    <input
                      type="text"
                      value={newEvent.title}
                      onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B]"
                      placeholder={t("Мысалы: Ру жиыны", "Например: Собрание рода")}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                      {t("Атауы (қазақша)", "Название (казахский)")}
                    </label>
                    <input
                      type="text"
                      value={newEvent.titleKaz}
                      onChange={(e) => setNewEvent({ ...newEvent, titleKaz: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                      {t("Сипаттама", "Описание")}
                    </label>
                    <textarea
                      value={newEvent.description}
                      onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B] resize-none"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                        {t("Күні", "Дата")}
                      </label>
                      <input
                        type="date"
                        value={newEvent.date}
                        onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B]"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                        {t("Түрі", "Тип")}
                      </label>
                      <select
                        value={newEvent.type}
                        onChange={(e) => setNewEvent({ ...newEvent, type: e.target.value as CulturalEvent['type'] })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B]"
                      >
                        <option value="gathering">{t("Жиын", "Собрание")}</option>
                        <option value="cultural">{t("Мәдениет", "Культура")}</option>
                        <option value="memorial">{t("Еске алу", "Поминовение")}</option>
                        <option value="holiday">{t("Мереке", "Праздник")}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/40 font-bold uppercase tracking-widest mb-2 block">
                      {t("Орны", "Место")}
                    </label>
                    <input
                      type="text"
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#C8A84B]"
                      placeholder={t("Мысалы: Алматы қ.", "Например: г. Алматы")}
                    />
                  </div>
                </div>

                <button
                  onClick={handleCreateEvent}
                  disabled={!newEvent.title.trim() || !newEvent.date}
                  className="w-full py-4 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {t("Құру", "Создать")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
