import React from 'react';
import { motion } from 'motion/react';
import { Language } from '../types';

export default function AboutSection({ lang, t }: { lang: Language, t: any }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 py-12 space-y-20"
    >
      <div className="text-center space-y-8">
        <h2 className="text-6xl font-serif font-bold tracking-tight">{t("AI SHEJIRE ТУРАЛЫ", "О ПРОЕКТЕ")}</h2>
        <div className="w-20 h-1 bg-[#C8A84B] mx-auto" />
      </div>

      <div className="prose prose-invert max-w-none space-y-12 text-lg text-white/60 leading-relaxed">
        <p>
          {t(
            "Шежіре — қазақ халқының өткені мен бүгінін жалғастыратын алтын көпір. Бұл жай ғана ата-бабалар тізімі емес, бұл біздің мәдени кодымыз, тарихымыз және бірлігіміздің символы.",
            "Шежире — это золотой мост, соединяющий прошлое и настоящее казахского народа. Это не просто список предков, это наш культурный код, наша история и символ нашего единства."
          )}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-4">
            <h3 className="text-2xl font-serif text-[#C8A84B]">{t("Жеті Ата дәстүрі", "Традиция Жеті Ата")}</h3>
            <p className="text-sm">
              {t(
                "Әрбір қазақ өз тегін жеті атасына дейін білуі тиіс. Бұл қан тазалығын сақтауға және туыстық байланыстарды нығайтуға көмектеседі.",
                "Каждый казах должен знать своих предков до седьмого колена. Это помогает сохранять чистоту крови и укреплять родственные связи."
              )}
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-2xl font-serif text-[#C8A84B]">{t("Цифрлық мұра", "Цифровое наследие")}</h3>
            <p className="text-sm">
              {t(
                "Біздің мақсатымыз — көне шежіре дәстүрін заманауи технологиялармен ұштастырып, келесі ұрпаққа аманат ету.",
                "Наша цель — объединить древнюю традицию шежире с современными технологиями и передать ее будущим поколениям."
              )}
            </p>
          </div>
        </div>

        <div className="p-10 bg-white/5 border border-white/10 rounded-3xl text-center italic">
          {t(
            "«Өткенін білмеген — болашағын жоғалтады»",
            "«Не знающий прошлого — теряет будущее»"
          )}
        </div>
      </div>
    </motion.div>
  );
}
