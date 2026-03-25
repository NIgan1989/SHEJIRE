import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, X, Eye, EyeOff } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Mode = 'signin' | 'signup' | 'reset';

export default function AuthModal({
  open,
  onClose,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
  onGoogle,
  t
}: {
  open: boolean;
  onClose: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onGoogle: () => Promise<void>;
  t: (kaz: string, rus: string, eng?: string) => string;
}) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('signin');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setSubmitting(false);
    setError(null);
  }, [open]);

  const title = useMemo(() => {
    if (mode === 'signup') return t('Тіркелу', 'Регистрация');
    if (mode === 'reset') return t('Құпиясөзді қалпына келтіру', 'Сброс пароля');
    return t('Кіру', 'Вход');
  }, [mode, t]);

  const canSubmit = useMemo(() => {
    if (!email.trim()) return false;
    if (mode === 'reset') return true;
    if (!password) return false;
    if (mode === 'signup' && password !== confirmPassword) return false;
    return true;
  }, [email, password, confirmPassword, mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const normalizedEmail = email.trim();
      if (mode === 'reset') {
        await onResetPassword(normalizedEmail);
        return;
      }
      if (mode === 'signup') {
        await onEmailSignUp(normalizedEmail, password);
        return;
      }
      await onEmailSignIn(normalizedEmail, password);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const pretty = (raw: string) => {
        const m = String(raw || '');
        if (m.includes('Signups not allowed for this instance')) {
          return t(
            'Бұл жоба үшін тіркелуге рұқсат өшірулі. Supabase → Authentication → Settings ішінде signups қосыңыз.',
            'В этом проекте отключены регистрации. Включите signups в Supabase → Authentication → Settings.'
          );
        }
        if (m.includes('Invalid login credentials')) {
          return t(
            'Email немесе құпиясөз қате. Тіркелмеген болсаңыз — алдымен тіркеліңіз.',
            'Неверный email или пароль. Если вы ещё не регистрировались — сначала зарегистрируйтесь.'
          );
        }
        return m;
      };
      setError(pretty(message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="w-full max-w-md bg-[#151921] border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="px-6 pt-6 pb-4 border-b border-white/5 flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.35em] font-black text-[#C8A84B]">
                  AI SHEJIRE
                </div>
                <h2 className="mt-2 text-2xl font-serif font-bold text-white">{title}</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-white/5 text-white/50 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-6 pt-5">
              <div className="flex bg-white/5 rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={cn(
                    'flex-1 px-3 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all',
                    mode === 'signin' ? 'bg-[#C8A84B] text-black' : 'text-white/40 hover:text-white'
                  )}
                >
                  {t('Кіру', 'Войти')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={cn(
                    'flex-1 px-3 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all',
                    mode === 'signup' ? 'bg-[#C8A84B] text-black' : 'text-white/40 hover:text-white'
                  )}
                >
                  {t('Тіркелу', 'Регистрация')}
                </button>
              </div>
            </div>

            <form onSubmit={submit} className="px-6 py-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-white/50 font-bold">Email</label>
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus-within:border-[#C8A84B]/50 transition-colors">
                  <Mail size={16} className="text-white/30" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/20"
                    placeholder={t('Мысалы: user@mail.com', 'Например: user@mail.com')}
                    disabled={submitting}
                  />
                </div>
              </div>

              <input
                type="text"
                name="username"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}
                tabIndex={-1}
                aria-hidden="true"
              />

              {mode !== 'reset' && (
                <div className="space-y-2">
                  <label className="text-xs text-white/50 font-bold">{t('Құпиясөз', 'Пароль')}</label>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus-within:border-[#C8A84B]/50 transition-colors">
                    <Lock size={16} className="text-white/30" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/20"
                      placeholder={t('Құпиясөзді енгізіңіз', 'Введите пароль')}
                      disabled={submitting}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="p-1 text-white/30 hover:text-white/60"
                      disabled={submitting}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <div className="space-y-2">
                  <label className="text-xs text-white/50 font-bold">{t('Құпиясөзді қайталаңыз', 'Повторите пароль')}</label>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus-within:border-[#C8A84B]/50 transition-colors">
                    <Lock size={16} className="text-white/30" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/20"
                      placeholder={t('Қайта енгізіңіз', 'Введите ещё раз')}
                      disabled={submitting}
                    />
                  </div>
                  {password && confirmPassword && password !== confirmPassword && (
                    <div className="text-xs text-red-300">{t('Құпиясөздер сәйкес емес', 'Пароли не совпадают')}</div>
                  )}
                </div>
              )}

              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError(null);
                  }}
                  className="text-xs text-white/40 hover:text-[#C8A84B] transition-colors"
                  disabled={submitting}
                >
                  {t('Құпиясөзді ұмыттыңыз ба?', 'Забыли пароль?')}
                </button>
              )}

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className="text-xs text-white/40 hover:text-[#C8A84B] transition-colors"
                  disabled={submitting}
                >
                  {t('Кіруге оралу', 'Вернуться ко входу')}
                </button>
              )}

              {error && (
                <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className={cn(
                  'w-full px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all',
                  !canSubmit || submitting
                    ? 'bg-white/10 text-white/30'
                    : 'bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[#C8A84B]/15'
                )}
              >
                {submitting
                  ? t('Күтіңіз...', 'Подождите...')
                  : mode === 'signup'
                    ? t('Тіркелу', 'Зарегистрироваться')
                    : mode === 'reset'
                      ? t('Сілтеме жіберу', 'Отправить ссылку')
                      : t('Кіру', 'Войти')}
              </button>

              <div className="relative py-2">
                <div className="h-px bg-white/10" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="px-3 text-[10px] font-bold text-white/30 bg-[#151921]">{t('немесе', 'или')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting}
                className="w-full px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] bg-white/10 text-white hover:bg-white/15 transition-colors border border-white/10"
              >
                {t('Google арқылы кіру', 'Войти через Google')}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

