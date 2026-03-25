import React from 'react';
import { motion } from 'motion/react';
import { 
  TreePine, 
  Users, 
  MessageCircle, 
  Compass, 
  Sparkles, 
  MapPin, 
  ArrowRight
} from 'lucide-react';
import { SHEJIRE_DB } from '../constants';
import { Language } from '../types';

export const KAZAKH_PROVERBS = [
  { kaz: "Жеті атасын білмеген — жетесіз", rus: "Не знающий семи предков — безродный" },
  { kaz: "Ағаш тамырымен мықты, адам тегімен мықты", rus: "Дерево крепко корнями, человек — родом" },
  { kaz: "Отан — отбасынан басталады", rus: "Родина начинается с семьи" },
  { kaz: "Ер тұрса — елін түзейді, жел тұрса — көлін түзейді", rus: "Встанет герой — поправит народ, подует ветер — поправит озеро" },
  { kaz: "Бірлік бар жерде — тірлік бар", rus: "Где единство — там жизнь" },
  { kaz: "Ата-бабаңды құрметтесең, алдыңнан жарық күн туады", rus: "Уважай предков — впереди засияет светлый день" },
  { kaz: "Туған жердің топырағы алтын", rus: "Земля родного края — золото" },
  { kaz: "Ел іші — алтын бесік", rus: "Родная земля — золотая колыбель" },
  { kaz: "Білім — бақыттың кілті", rus: "Знание — ключ к счастью" },
  { kaz: "Тал бесіктен жер бесікке дейін білім іздеңіз", rus: "Ищите знания от колыбели до могилы" },
  { kaz: "Шешесіз үйде береке жоқ", rus: "В доме без матери нет благодати" },
  { kaz: "Ағайын тату болса, ат көп; абысын тату болса, ас көп", rus: "Братья дружны — коней много; снохи дружны — еды много" },
  { kaz: "Бас кеспек болса да, тіл кеспек жоқ", rus: "Можно отрубить голову, но не язык" },
  { kaz: "Дос — бейнетте сыналады", rus: "Друг познается в беде" },
];

