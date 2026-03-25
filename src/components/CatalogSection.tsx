import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronDown, User } from 'lucide-react';
import { SHEJIRE_DB } from '../constants';
import { Language, ShejireData } from '../types';
import { cn } from '../utils/cn';

export default function CatalogSection({ lang, t }: { lang: Language, t: any }) {
  const [search, setSearch] = useState('');
  const [filterZhuz, setFilterZhuz] = useState<string | null>(null);

  const filteredTribes = SHEJIRE_DB.flatMap(z => 
    z.tribes.map(t => ({ ...t, zhuzId: z.id, zhuzName: z.name_kaz, zhuzColor: z.color }))
  ).filter(tribe => {
    const matchesSearch = tribe.name_kaz.toLowerCase().includes(search.toLowerCase()) || 
                         tribe.name_rus.toLowerCase().includes(search.toLowerCase());
    const matchesZhuz = !filterZhuz || tribe.zhuzId === filterZhuz;
    return matchesSearch && matchesZhuz;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 py-12 space-y-12"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-2">
          <h2 className="text-4xl font-serif font-bold">{t("Рулар каталогы", "Каталог родов")}</h2>
          <p className="text-white/40 text-sm">{t("Қазақ халқының барлық негізгі тайпалары мен рулары", "Все основные племена и роды казахского народа")}</p>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={20} />
            <input
              type="text"
              placeholder={t("Іздеу...", "Поиск...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-12 pr-6 py-3 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-[#C8A84B] w-full md:w-80"
            />
          </div>
          <select
            onChange={(e) => setFilterZhuz(e.target.value || null)}
            className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-[#C8A84B]"
          >
            <option value="">{t("Барлық жүздер", "Все жузы")}</option>
            {SHEJIRE_DB.map(z => (
              <option key={z.id} value={z.id}>{z.name_kaz}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTribes.map((tribe, idx) => (
          <motion.div
            key={tribe.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.02 }}
            className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:border-white/20 transition-all group"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] font-bold px-2 py-1 rounded-md mb-2 inline-block" style={{ backgroundColor: tribe.zhuzColor + '33', color: tribe.zhuzColor }}>
                  {tribe.zhuzName}
                </span>
                <h3 className="text-2xl font-serif font-bold">{tribe.name_kaz}</h3>
                <p className="text-white/40 text-sm">{tribe.name_rus}</p>
              </div>
              {tribe.uran && (
                <div className="text-right">
                  <span className="text-[10px] text-white/30 uppercase tracking-widest">{t("Ұран", "Уран")}</span>
                  <p className="font-bold text-[#C8A84B]">{tribe.uran}</p>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4">
                {t("Ішкі рулар мен аталар", "Внутренние роды и подроды")}
              </h4>
              <div className="space-y-1">
                {/* @ts-ignore */}
                {tribe.clans?.map((clan: any, idx: number) => (
                  <ClanNode key={typeof clan === 'string' ? clan + '-' + idx : clan.id + '-' + idx} clan={clan} lang={lang} allShejires={[]} />
                ))}
                {/* @ts-ignore */}
                {tribe.subtribes?.map((sub: any, idx: number) => (
                  <ClanNode key={sub.id + '-' + idx} clan={sub} lang={lang} allShejires={[]} />
                ))}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

export const ClanNode: React.FC<{ clan: any, lang: Language, allShejires: ShejireData[] }> = ({ clan, lang, allShejires }) => {
  const [expanded, setExpanded] = useState(false);
  const isString = typeof clan === 'string';
  const name = isString ? clan : (lang === 'kaz' ? (clan.name_kaz || clan.name_rus) : (clan.name_rus || clan.name_kaz));
  const hasChildren = !isString && (clan.clans || clan.subtribes || clan.subclans);
  const children = hasChildren ? (clan.clans || clan.subtribes || clan.subclans) : [];

  const usersInClan = allShejires.filter(s => {
    if (!s.clanName) return false;
    const sName = s.clanName.toLowerCase();
    if (isString) return sName === clan.toLowerCase();
    return sName === clan.name_kaz?.toLowerCase() || sName === clan.name_rus?.toLowerCase() || sName === clan.id?.toLowerCase();
  });

  const hasContent = (hasChildren && children.length > 0) || usersInClan.length > 0;

  return (
    <div className="space-y-2">
      <div 
        onClick={() => hasContent && setExpanded(!expanded)}
        className={cn(
          "p-3 bg-white/5 border border-white/5 rounded-xl text-sm transition-colors flex items-center justify-between",
          hasContent ? "cursor-pointer hover:bg-white/10" : ""
        )}
      >
        <div className="flex items-center gap-2">
          <span>{name}</span>
          {usersInClan.length > 0 && (
            <span className="px-2 py-0.5 bg-[#C8A84B]/20 text-[#C8A84B] rounded-full text-[10px] font-bold">
              {usersInClan.length}
            </span>
          )}
        </div>
        {hasContent && (
          <ChevronDown size={14} className={cn("transition-transform text-white/40", expanded && "rotate-180")} />
        )}
      </div>
      <AnimatePresence>
        {expanded && hasContent && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden pl-4 border-l border-white/10 ml-4 space-y-2 mt-2"
          >
            {usersInClan.length > 0 && (
              <div className="space-y-2 mb-4">
                {usersInClan.map((user, idx) => (
                  <div key={user.id || `user-${idx}`} className="p-3 bg-[#C8A84B]/10 border border-[#C8A84B]/20 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <User size={14} className="text-[#C8A84B]" />
                      <span className="text-sm font-bold text-[#C8A84B]">
                        {user.ancestors[0] || "Белгісіз (Неизвестно)"}
                      </span>
                    </div>
                    <div className="text-xs text-white/60 space-y-2">
                      {user.ancestors.filter((a, i) => i > 0 && a).length > 0 && (
                        <div className="space-y-1">
                          <p className="font-bold text-white/80">Жеті Ата:</p>
                          <div className="flex flex-wrap gap-1">
                            {user.ancestors.filter((a, i) => i > 0 && a).map((ancestor, i) => (
                              <span key={i} className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-[10px] text-white/90">
                                {ancestor}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {user.children && user.children.filter(c => c).length > 0 && (
                        <p><strong>Балалар:</strong> {user.children.filter(c => c).join(', ')}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isString && children.map((child: any, idx: number) => (
              <ClanNode key={typeof child === 'string' ? child + '-' + idx : (child.id || child.name_kaz || '') + '-' + idx} clan={child} lang={lang} allShejires={allShejires} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
