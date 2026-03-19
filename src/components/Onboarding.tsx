import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, CheckCircle, User, MapPin, TreePine, Shield } from 'lucide-react';
import { Language, UserProfile, JetiAta } from '../types';
import { SHEJIRE_DB, JETI_ATA_LABELS } from '../constants';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Onboarding({ 
  onComplete, 
  lang, 
  t 
}: { 
  onComplete: (profile: UserProfile) => void, 
  lang: Language, 
  t: any 
}) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<Partial<UserProfile>>({
    id: 'user_' + Date.now(),
    name: '',
    photo: '',
    zhuzId: '',
    tribeId: '',
    clanName: '',
    region: '',
    jetiAta: Array.from({ length: 7 }, (_, i) => ({ level: i + 1, name: '' })),
    badges: [],
    verified: false
  });

  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (step === 5) {
      setIsSearching(true);
      const timer = setTimeout(() => {
        setIsSearching(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleNext = () => {
    if (step < 5) setStep(step + 1);
    else onComplete(profile as UserProfile);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const updateProfile = (key: keyof UserProfile, value: any) => {
    setProfile(prev => ({ ...prev, [key]: value }));
  };

  const updateJetiAta = (index: number, name: string) => {
    const newJetiAta = [...(profile.jetiAta || [])];
    newJetiAta[index] = { level: index + 1, name };
    updateProfile('jetiAta', newJetiAta);
  };

  const selectedZhuz = SHEJIRE_DB.find(z => z.id === profile.zhuzId);

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0C10] flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white/5 border border-white/10 rounded-3xl p-8 relative overflow-hidden">
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-white/10">
          <motion.div 
            className="h-full bg-[#C8A84B]"
            initial={{ width: 0 }}
            animate={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        <div className="mb-8 text-center">
          <h2 className="text-3xl font-serif font-bold text-[#C8A84B]">
            {t("Қош келдіңіз", "Добро пожаловать")}
          </h2>
          <p className="text-white/40 mt-2">
            {t("AI SHEJIRE-ге тіркелу қадамдары", "Шаги регистрации в AI SHEJIRE")}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center mb-4">
                <h3 className="text-xl font-serif text-[#C8A84B]">{t("Саламатсыз ба! Сіз кімсіз?", "Здравствуйте! Кто вы?")}</h3>
              </div>
              <div className="flex flex-col items-center gap-4">
                <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center border-2 border-dashed border-white/20 overflow-hidden">
                  {profile.photo ? (
                    <img src={profile.photo} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User size={40} className="text-white/40" />
                  )}
                </div>
                <button 
                  onClick={() => updateProfile('photo', `https://picsum.photos/seed/${Date.now()}/200`)}
                  className="text-sm text-[#C8A84B] hover:underline"
                >
                  {t("Сурет жүктеу", "Загрузить фото")}
                </button>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-white/60">{t("Аты-жөніңіз", "Ваше имя")}</label>
                <input 
                  type="text" 
                  value={profile.name || ''}
                  onChange={e => updateProfile('name', e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#C8A84B] outline-none"
                  placeholder="Мысалы: Азамат Серікұлы"
                />
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center mb-4">
                <h3 className="text-xl font-serif text-[#C8A84B]">{t("Сіздің жүзіңіз?", "Ваш жуз?")}</h3>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {SHEJIRE_DB.map(z => (
                  <button
                    key={z.id}
                    onClick={() => updateProfile('zhuzId', z.id)}
                    className={cn(
                      "p-6 rounded-2xl border transition-all text-left flex items-center justify-between group",
                      profile.zhuzId === z.id 
                        ? "bg-[#C8A84B]/20 border-[#C8A84B]" 
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    )}
                  >
                    <div>
                      <div className="text-lg font-bold text-white">{lang === 'kaz' ? z.name_kaz : z.name_rus}</div>
                      <div className="text-xs text-white/40">{z.region}</div>
                    </div>
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: z.color }}
                    />
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center mb-4">
                <h3 className="text-xl font-serif text-[#C8A84B]">{t("Сіздің руыңыз?", "Ваш род?")}</h3>
              </div>
              
              {selectedZhuz && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm text-white/60">{t("Тайпаны таңдаңыз", "Выберите племя")}</label>
                    <div className="grid grid-cols-2 gap-2 max-h-[30vh] overflow-y-auto pr-2 scrollbar-hide">
                      {selectedZhuz.tribes.map(t => (
                        <button
                          key={t.id}
                          onClick={() => updateProfile('tribeId', t.id)}
                          className={cn(
                            "p-3 rounded-xl border text-sm transition-all",
                            profile.tribeId === t.id 
                              ? "bg-[#C8A84B]/20 border-[#C8A84B] text-[#C8A84B]" 
                              : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                          )}
                        >
                          {lang === 'kaz' ? t.name_kaz : t.name_rus}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-white/60">{t("Руыңызды жазыңыз", "Введите ваш род")}</label>
                    <input 
                      type="text" 
                      value={profile.clanName || ''}
                      onChange={e => updateProfile('clanName', e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#C8A84B] outline-none"
                      placeholder={t("Мысалы: Шымыр", "Например: Шымыр")}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-4">
                <h3 className="text-xl font-serif text-[#C8A84B]">{t("Əкеңіздің аты кім?", "Как зовут вашего отца?")}</h3>
                <p className="text-xs text-white/40 italic">{t("Кем дегенде 3 атаны жазыңыз (Әке, Ата, Баба)", "Заполните минимум 3 предка (Отец, Дед, Прадед)")}</p>
              </div>
              
              <div className="w-full bg-white/10 rounded-full h-1.5 mb-4">
                <div 
                  className="bg-[#C8A84B] h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${(profile.jetiAta?.filter(a => a.name.trim() !== '').length || 0) / 7 * 100}%` }}
                ></div>
              </div>

              <div className="grid grid-cols-1 gap-4 max-h-[40vh] overflow-y-auto pr-2 scrollbar-hide">
                {profile.jetiAta?.map((ata, idx) => (
                  <div key={idx} className="space-y-1">
                    <label className="text-xs text-white/40">{JETI_ATA_LABELS[lang][idx + 1]}</label>
                    <input 
                      type="text" 
                      value={ata.name}
                      onChange={e => updateJetiAta(idx, e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:border-[#C8A84B] outline-none text-sm"
                      placeholder={idx === 3 ? t("Әжеңізге хабарласыңыз — ол біледі", "Позвоните бабушке — она знает") : JETI_ATA_LABELS[lang][idx + 1]}
                    />
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-8 py-8"
            >
              <div className="relative w-32 h-32 mx-auto">
                <motion.div 
                  className="absolute inset-0 border-4 border-[#C8A84B] rounded-full border-t-transparent"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <TreePine size={48} className={cn("transition-colors duration-500", isSearching ? "text-white/20" : "text-[#C8A84B]")} />
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-2xl font-serif font-bold text-[#C8A84B]">
                  {isSearching ? t("Шежірені іздеудеміз...", "Ищем в шежіре...") : t("Табылды!", "Найдено!")}
                </h3>
                <AnimatePresence mode="wait">
                  {isSearching ? (
                    <motion.div
                      key="searching"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-2"
                    >
                      <p className="text-white/40 italic">{t("Архивтерді тексерудеміз...", "Проверяем архивы...")}</p>
                      <div className="flex justify-center gap-1">
                        {[0, 1, 2].map(i => (
                          <motion.div
                            key={i}
                            className="w-1.5 h-1.5 bg-[#C8A84B] rounded-full"
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                          />
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="results"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2"
                    >
                      <p className="text-white/60">
                        {t("Сіздің руыңыздан 124 адам табылды!", "Найдено 124 человека из вашего рода!")}
                      </p>
                      <p className="text-[#C8A84B] font-bold">
                        {t("3 мүмкін туыс табылды!", "Найдено 3 возможных родственника!")}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
          <button 
            onClick={handleBack}
            className={cn(
              "px-6 py-2 rounded-xl flex items-center gap-2 transition-colors",
              step === 1 ? "opacity-0 pointer-events-none" : "hover:bg-white/5 text-white/60"
            )}
          >
            <ChevronLeft size={20} />
            {t("Артқа", "Назад")}
          </button>
          
          <button 
            onClick={handleNext}
            disabled={step === 1 && !profile.name}
            className="px-8 py-2 bg-[#C8A84B] text-black font-bold rounded-xl flex items-center gap-2 hover:scale-105 transition-transform disabled:opacity-50 disabled:hover:scale-100"
          >
            {step === 5 ? t("Бастау", "Начать") : t("Келесі", "Далее")}
            {step !== 5 && <ChevronRight size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