export default function HomeSection({ setActiveTab, lang, t }: { setActiveTab: any, lang: Language, t: any }) {
  const todayProverb = KAZAKH_PROVERBS[Math.floor(Date.now() / 86400000) % KAZAKH_PROVERBS.length];
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-24"
    >
      {/* Hero */}
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-4 overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#C8A84B]/[0.04] rounded-full blur-[100px]" />
          <div className="absolute top-1/3 right-1/3 w-[400px] h-[400px] bg-blue-500/[0.02] rounded-full blur-[80px]" />
          <div className="absolute top-1/4 left-1/4 w-1.5 h-1.5 bg-[#C8A84B]/40 rounded-full animate-ping" />
          <div className="absolute bottom-1/3 right-1/4 w-1 h-1 bg-[#C8A84B]/30 rounded-full animate-pulse" />
          <div className="absolute top-2/3 left-1/3 w-1 h-1 bg-blue-400/20 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
        </div>

        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="z-10 space-y-8 max-w-4xl"
        >
          {/* Daily Kazakh Proverb */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-xl mx-auto p-4 rounded-2xl bg-gradient-to-r from-[#C8A84B]/[0.08] to-[#E5C76B]/[0.04] border border-[#C8A84B]/15 backdrop-blur-sm"
          >
            <p className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#C8A84B]/60 mb-2">
              {t("Күннің нақылы", "Пословица дня")}
            </p>
            <p className="text-sm font-serif italic text-[#F0ECD8]/80 leading-relaxed">
              «{t(todayProverb.kaz, todayProverb.rus)}»
            </p>
          </motion.div>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 border border-[#C8A84B]/20 rounded-full text-[#C8A84B] text-[10px] font-bold tracking-[0.3em] uppercase bg-[#C8A84B]/[0.05] backdrop-blur-sm">
            <Sparkles size={12} />
            {t("AI көмегімен шежіре", "Шежире с помощью AI")}
          </div>
          <h1 className="text-5xl sm:text-6xl md:text-8xl font-serif font-bold tracking-tighter leading-[0.9] text-transparent bg-clip-text bg-gradient-to-b from-[#F0ECD8] via-[#F0ECD8] to-[#C8A84B]/40">
            AI SHEJIRE
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-white/40 leading-relaxed max-w-2xl mx-auto">
            {t(
              "Қазақ халқының цифрлық әлеуметтік желісі. Өз тегіңізді біліп, туыстарыңызды тауып, халқыңызбен байланысыңыз.",
              "Цифровая социальная сеть казахского народа. Узнайте свой род, найдите родственников и поддерживайте связь со своим народом."
            )}
          </p>
          
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => setActiveTab('tree')}
              className="px-8 py-4 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black font-bold rounded-2xl hover:scale-105 transition-transform flex items-center gap-2 group shadow-xl shadow-[#C8A84B]/15"
            >
              {t("Шежіреңді тап", "Найди своё шежире")}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button 
              onClick={() => setActiveTab('people')}
              className="px-8 py-4 bg-white/[0.04] border border-white/10 text-white/70 font-bold rounded-2xl hover:bg-white/[0.08] hover:border-white/20 transition-all flex items-center gap-2"
            >
              <Users size={18} />
              {t("Қауымдастық", "Сообщество")}
            </button>
          </div>

          <div className="pt-4 flex items-center justify-center gap-3 text-white/30">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-7 h-7 rounded-full border-2 border-[#0A0C10] bg-white/10 flex items-center justify-center overflow-hidden">
                  <img src={`https://picsum.photos/seed/user${i}/100/100`} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ))}
            </div>
            <span className="text-xs font-medium">12,400+ {t("қолданушы", "пользователей")}</span>
          </div>
        </motion.div>
      </section>

      {/* Feature Cards */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { icon: TreePine, color: '#C8A84B', kaz: 'Шежіре ағашы', rus: 'Дерево шежире', descKaz: 'Интерактивті шежіре ағашы мен жеті ата', descRus: 'Интерактивное дерево и семь предков', tab: 'tree' },
            { icon: Users, color: '#60A5FA', kaz: 'Қауымдастық', rus: 'Сообщество', descKaz: 'Руластарыңызды тауып, байланысыңыз', descRus: 'Находите сородичей и общайтесь', tab: 'people' },
            { icon: MessageCircle, color: '#34D399', kaz: 'Хабарламалар', rus: 'Сообщения', descKaz: 'Жеке чат және руластар', descRus: 'Личный чат и связь с сородичами', tab: 'messages' },
            { icon: Compass, color: '#A78BFA', kaz: 'Мерекелер', rus: 'Мероприятия', descKaz: 'Мәдени іс-шаралар мен тойлар', descRus: 'Культурные события и праздники', tab: 'events' },
            { icon: Sparkles, color: '#F472B6', kaz: 'AI Көмекші', rus: 'AI Помощник', descKaz: 'Жасанды интеллект руыңызды табады', descRus: 'Искусственный интеллект найдёт ваш род', tab: 'tree' },
          ].map((feature, idx) => (
            <motion.button
              key={feature.tab + idx}
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              onClick={() => setActiveTab(feature.tab as any)}
              className="group p-6 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/15 transition-all text-left space-y-3 hover:bg-white/[0.05]"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: feature.color + '15' }}>
                <feature.icon size={20} style={{ color: feature.color }} />
              </div>
              <h3 className="font-bold text-sm text-[#F0ECD8]">{t(feature.kaz, feature.rus)}</h3>
              <p className="text-[11px] text-white/25 leading-relaxed">{t(feature.descKaz, feature.descRus)}</p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Zhuz Cards */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12 space-y-3">
          <h2 className="text-3xl md:text-4xl font-serif font-bold">{t("Үш Жүз", "Три Жуза")}</h2>
          <p className="text-white/30 text-sm">{t("Қазақ халқының негізгі құрылымы", "Основная структура казахского народа")}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SHEJIRE_DB.filter(z => z.id !== 'special').map((zhuz, idx) => (
            <motion.div
              key={zhuz.id}
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className="group relative p-6 rounded-2xl bg-white/[0.03] backdrop-blur-sm border border-white/5 hover:border-white/15 transition-all overflow-hidden"
            >
              <div 
                className="absolute top-0 right-0 w-32 h-32 -mr-16 -mt-16 rounded-full blur-[50px] opacity-10 group-hover:opacity-25 transition-opacity"
                style={{ backgroundColor: zhuz.color }}
              />
              <div className="relative z-10 space-y-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-black font-bold text-sm" style={{ backgroundColor: zhuz.color }}>
                  {zhuz.name_kaz[0]}
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold">{zhuz.name_kaz}</h3>
                  <p className="text-white/30 text-xs">{zhuz.name_rus}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest">
                    <MapPin size={12} />
                    {zhuz.region}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest">
                    <Users size={12} />
                    {zhuz.tribes.length} {t("тайпа", "племен")}
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('catalog')}
                  className="w-full py-2.5 rounded-xl border border-white/5 group-hover:bg-white/5 transition-all font-bold text-xs text-white/50 group-hover:text-white/80"
                >
                  {t("Толығырақ", "Подробнее")}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Quote */}
      <section className="py-32 bg-white/[0.01]">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-8">
          <div className="w-16 h-0.5 bg-[#C8A84B]/40 mx-auto" />
          <h2 className="text-3xl md:text-5xl font-serif leading-tight text-white/80">
            {t("«Тегін білген — текті ел»", "«Знающий свой род — благородный народ»")}
          </h2>
          <p className="text-base text-white/25 italic">
            {t("Шежіре — бұл жай ғана есімдер тізімі емес, бұл біздің рухымыздың картасы.", "Шежире — это не просто список имен, это карта нашего духа.")}
          </p>
          <div className="w-16 h-0.5 bg-[#C8A84B]/40 mx-auto" />
        </div>
      </section>
    </motion.div>
  );
}
