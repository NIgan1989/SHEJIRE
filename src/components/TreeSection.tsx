import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Download, Users, Share2, Shield } from 'lucide-react';
import { SHEJIRE_DB } from '../constants';
import { Language, ShejireData, UserProfile, Zhuz } from '../types';
import { cn } from '../utils/cn';
import InteractiveTree from './InteractiveTree';
import MyShejireSection from './MyShejireSection';
import { ClanNode } from './CatalogSection';

function injectDynamicClans(db: Zhuz[], allShejires: ShejireData[]): Zhuz[] {
  const newDb = JSON.parse(JSON.stringify(db)) as Zhuz[]; // deep clone
  
  const clanExists = (node: any, clanName: string): boolean => {
    if (!node) return false;
    if (typeof node === 'string') return node.toLowerCase() === clanName.toLowerCase();
    if (node.name_kaz?.toLowerCase() === clanName.toLowerCase() || node.name_rus?.toLowerCase() === clanName.toLowerCase() || node.id?.toLowerCase() === clanName.toLowerCase()) return true;
    
    const children = node.clans || node.subtribes || node.subclans || [];
    for (const child of children) {
      if (clanExists(child, clanName)) return true;
    }
    return false;
  };

  allShejires.forEach(user => {
    if (!user.zhuzId || !user.tribeId || !user.clanName) return;
    const zhuz = newDb.find(z => z.id === user.zhuzId);
    if (!zhuz) return;
    const tribe = zhuz.tribes.find(t => t.id === user.tribeId);
    if (!tribe) return;
    
    if (!clanExists(tribe, user.clanName)) {
      if (!tribe.clans) tribe.clans = [];
      (tribe.clans as any[]).push({ name_kaz: user.clanName, name_rus: user.clanName });
    }
  });
  
  return newDb;
}



export default function TreeSection({ lang, t, allShejires, userProfile, myShejire, setMyShejire, onSaveMyShejire, exportShejire, setIsChatOpen, setChatInput }: { lang: Language, t: any, allShejires: ShejireData[], userProfile: UserProfile | null, myShejire: ShejireData, setMyShejire: any, onSaveMyShejire: () => Promise<void>, exportShejire: () => void, setIsChatOpen: (open: boolean) => void, setChatInput: (input: string) => void }) {
  const [expandedZhuz, setExpandedZhuz] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'global' | 'my'>('global');
  const dynamicDb = useMemo(() => injectDynamicClans(SHEJIRE_DB, allShejires), [allShejires]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto px-4 py-12"
    >
      <div className="text-center mb-12 space-y-4">
        <h2 className="text-5xl font-serif font-bold">{t("Интерактивті Шежіре", "Интерактивное Шежире")}</h2>
        <p className="text-white/40">{t("Жүздер мен тайпалардың құрылымы", "Структура жузов и племен")}</p>
      </div>

      <div className="flex justify-center mb-12">
        <div className="bg-white/5 p-1 rounded-xl flex gap-1">
          <button
            onClick={() => setViewMode('global')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-bold transition-all",
              viewMode === 'global' ? "bg-[#C8A84B] text-black" : "text-white/60 hover:text-white"
            )}
          >
            {t("Жалпы шежіре", "Общее шежире")}
          </button>
          <button
            onClick={() => setViewMode('my')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-bold transition-all",
              viewMode === 'my' ? "bg-[#C8A84B] text-black" : "text-white/60 hover:text-white"
            )}
          >
            {t("Менің деректерім", "Мои данные")}
          </button>
        </div>
      </div>

      {viewMode === 'my' ? (
        <MyShejireSection 
          data={myShejire} 
          setData={setMyShejire} 
          lang={lang} 
          t={t} 
          onSave={onSaveMyShejire}
          onExport={exportShejire} 
          onAskAI={() => {
            setIsChatOpen(true);
            setChatInput(t("Сәлеметсіз бе! Мен өз руымды білмеймін, табуға көмектесіңізші.", "Здравствуйте! Я не знаю свой род, помогите мне его найти."));
          }}
          userProfile={userProfile}
          allShejires={allShejires}
        />
      ) : (
        <div className="relative flex flex-col items-center">
        {/* Root */}
        <div className="w-16 h-16 rounded-full bg-[#C8A84B] flex items-center justify-center text-black font-bold text-xl shadow-[0_0_30px_rgba(200,168,75,0.3)] z-10">
          Қ
        </div>
        <div className="w-0.5 h-12 bg-white/10" />

        {/* Zhuzes */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 w-full items-start">
          {dynamicDb.map(zhuz => (
            <div key={zhuz.id} className="flex flex-col items-center w-full">
              <div className="w-full h-0.5 bg-white/10 mb-8 hidden md:block" />
              <button
                onClick={() => setExpandedZhuz(expandedZhuz === zhuz.id ? null : zhuz.id)}
                className={cn(
                  "p-6 rounded-2xl border transition-all w-full text-center group",
                  expandedZhuz === zhuz.id ? "bg-white/10 border-white/30" : "bg-white/5 border-white/10 hover:border-white/20"
                )}
                style={{ borderColor: expandedZhuz === zhuz.id ? zhuz.color : undefined }}
              >
                <h3 className="text-xl font-serif font-bold mb-1" style={{ color: zhuz.color }}>{zhuz.name_kaz}</h3>
                <p className="text-xs text-white/40 uppercase tracking-widest">{zhuz.name_rus}</p>
                <ChevronDown className={cn("mx-auto mt-4 transition-transform", expandedZhuz === zhuz.id && "rotate-180")} size={16} />
              </button>

              <AnimatePresence>
                {expandedZhuz === zhuz.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden w-full"
                  >
                    <div className="w-0.5 h-8 bg-white/10 mx-auto" />
                    <div className="space-y-2">
                      {zhuz.tribes.map(tribe => (
                        <ClanNode key={tribe.id} clan={tribe} lang={lang} allShejires={allShejires} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
      )}
    </motion.div>
  );
}

