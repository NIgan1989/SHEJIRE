import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Trash2, Plus, Download, Users, Share2, Shield } from 'lucide-react';
import { JETI_ATA_LABELS, SHEJIRE_DB } from '../constants';
import { Language, ShejireData, UserProfile } from '../types';
import { cn } from '../utils/cn';
import InteractiveTree from './InteractiveTree';

export default function MyShejireSection({ data, setData, lang, t, onSave, onExport, onAskAI, userProfile, allShejires }: { data: ShejireData, setData: any, lang: Language, t: any, onSave: () => Promise<void>, onExport: () => void, onAskAI: () => void, userProfile: UserProfile | null, allShejires: ShejireData[] }) {
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState('');
  const labels = JETI_ATA_LABELS[lang] || JETI_ATA_LABELS.kaz;

  const handleAncestorChange = (idx: number, val: string) => {
    const newAncestors = [...data.ancestors];
    newAncestors[idx] = val;
    setData({ ...data, ancestors: newAncestors });
  };

  const handleChildChange = (idx: number, val: string) => {
    const newChildren = [...(data.children || [])];
    newChildren[idx] = val;
    setData({ ...data, children: newChildren });
  };

  const addChild = () => {
    setData({ ...data, children: [...(data.children || []), ''] });
  };

  const removeChild = (idx: number) => {
    const newChildren = [...(data.children || [])];
    newChildren.splice(idx, 1);
    setData({ ...data, children: newChildren });
  };

  const handleSave = async () => {
    setSaveError('');
    setIsSaving(true);
    try {
      await onSave();
      setSavedAt(Date.now());
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto px-4 py-12 space-y-12"
    >
      <div className="text-center space-y-4">
        <h2 className="text-5xl font-serif font-bold tracking-tight">{t("Менің Шежірем", "Моя родословная")}</h2>
        <p className="text-white/40 max-w-2xl mx-auto">{t("Жеті атаңызды толтырып, интерактивті ағаш түрінде көріңіз", "Заполните семь поколений и увидьте их в виде интерактивного дерева")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Tree Preview - Left Side on Desktop */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white/[0.02] border border-white/10 rounded-[2.5rem] overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-[#C8A84B]/5 via-transparent to-blue-500/5 pointer-events-none" />
            <InteractiveTree 
              user={{
                id: userProfile?.id || 'local',
                name: userProfile?.name || data.ancestors?.[0] || t('Пайдаланушы', 'Пользователь'),
                photo: userProfile?.photo,
                zhuzId: data.zhuzId,
                tribeId: data.tribeId,
                clanName: data.clanName,
                region: userProfile?.region || '',
                jetiAta: (Array.isArray(data.ancestors)
                  ? (data.ancestors.length >= 8 ? data.ancestors.slice(1, 8) : data.ancestors.slice(0, 7))
                  : []
                ).map((name, idx) => ({ level: idx + 1, name })),
                badges: userProfile?.badges || [],
                verified: userProfile?.verified ?? false,
                relatives: userProfile?.relatives || [],
                following: userProfile?.following || [],
                followers: userProfile?.followers || [],
                followingClans: userProfile?.followingClans || []
              } as UserProfile} 
              lang={lang} 
              t={t} 
              allShejires={allShejires} 
              currentUserId={userProfile?.id}
            />
            
            <div className="absolute top-6 right-6 flex gap-2">
              <button 
                onClick={onExport}
                className="p-3 bg-black/40 backdrop-blur-xl border border-white/10 rounded-xl text-white/60 hover:text-[#C8A84B] hover:border-[#C8A84B]/30 transition-all"
                title={t("Жүктеу", "Скачать")}
              >
                <Download size={20} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-2">
              <div className="flex items-center gap-3 text-[#C8A84B]">
                <Users size={20} />
                <h4 className="font-bold">{t("Ортақ аталар", "Общие предки")}</h4>
              </div>
              <p className="text-xs text-white/40 leading-relaxed">
                {t("Жүйе автоматты түрде басқа қолданушылармен ортақ аталарды тауып, ағашта көрсетеді.", "Система автоматически находит общих предков с другими пользователями и отображает их на дереве.")}
              </p>
            </div>
            <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-2">
              <div className="flex items-center gap-3 text-blue-400">
                <Share2 size={20} />
                <h4 className="font-bold">{t("Бөлісу", "Поделиться")}</h4>
              </div>
              <p className="text-xs text-white/40 leading-relaxed">
                {t("Өз шежіреңізді әлеуметтік желілерде бөлісіп, туыстарыңызды табыңыз.", "Делитесь своим шежире в соцсетях и находите родственников.")}
              </p>
            </div>
          </div>
        </div>

        {/* Form - Right Side on Desktop */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 space-y-8 relative overflow-hidden">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#C8A84B]/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex items-center justify-between bg-[#C8A84B]/10 p-5 rounded-2xl border border-[#C8A84B]/20 group hover:bg-[#C8A84B]/15 transition-all">
              <div className="space-y-1">
                <h4 className="text-[#C8A84B] font-black text-sm tracking-wide">{t("Руыңызды білмейсіз бе?", "Не знаете свой род?")}</h4>
                <p className="text-[10px] text-white/40 font-medium">{t("Жасанды интеллект көмегімен табыңыз", "Найдите с помощью искусственного интеллекта")}</p>
              </div>
              <button 
                onClick={onAskAI}
                className="px-5 py-2.5 bg-[#C8A84B] text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-[#C8A84B]/20"
              >
                <Shield size={14} />
                {t("Іздеу", "Найти")}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 font-black ml-1">{t("Жүз", "Жуз")}</label>
                <select
                  value={data.zhuzId}
                  onChange={(e) => setData({ ...data, zhuzId: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-[#C8A84B] transition-all text-sm font-medium"
                >
                  <option value="" className="bg-[#151921]">---</option>
                  {SHEJIRE_DB.map(z => <option key={z.id} value={z.id} className="bg-[#151921]">{z.name_kaz}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 font-black ml-1">{t("Ру", "Род")}</label>
                <input
                  type="text"
                  value={data.clanName}
                  onChange={(e) => setData({ ...data, clanName: e.target.value })}
                  placeholder="Арғын, Адай..."
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-[#C8A84B] transition-all text-sm font-medium placeholder:text-white/10"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1.5 h-4 bg-[#C8A84B] rounded-full" />
                <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white/60">{t("Жеті Ата", "Семь предков")}</h3>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {labels.map((label, i) => (
                  <div key={i} className="relative group/input">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black text-white/20 group-focus-within/input:border-[#C8A84B]/50 group-focus-within/input:text-[#C8A84B] transition-all">
                      {i + 1}
                    </div>
                    <input
                      type="text"
                      value={data.ancestors[i] || ''}
                      onChange={(e) => handleAncestorChange(i, e.target.value)}
                      placeholder={label}
                      className="w-full pl-16 pr-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:outline-none focus:border-[#C8A84B]/50 focus:bg-white/[0.05] transition-all text-sm font-medium placeholder:text-white/10"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-blue-500 rounded-full" />
                  <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white/60">{t("Ұрпақтар", "Потомки")}</h3>
                </div>
                <button 
                  onClick={addChild} 
                  className="p-2 bg-white/5 text-[#C8A84B] hover:bg-[#C8A84B]/10 rounded-xl transition-all"
                >
                  <Plus size={18} />
                </button>
              </div>
              <div className="space-y-3">
                {(data.children || []).map((child, i) => (
                  <div key={i} className="flex items-center gap-3 group/child">
                    <input
                      type="text"
                      value={child}
                      onChange={(e) => handleChildChange(i, e.target.value)}
                      placeholder={t("Баланың аты", "Имя ребенка")}
                      className="flex-1 bg-white/[0.02] border border-white/5 rounded-2xl px-6 py-4 focus:outline-none focus:border-blue-500/50 transition-all text-sm font-medium placeholder:text-white/10"
                    />
                    <button 
                      onClick={() => removeChild(i)} 
                      className="p-4 bg-red-500/5 text-red-500/40 hover:bg-red-500/10 hover:text-red-500 rounded-2xl transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-white/5 space-y-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className={cn(
                  "w-full py-4 rounded-2xl font-black text-sm uppercase tracking-[0.12em] transition-all border",
                  isSaving
                    ? "bg-white/10 text-white/40 border-white/10 cursor-not-allowed"
                    : "bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black border-[#C8A84B]/50 hover:brightness-110 active:scale-[0.99]"
                )}
              >
                {isSaving ? t("Сақталуда...", "Сохранение...") : t("Сақтау", "Сохранить")}
              </button>
              {savedAt && !saveError && (
                <p className="text-xs text-emerald-400/90">
                  {t("Сақталды", "Сохранено")} · {new Date(savedAt).toLocaleTimeString()}
                </p>
              )}
              {saveError && (
                <p className="text-xs text-red-400/90">{saveError}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

