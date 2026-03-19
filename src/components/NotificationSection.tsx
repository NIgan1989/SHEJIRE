import React from 'react';
import { motion } from 'motion/react';
import { Bell, Heart, MessageCircle, ShieldCheck, Trash2, CheckCircle } from 'lucide-react';
import { Language, Notification, UserProfile } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function NotificationSection({ 
  lang, 
  t, 
  userProfile, 
  notifications,
  onClose
}: { 
  lang: Language, 
  t: any, 
  userProfile: UserProfile | null,
  notifications: Notification[],
  onClose?: () => void
}) {
  const handleMarkAsRead = async (id: string) => {
    const path = `notifications/${id}`;
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDelete = async (id: string) => {
    const path = `notifications/${id}`;
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'reaction': return <Heart size={16} className="text-red-400" />;
      case 'comment': return <MessageCircle size={16} className="text-blue-400" />;
      case 'system': return <ShieldCheck size={16} className="text-[#C8A84B]" />;
      default: return <Bell size={16} className="text-white/40" />;
    }
  };

  const getNotificationText = (notif: Notification) => {
    switch (notif.type) {
      case 'reaction':
        return `${notif.fromName} ${t("сіздің жазбаңызға реакция қалдырды", "отреагировал на вашу запись")}: ${notif.content}`;
      case 'comment':
        return `${notif.fromName} ${t("сіздің жазбаңызға пікір қалдырды", "прокомментировал вашу запись")}: "${notif.content}"`;
      case 'system':
        return notif.content || t("Жүйелік хабарлама", "Системное уведомление");
      default:
        return "";
    }
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return t("Жаңа ғана", "Только что");
    if (mins < 60) return `${mins}м`;
    if (hours < 24) return `${hours}с`;
    return `${days}к`;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#F0ECD8] flex items-center gap-2">
          <Bell className="text-[#C8A84B]" size={20} />
          {t("Хабарламалар", "Уведомления")}
        </h2>
        {notifications.some(n => !n.read) && (
          <button 
            onClick={() => notifications.filter(n => !n.read).forEach(n => handleMarkAsRead(n.id))}
            className="text-xs text-[#C8A84B] hover:underline"
          >
            {t("Барлығын оқылған деп белгілеу", "Отметить все как прочитанные")}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center py-20 text-white/20 bg-white/5 border border-white/10 rounded-3xl">
            <Bell size={48} className="mx-auto mb-4 opacity-10" />
            <p>{t("Хабарламалар жоқ", "Уведомлений нет")}</p>
          </div>
        ) : (
          notifications.map((notif, idx) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={cn(
                "group relative flex gap-4 p-4 rounded-2xl border transition-all",
                notif.read 
                  ? "bg-white/5 border-white/10 opacity-60" 
                  : "bg-[#C8A84B]/10 border-[#C8A84B]/20 shadow-lg shadow-[#C8A84B]/5"
              )}
            >
              <div className="shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                {getNotificationIcon(notif.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-white/80 leading-snug">
                  {getNotificationText(notif)}
                </p>
                <span className="text-[9px] text-white/40 mt-0.5 block">
                  {formatTime(notif.createdAt)}
                </span>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {!notif.read && (
                  <button 
                    onClick={() => handleMarkAsRead(notif.id)}
                    className="p-2 text-[#C8A84B] hover:bg-[#C8A84B]/20 rounded-lg"
                    title={t("Оқылды", "Прочитано")}
                  >
                    <CheckCircle size={16} />
                  </button>
                )}
                <button 
                  onClick={() => handleDelete(notif.id)}
                  className="p-2 text-red-400 hover:bg-red-400/20 rounded-lg"
                  title={t("Өшіру", "Удалить")}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
