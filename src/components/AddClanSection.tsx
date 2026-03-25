import React from 'react';
import { motion } from 'motion/react';
import { Language } from '../types';

export default function AddClanSection({ lang, t }: { lang: Language, t: any }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto px-4 py-12 space-y-12"
    >
      <div className="text-center space-y-4">
        <h2 className="text-5xl font-serif font-bold">{t("Жаңа ру қосу", "Добавить новый род")}</h2>
        <p className="text-white/40">{t("Біздің ортақ шежіремізді бірге толықтырайық", "Давайте вместе дополним нашу общую родословную")}</p>
      </div>

      <div className="bg-white/5 p-10 rounded-3xl border border-white/10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-widest text-white/40">{t("Ру атауы", "Название рода")}</label>
            <input type="text" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#C8A84B]" />
          </div>
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-widest text-white/40">{t("Жүз", "Жуз")}</label>
            <select className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#C8A84B]">
              <option>Ұлы Жүз</option>
              <option>Орта Жүз</option>
              <option>Кіші Жүз</option>
              <option>Ақсүйектер</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-widest text-white/40">{t("Тарихы мен аңыздары", "История и легенды")}</label>
          <textarea rows={4} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#C8A84B]" />
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-widest text-white/40">{t("Дереккөздер", "Источники")}</label>
          <input type="text" placeholder="Кітап, ақсақал, архив..." className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#C8A84B]" />
        </div>

        <button className="w-full py-4 bg-[#C8A84B] text-black font-bold rounded-xl hover:scale-[1.02] transition-transform">
          {t("Жіберу", "Отправить на модерацию")}
        </button>
      </div>
    </motion.div>
  );
}

