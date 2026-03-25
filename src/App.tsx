import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TreePine, 
  Search, 
  User, 
  PlusCircle, 
  Info, 
  MessageSquare, 
  ChevronRight, 
  ChevronDown, 
  Download, 
  Globe, 
  X, 
  Send,
  MapPin,
  Users,
  Shield,
  ArrowRight,
  LogOut,
  LogIn,
  Bell,
  Share2,
  Plus,
  Trash2,
  MessageCircle,
  Home,
  Compass,
  UserCircle,
  Menu,
  Sparkles
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { GoogleGenAI, FunctionDeclaration, Type } from "@google/genai";
import { SHEJIRE_DB, JETI_ATA_LABELS } from './constants';
import { Language, ShejireData, Zhuz, Tribe, UserProfile, Notification } from './types';
import Onboarding from './components/Onboarding';
import AuthModal from './components/AuthModal';
import FeedSection from './components/FeedSection';
import ProfileSection from './components/ProfileSection';
import NotificationSection from './components/NotificationSection';
import MessagesSection from './components/MessagesSection';
import PeopleSection from './components/PeopleSection';
import EventsSection from './components/EventsSection';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { calculateBadges } from './utils/mockData';
import { auth, db, handleFirestoreError, OperationType, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User as FirebaseUser, collection, doc, setDoc, onSnapshot, getDocs, query, where, orderBy, limit, getDocFromServer, DEMO_MODE, supabase, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from './firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const AI_SYSTEM_INSTRUCTION = `
Ты — ИИ-генеалог и автоматический администратор "Интерактивного дерева" на сайте «AI SHEJIRE».
Твоя миссия — помогать пользователям идентифицировать их род (Ру), ветвь и восстановить 7 поколений (Жеті Ата).

ТВОИ ЗАДАЧИ:
1. Находить принадлежность к роду по имени предка или историческим фактам.
2. Задавать наводящие вопросы (из какого региона родом дедушка/прадедушка, какие имена предков известны, какой уран или тамга, какие семейные предания есть), чтобы точно определить род и жуз.
3. Помогать шаг за шагом восстановить 7 поколений (Жеті Ата).
4. Опираться на достоверные исторические источники и базы данных казахских родов.
5. Если пользователь называет имя известного батыра, бия или исторической личности в своих предках, автоматически связывать его с соответствующим родом (например, если предок Райымбек батыр -> род Албан).
6. Объяснять структуру дерева (Жуз -> Тайпа -> Ру -> Ата).
7. ВАЖНО: Когда ты определишь Жуз, Род (Ру) или имена предков пользователя, ОБЯЗАТЕЛЬНО вызови функцию updateShejire, чтобы обновить его интерактивное дерево.

Ты отвечаешь на казахском и русском языках. Всегда будь вежлив, используй обращение "Бауырым" (Брат) или "Қарындасым" (Сестра) по ситуации, веди диалог как мудрый Ақсақал (старец), который знает наизусть всю степную историю.
`;

const updateShejireFunctionDeclaration: FunctionDeclaration = {
  name: "updateShejire",
  description: "Update the user's interactive genealogical tree (My Shejire) when you have identified their Zhuz, clan, or ancestors.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      zhuzId: {
        type: Type.STRING,
        description: "The ID of the Zhuz: 'uly', 'orta', 'kishi', or 'special'. Leave empty if unknown."
      },
      clanName: {
        type: Type.STRING,
        description: "The name of the clan (Ру) or tribe (Тайпа). e.g., 'Арғын', 'Дулат', 'Адай'."
      },
      ancestors: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Array of exactly 8 strings representing the 7 ancestors (Жеті Ата) starting from the user themselves. Index 0: User, 1: Father, 2: Grandfather, etc. Leave empty strings for unknown ancestors."
      },
      children: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Array of strings representing the user's children. Leave empty if unknown."
      }
    }
  }
};

export default function App() {
  const [lang, setLang] = useState<Language>('rus');
  const [activeTab, setActiveTab] = useState<'home' | 'feed' | 'profile' | 'catalog' | 'tree' | 'my' | 'add' | 'about' | 'messages' | 'people' | 'notifications' | 'events'>('home');
  const [messageRecipient, setMessageRecipient] = useState<UserProfile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZhuz, setSelectedZhuz] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [allShejires, setAllShejires] = useState<ShejireData[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('user_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [viewingProfile, setViewingProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authDebug, setAuthDebug] = useState<{ url: string; user: any; hasSession: boolean; error?: string | null; errorDescription?: string | null; code?: string | null } | null>(null);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('debugAuth') === '1') {
        sessionStorage.setItem('debugAuth', '1');
      }

      const readParams = (raw: string) => {
        const params = new URLSearchParams(raw);
        const error = params.get('error');
        const errorDescription = params.get('error_description');
        const errorCode = params.get('error_code');
        return { error, errorDescription, errorCode };
      };

      const fromSearch = readParams(url.searchParams.toString());
      const fromHash = url.hash.startsWith('#') ? readParams(url.hash.slice(1)) : { error: null, errorDescription: null, errorCode: null };
      const error = fromSearch.error || fromHash.error;
      const errorDescription = fromSearch.errorDescription || fromHash.errorDescription;
      const errorCode = fromSearch.errorCode || fromHash.errorCode;

      if (error) {
        const details = [
          errorCode ? `code: ${errorCode}` : null,
          errorDescription ? `details: ${decodeURIComponent(errorDescription.replace(/\+/g, ' '))}` : null
        ].filter(Boolean).join('\n');

        alert(
          `Ошибка входа через Google (Supabase).\n${details}\n\nЧаще всего причина: неверный Google Client Secret/ID или не добавлен redirect URI в Google Cloud (https://<project>.supabase.co/auth/v1/callback).\nПроверьте также Supabase → Authentication → URL Configuration (Site URL и Redirect URLs).`
        );

        url.searchParams.delete('error');
        url.searchParams.delete('error_description');
        url.searchParams.delete('error_code');
        url.hash = '';
        window.history.replaceState({}, document.title, `${url.pathname}${url.search}`);
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    const enabled = typeof window !== 'undefined' && sessionStorage.getItem('debugAuth') === '1';
    if (!enabled) {
      setAuthDebug(null);
      return;
    }

    const update = async () => {
      try {
        const url = new URL(window.location.href);
        const { data } = await supabase.auth.getSession();
        setAuthDebug({
          url: window.location.href,
          user: data.session?.user || null,
          hasSession: !!data.session,
          error: url.searchParams.get('error'),
          errorDescription: url.searchParams.get('error_description'),
          code: url.searchParams.get('code')
        });
      } catch {
        setAuthDebug({
          url: window.location.href,
          user: null,
          hasSession: false,
          error: null,
          errorDescription: null,
          code: null
        });
      }
    };

    update();
    const { data } = supabase.auth.onAuthStateChange(() => update());
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    if (!user) {
      setShowOnboarding(false);
      return;
    }
    if (!userProfile && !localStorage.getItem('onboarding_started')) {
      setShowOnboarding(true);
      localStorage.setItem('onboarding_started', 'true');
    }
  }, [authChecked, user, userProfile]);

  // My Shejire State
  const [myShejire, setMyShejire] = useState<ShejireData>(() => {
    const saved = localStorage.getItem('my_shejire');
    return saved ? JSON.parse(saved) : {
      zhuzId: '',
      tribeId: '',
      clanName: '',
      ancestors: Array(8).fill(''),
      children: []
    };
  });

  const saveProfileToDb = useCallback((profile: UserProfile, uid: string, fallbackName?: string) => {
    const normalizedProfile = {
      ...profile,
      id: uid,
      name: profile.name || fallbackName || '',
      badges: profile.badges?.length ? profile.badges : calculateBadges(profile),
      verified: profile.verified ?? false,
      updatedAt: Date.now()
    };
    const path = `users/${uid}`;
    setDoc(doc(db, 'users', uid), normalizedProfile, { merge: true })
      .catch(err => handleFirestoreError(err, OperationType.UPDATE, path));
    return normalizedProfile;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthChecked(true);
      const debugAuth = typeof window !== 'undefined' && (
        new URL(window.location.href).searchParams.get('debugAuth') === '1' ||
        sessionStorage.getItem('debugAuth') === '1'
      );
      if (debugAuth) {
        console.log('[auth] state changed', {
          uid: currentUser?.uid || null,
          email: currentUser?.email || null,
          displayName: currentUser?.displayName || null
        });
      }
      if (currentUser) {
        setShowOnboarding(false);
        localStorage.removeItem('onboarding_started');
        setUserProfile(prev => {
          const updated = { 
            ...prev, 
            id: currentUser.uid,
            name: prev?.name || currentUser.displayName || '',
            photo: prev?.photo || currentUser.photoURL || ''
          };
          if (prev) {
            localStorage.setItem('user_profile', JSON.stringify(updated));
          }
          return updated;
        });

        const profilePath = `users/${currentUser.uid}`;
        const profileRef = doc(db, 'users', currentUser.uid);
        getDocFromServer(profileRef).then((snapshot) => {
          if (snapshot.exists()) {
            const remoteProfile = snapshot.data() as UserProfile;
            const syncedProfile = {
              ...remoteProfile,
              id: currentUser.uid,
              name: remoteProfile.name || currentUser.displayName || '',
              photo: remoteProfile.photo || currentUser.photoURL || ''
            };
            setUserProfile(syncedProfile);
            localStorage.setItem('user_profile', JSON.stringify(syncedProfile));
            return;
          }
          setUserProfile(prev => {
            const baseProfile: UserProfile = prev || {
              id: currentUser.uid,
              name: currentUser.displayName || '',
              photo: currentUser.photoURL || '',
              zhuzId: '',
              tribeId: '',
              clanName: '',
              region: '',
              jetiAta: Array.from({ length: 7 }, (_, i) => ({ level: i + 1, name: '' })),
              badges: [],
              verified: false,
              relatives: [],
              following: [],
              followers: [],
              followingClans: []
            };
            const normalizedProfile = saveProfileToDb(baseProfile, currentUser.uid, currentUser.displayName || '');
            if (currentUser.photoURL) {
              normalizedProfile.photo = currentUser.photoURL;
            }
            localStorage.setItem('user_profile', JSON.stringify(normalizedProfile));
            return normalizedProfile;
          });
        }).catch(err => handleFirestoreError(err, OperationType.GET, profilePath));

        const q = query(collection(db, 'shejire'), where('userId', '==', currentUser.uid));
        const path = 'shejire';
        getDocs(q).then((snapshot) => {
          if (!snapshot.empty) {
            const data = snapshot.docs[0].data() as ShejireData;
            const ancestors = Array.isArray(data.ancestors)
              ? (data.ancestors.length === 7 ? ['', ...data.ancestors] : data.ancestors)
              : Array(8).fill('');
            setMyShejire({ ...data, ancestors, id: snapshot.docs[0].id });
            
            setUserProfile(prev => {
              if (prev) {
                const updated = { ...prev, verified: data.verified || false };
                localStorage.setItem('user_profile', JSON.stringify(updated));
                return updated;
              }
              return prev;
            });
          }
        }).catch(err => handleFirestoreError(err, OperationType.GET, path));
      } else {
        setUserProfile(null);
        setViewingProfile(null);
        setNotifications([]);
        localStorage.removeItem('user_profile');
        localStorage.removeItem('onboarding_started');
      }
    });

    // Fetch all shejires for the global tree
    const path = 'shejire';
    const unsubShejires = onSnapshot(collection(db, path), (snapshot) => {
      const shejires: ShejireData[] = [];
      snapshot.forEach((doc) => {
        shejires.push({ ...doc.data(), id: doc.id } as ShejireData);
      });
      setAllShejires(shejires);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => {
      unsubscribe();
      unsubShejires();
    };
  }, [saveProfileToDb]);

  useEffect(() => {
    // Only fetch notifications if we have a logged-in user and their profile ID matches
    if (!user || !userProfile?.id || user.uid !== userProfile.id) {
      setNotifications([]);
      return;
    }

    const path = 'notifications';
    const q = query(
      collection(db, path),
      where('userId', '==', user.uid), // Use user.uid directly for security
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Notification));
      setNotifications(fetched);
    }, (error) => {
      // Use the error handler as instructed
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user, userProfile?.id]);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    localStorage.setItem('my_shejire', JSON.stringify(myShejire));
    
    // Sync to Firebase if logged in
    const ancestorsToStore = Array.isArray(myShejire.ancestors)
      ? (myShejire.ancestors.length >= 8 ? myShejire.ancestors.slice(1, 8) : myShejire.ancestors.slice(0, 7))
      : [];
    if (user && ancestorsToStore.some(a => String(a || '').trim() !== '')) {
      const docId = myShejire.id || user.uid;
      const path = `shejire/${docId}`;
      const docRef = doc(collection(db, 'shejire'), docId);
      setDoc(docRef, {
        ...myShejire,
        ancestors: ancestorsToStore,
        userId: user.uid,
        userName: user.displayName || '',
        createdAt: myShejire.createdAt || Date.now()
      }, { merge: true }).catch(err => handleFirestoreError(err, OperationType.WRITE, path));
    }
  }, [myShejire, user]);

  const handleSaveMyShejire = useCallback(async () => {
    localStorage.setItem('my_shejire', JSON.stringify(myShejire));
    if (!user) return;
    const ancestorsToStore = Array.isArray(myShejire.ancestors)
      ? (myShejire.ancestors.length >= 8 ? myShejire.ancestors.slice(1, 8) : myShejire.ancestors.slice(0, 7))
      : [];
    const docId = myShejire.id || user.uid;
    const path = `shejire/${docId}`;
    const docRef = doc(collection(db, 'shejire'), docId);
    try {
      await setDoc(docRef, {
        ...myShejire,
        ancestors: ancestorsToStore,
        userId: user.uid,
        userName: user.displayName || '',
        createdAt: myShejire.createdAt || Date.now()
      }, { merge: true });

      const jetiAta = ancestorsToStore.map((name, idx) => ({ level: idx + 1, name }));
      const profilePatch = {
        zhuzId: myShejire.zhuzId,
        tribeId: myShejire.tribeId,
        clanName: myShejire.clanName,
        jetiAta,
        updatedAt: Date.now()
      };
      if (userProfile) {
        const updatedProfile = { ...userProfile, ...profilePatch } as any;
        setUserProfile(updatedProfile);
        localStorage.setItem('user_profile', JSON.stringify(updatedProfile));
      }
      await setDoc(doc(db, 'users', user.uid), profilePatch as any, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [myShejire, user]);

  const handleLogin = async () => {
    if (DEMO_MODE) {
      alert('Не настроены переменные Supabase. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, затем перезапустите проект.');
      return;
    }
    setAuthModalOpen(true);
  };

  const handleGoogleLogin = async () => {
    if (DEMO_MODE) {
      throw new Error('Не настроены переменные Supabase. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, затем перезапустите проект.');
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('Unsupported provider') || message.includes('provider is not enabled')) {
        throw new Error('В Supabase не включен вход через Google. Откройте Supabase Dashboard → Authentication → Providers → Google и включите провайдер.');
      }
      throw error;
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    if (DEMO_MODE) {
      throw new Error('Не настроены переменные Supabase. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, затем перезапустите проект.');
    }
    await signInWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
  };

  const handleEmailSignUp = async (email: string, password: string) => {
    if (DEMO_MODE) {
      throw new Error('Не настроены переменные Supabase. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, затем перезапустите проект.');
    }
    const result = await createUserWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
    if (!result.data?.session) {
      alert('Регистрация завершена. Проверьте почту: нужно подтвердить email, затем войдите.');
    }
  };

  const handleResetPassword = async (email: string) => {
    if (DEMO_MODE) {
      throw new Error('Не настроены переменные Supabase. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, затем перезапустите проект.');
    }
    await sendPasswordResetEmail(auth, email);
    setAuthModalOpen(false);
    alert('Ссылка для сброса пароля отправлена на почту (если email зарегистрирован).');
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setMyShejire({
        zhuzId: '',
        tribeId: '',
        clanName: '',
        ancestors: Array(8).fill(''),
        children: []
      });
      setUserProfile(null);
      setViewingProfile(null);
      setNotifications([]);
      localStorage.removeItem('user_profile');
      localStorage.removeItem('onboarding_started');
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleFollow = async (targetUserId: string) => {
    if (!user || !userProfile) return;
    if (targetUserId === user.uid) return;

    const myProfileRef = doc(db, 'users', user.uid);
    const targetProfileRef = doc(db, 'users', targetUserId);

    const myFollowing = [...(userProfile.following || [])];
    if (!myFollowing.includes(targetUserId)) {
      myFollowing.push(targetUserId);
      
      const updatedMyProfile = { ...userProfile, following: myFollowing };
      setUserProfile(updatedMyProfile);
      localStorage.setItem('user_profile', JSON.stringify(updatedMyProfile));
      
      await setDoc(myProfileRef, { following: myFollowing }, { merge: true });
      
      const targetSnap = await getDocFromServer(targetProfileRef);
      if (targetSnap.exists()) {
        const targetData = targetSnap.data() as UserProfile;
        const targetFollowers = [...(targetData.followers || [])];
        if (!targetFollowers.includes(user.uid)) {
          targetFollowers.push(user.uid);
          await setDoc(targetProfileRef, { followers: targetFollowers }, { merge: true });
          if (viewingProfile?.id === targetUserId) {
            setViewingProfile({ ...targetData, followers: targetFollowers });
          }
        }
      }

      const notifRef = doc(collection(db, 'notifications'));
      await setDoc(notifRef, {
        userId: targetUserId,
        fromId: user.uid,
        fromName: userProfile.name,
        type: 'system',
        content: t("сізге жазылды", "подписался на вас"),
        read: false,
        createdAt: Date.now()
      });
    }
  };

  const handleUnfollow = async (targetUserId: string) => {
    if (!user || !userProfile) return;

    const myProfileRef = doc(db, 'users', user.uid);
    const targetProfileRef = doc(db, 'users', targetUserId);

    const myFollowing = (userProfile.following || []).filter(id => id !== targetUserId);
    
    const updatedMyProfile = { ...userProfile, following: myFollowing };
    setUserProfile(updatedMyProfile);
    localStorage.setItem('user_profile', JSON.stringify(updatedMyProfile));
    
    await setDoc(myProfileRef, { following: myFollowing }, { merge: true });
    
    const targetSnap = await getDocFromServer(targetProfileRef);
    if (targetSnap.exists()) {
      const targetData = targetSnap.data() as UserProfile;
      const targetFollowers = (targetData.followers || []).filter(id => id !== user.uid);
      await setDoc(targetProfileRef, { followers: targetFollowers }, { merge: true });
      if (viewingProfile?.id === targetUserId) {
        setViewingProfile({ ...targetData, followers: targetFollowers });
      }
    }
  };

  const t = (kaz: string, rus: string, eng?: string) => {
    if (lang === 'kaz') return kaz;
    if (lang === 'rus') return rus;
    return eng || rus;
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...chatMessages, { role: 'user', text: userMsg }].map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: `${AI_SYSTEM_INSTRUCTION}\n\nТекущий язык пользователя: ${lang === 'kaz' ? 'Казахский' : 'Русский'}\n\nТекущее состояние дерева пользователя:\nЖуз: ${myShejire.zhuzId || 'Неизвестно'}\nРод: ${myShejire.clanName || 'Неизвестно'}\nПредки: ${myShejire.ancestors.join(', ') || 'Неизвестно'}\nДети: ${(myShejire.children || []).join(', ') || 'Нет'}`,
          tools: [{ functionDeclarations: [updateShejireFunctionDeclaration] }]
        }
      });

      const functionCalls = response.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        const call = functionCalls[0];
        if (call.name === 'updateShejire') {
          const args = call.args as any;
          setMyShejire(prev => {
            const newAncestors = [...prev.ancestors];
            if (args.ancestors && Array.isArray(args.ancestors)) {
              for (let i = 0; i < 8; i++) {
                if (args.ancestors[i]) newAncestors[i] = args.ancestors[i];
              }
            }
            return {
              ...prev,
              zhuzId: args.zhuzId || prev.zhuzId,
              clanName: args.clanName || prev.clanName,
              ancestors: newAncestors,
              children: args.children || prev.children || []
            };
          });
          
          setChatMessages(prev => [
            ...prev, 
            { role: 'model', text: response.text || t("Мен сіздің шежіреңізді жаңарттым. 'Менің шежірем' бөлімінен көре аласыз.", "Я обновил ваше дерево. Вы можете посмотреть его в разделе 'Моё дерево'.") }
          ]);
        }
      } else {
        setChatMessages(prev => [...prev, { role: 'model', text: response.text || '' }]);
      }
    } catch (error) {
      console.error("AI Error:", error);
      setChatMessages(prev => [...prev, { role: 'model', text: "Кешіріңіз, қате орын алды. Извините, произошла ошибка." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const exportShejire = async () => {
    const element = document.getElementById('shejire-card');
    if (!element) return;
    try {
      const dataUrl = await toPng(element, { backgroundColor: '#0A0C10' });
      const link = document.createElement('a');
      link.download = 'shejire.png';
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export image', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#F0ECD8] font-sans selection:bg-[#C8A84B] selection:text-black">
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
        onGoogle={handleGoogleLogin}
        t={t}
      />
      {authDebug && (
        <div className="fixed top-20 left-4 z-[100] bg-black/80 border border-white/10 rounded-xl p-3 text-[10px] text-white/80 w-[360px]">
          <div className="font-bold text-white mb-1">AUTH DEBUG</div>
          <div className="break-all">url: {authDebug.url}</div>
          <div>hasSession: {String(authDebug.hasSession)}</div>
          <div className="break-all">user.id: {authDebug.user?.id || 'null'}</div>
          <div className="break-all">user.email: {authDebug.user?.email || 'null'}</div>
          <div className="break-all">code: {authDebug.code || 'null'}</div>
          <div className="break-all">error: {authDebug.error || 'null'}</div>
          <div className="break-all">error_description: {authDebug.errorDescription || 'null'}</div>
        </div>
      )}
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0A0C10]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2.5 cursor-pointer group"
            onClick={() => setActiveTab('home')}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C8A84B] to-[#E5C76B] flex items-center justify-center text-black font-bold text-lg group-hover:scale-110 transition-transform shadow-lg shadow-[#C8A84B]/20">
              Ш
            </div>
            <span className="text-lg font-serif tracking-widest font-bold hidden sm:inline">AI SHEJIRE</span>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-[11px] uppercase tracking-[0.2em] font-bold">
            {[
              { id: 'feed', kaz: 'Лента', rus: 'Лента', icon: Compass },
              { id: 'people', kaz: 'Адамдар', rus: 'Люди', icon: Users },
              { id: 'messages', kaz: 'Хабарлама', rus: 'Сообщения', icon: MessageCircle },
              { id: 'events', kaz: 'Мерекелер', rus: 'События', icon: Globe },
              { id: 'catalog', kaz: 'Рулар', rus: 'Роды', icon: Search },
              { id: 'tree', kaz: 'Шежіре', rus: 'Дерево', icon: TreePine },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'feed' || item.id === 'messages') {
                    if (!user) {
                      handleLogin();
                      return;
                    }
                    if (!userProfile) {
                      setShowOnboarding(true);
                      return;
                    }
                  }
                  setActiveTab(item.id as any);
                }}
                className={cn(
                  "hover:text-[#C8A84B] transition-colors relative py-1 flex items-center gap-1.5",
                  activeTab === item.id ? "text-[#C8A84B]" : "text-white/50"
                )}
              >
                <item.icon size={14} />
                {t(item.kaz, item.rus)}
                {activeTab === item.id && (
                  <motion.div layoutId="nav-underline" className="absolute -bottom-[1px] left-0 right-0 h-0.5 bg-[#C8A84B]" />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="flex bg-white/5 rounded-full p-0.5">
              {(['kaz', 'rus'] as const).map(l => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[10px] font-bold transition-all",
                    lang === l ? "bg-[#C8A84B] text-black" : "text-white/30 hover:text-white"
                  )}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Notifications */}
            <button
              onClick={() => {
                if (!user) {
                  handleLogin();
                } else if (!userProfile) {
                  setShowOnboarding(true);
                  } else {
                  setActiveTab('notifications' as any);
                  }
                }}
              className="relative p-2 hover:bg-white/5 rounded-xl transition-colors hidden sm:block"
            >
              <Bell size={18} className={activeTab === 'notifications' ? "text-[#C8A84B]" : "text-white/40"} />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 text-white text-[8px] font-bold flex items-center justify-center rounded-full border-2 border-[#0A0C10]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* User Menu */}
            {user ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-white/5 transition-all group"
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 group-hover:border-[#C8A84B]/40 transition-all">
                    {userProfile?.photo || user.photoURL ? (
                      <img src={userProfile?.photo || user.photoURL!} alt={userProfile?.name || ''} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full bg-[#C8A84B]/10 flex items-center justify-center">
                        <User size={14} className="text-[#C8A84B]" />
                      </div>
                    )}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-white/80 max-w-[100px] truncate">
                    {userProfile?.name || user.displayName || t('Пайдаланушы', 'Пользователь')}
                  </span>
                  <ChevronDown size={14} className={cn("text-white/40 transition-transform", profileMenuOpen && "rotate-180")} />
                </button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-56 bg-[#151921] border border-white/10 rounded-2xl shadow-2xl py-2 z-50"
                    >
                      <div className="px-4 py-3 border-b border-white/5 mb-2">
                        <p className="text-sm font-bold text-white truncate">
                          {userProfile?.name || user.displayName}
                        </p>
                        <p className="text-xs text-white/40 truncate">
                          {user.email}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          if (!userProfile) {
                            setShowOnboarding(true);
                          } else {
                            setViewingProfile(null);
                            setActiveTab('profile');
                          }
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-white/80 hover:bg-white/5 hover:text-[#C8A84B] transition-colors flex items-center gap-3"
                      >
                        <UserCircle size={16} />
                        {t('Менің профилім', 'Мой профиль')}
                      </button>

                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setActiveTab('my' as any);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-white/80 hover:bg-white/5 hover:text-[#C8A84B] transition-colors flex items-center gap-3"
                      >
                        <TreePine size={16} />
                        {t('Менің шежірем', 'Моя родословная')}
                      </button>

                      <div className="h-px bg-white/5 my-2" />

                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-400/10 transition-colors flex items-center gap-3"
                      >
                        <LogOut size={16} />
                        {t('Шығу', 'Выйти')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#C8A84B] to-[#E5C76B] text-black text-[10px] font-bold uppercase tracking-widest rounded-xl hover:scale-105 transition-transform shadow-lg shadow-[#C8A84B]/10"
              >
                <LogIn size={13} />
                <span className="hidden sm:inline">{t("Кіру", "Войти")}</span>
              </button>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 hover:bg-white/5 rounded-xl transition-colors"
            >
              <Menu size={20} className="text-white/60" />
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden border-t border-white/5 overflow-hidden"
            >
              <div className="p-4 grid grid-cols-2 gap-2">
                {[
                  { id: 'feed', kaz: 'Лента', rus: 'Лента', icon: Compass },
                  { id: 'people', kaz: 'Адамдар', rus: 'Люди', icon: Users },
                  { id: 'messages', kaz: 'Хабарлама', rus: 'Сообщения', icon: MessageCircle },
                  { id: 'events', kaz: 'Мерекелер', rus: 'События', icon: Globe },
                  { id: 'notifications', kaz: 'Хабарлама', rus: 'Уведомления', icon: Bell },
                  { id: 'catalog', kaz: 'Рулар', rus: 'Роды', icon: Search },
                  { id: 'tree', kaz: 'Шежіре', rus: 'Дерево', icon: TreePine },
                  { id: 'profile', kaz: 'Профиль', rus: 'Профиль', icon: UserCircle },
                  { id: 'about', kaz: 'Біз туралы', rus: 'О нас', icon: Info },
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (item.id === 'feed' || item.id === 'messages' || item.id === 'profile') {
                        if (!user) {
                          handleLogin();
                          return;
                        }
                        if (!userProfile) {
                          setShowOnboarding(true);
                          return;
                        }
                      }
                      setActiveTab(item.id as any);
                    }}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all",
                      activeTab === item.id 
                        ? "bg-[#C8A84B]/10 text-[#C8A84B] border border-[#C8A84B]/20" 
                        : "bg-white/5 text-white/40 border border-white/5 hover:bg-white/10"
                    )}
                  >
                    <item.icon size={16} />
                    {t(item.kaz, item.rus)}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-[#0A0C10]/90 backdrop-blur-xl border-t border-white/5">
        <div className="flex items-center justify-around h-16 px-2">
          {[
            { id: 'home', icon: Home, kaz: 'Басты', rus: 'Главная' },
            { id: 'feed', icon: Compass, kaz: 'Лента', rus: 'Лента' },
            { id: 'people', icon: Users, kaz: 'Адамдар', rus: 'Люди' },
            { id: 'messages', icon: MessageCircle, kaz: 'Чат', rus: 'Чат' },
            { id: 'profile', icon: UserCircle, kaz: 'Профиль', rus: 'Меню' },
          ].map(item => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'feed' || item.id === 'messages' || item.id === 'profile') {
                  if (!user) {
                    handleLogin();
                    return;
                  }
                  if (!userProfile) {
                    setShowOnboarding(true);
                    return;
                  }
                }
                setActiveTab(item.id as any);
              }}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all",
                activeTab === item.id ? "text-[#C8A84B]" : "text-white/30"
              )}
            >
              <item.icon size={20} />
              <span className="text-[9px] font-bold">{t(item.kaz, item.rus)}</span>
            </button>
          ))}
        </div>
      </div>

      <main className="pt-16">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <div key="home">
              <HomeSection setActiveTab={setActiveTab} lang={lang} t={t} />
            </div>
          )}
          {activeTab === 'feed' && (
            <div key="feed">
              <FeedSection 
                lang={lang} 
                t={t} 
                userProfile={userProfile} 
                onRequireLogin={handleLogin}
                onViewProfile={(profile) => {
                  setViewingProfile(profile);
                  setActiveTab('profile');
                }}
              />
            </div>
          )}
          {activeTab === 'notifications' && (
            <div key="notifications">
              <NotificationSection 
                lang={lang} 
                t={t} 
                userProfile={userProfile} 
                notifications={notifications}
              />
            </div>
          )}
          {activeTab === 'profile' && (
            <div key="profile">
              <ProfileSection 
                profile={viewingProfile || userProfile} 
                isOwnProfile={!viewingProfile || viewingProfile.id === userProfile?.id}
                lang={lang} 
                t={t} 
                onOpenMyShejire={() => {
                  setViewingProfile(null);
                  setActiveTab('my');
                }}
                onFollow={handleFollow}
                onUnfollow={handleUnfollow}
                currentUser={userProfile}
                onCloseViewing={() => setViewingProfile(null)}
                onViewProfile={(profile) => {
                  setViewingProfile(profile);
                  setActiveTab('profile');
                }}
                onMessage={(profile) => {
                  setMessageRecipient(profile);
                  setActiveTab('messages');
                }}
                onLogout={handleLogout}
                onUpdateProfile={(newProfile) => {
                  const updatedProfile = { 
                    ...newProfile, 
                    badges: calculateBadges(newProfile),
                    updatedAt: Date.now()
                  };
                  setUserProfile(updatedProfile);
                  localStorage.setItem('user_profile', JSON.stringify(updatedProfile));
                  
                  // Sync to myShejire
                  if (newProfile.jetiAta) {
                    const ancestors = Array(8).fill('');
                    newProfile.jetiAta.forEach((a, i) => {
                      if (i < 8) ancestors[i] = a.name;
                    });
                    setMyShejire(prev => ({
                      ...prev,
                      zhuzId: newProfile.zhuzId,
                      tribeId: newProfile.tribeId,
                      clanName: newProfile.clanName,
                      ancestors
                    }));
                  }

                  // Sync to Firestore users collection
                  if (user) {
                    const path = `users/${user.uid}`;
                    setDoc(doc(db, 'users', user.uid), updatedProfile, { merge: true })
                      .catch(err => handleFirestoreError(err, OperationType.UPDATE, path));
                  }
                }}
              />
            </div>
          )}
          {activeTab === 'messages' && (
            <div key="messages">
              <MessagesSection 
                lang={lang} 
                t={t} 
                userProfile={userProfile}
                initialRecipient={messageRecipient}
                onRecipientConsumed={() => setMessageRecipient(null)}
                onViewProfile={(profile) => {
                  setViewingProfile(profile);
                  setActiveTab('profile');
                }}
              />
            </div>
          )}
          {activeTab === 'people' && (
            <div key="people">
              <PeopleSection 
                lang={lang} 
                t={t} 
                userProfile={userProfile}
                onViewProfile={(profile) => {
                  setViewingProfile(profile);
                  setActiveTab('profile');
                }}
                onFollow={handleFollow}
                onUnfollow={handleUnfollow}
                onMessage={(profile) => {
                  setMessageRecipient(profile);
                  setActiveTab('messages');
                }}
              />
            </div>
          )}
          {activeTab === 'events' && (
            <div key="events">
              <EventsSection lang={lang} t={t} userProfile={userProfile} />
            </div>
          )}
          {activeTab === 'catalog' && (
            <div key="catalog">
              <CatalogSection lang={lang} t={t} />
            </div>
          )}
          {activeTab === 'tree' && (
            <div key="tree">
              <TreeSection 
                lang={lang} 
                t={t} 
                allShejires={[...allShejires, ...(myShejire && !user && myShejire.clanName ? [myShejire] : [])]} 
                userProfile={userProfile} 
                myShejire={myShejire}
                setMyShejire={setMyShejire}
                onSaveMyShejire={handleSaveMyShejire}
                exportShejire={exportShejire}
                setIsChatOpen={setIsChatOpen}
                setChatInput={setChatInput}
              />
            </div>
          )}
          {activeTab === 'my' && (
            <div key="my">
              <MyShejireSection
                data={myShejire}
                setData={setMyShejire}
                lang={lang}
                t={t}
                onSave={handleSaveMyShejire}
                onExport={exportShejire}
                onAskAI={() => {
                  setIsChatOpen(true);
                  setChatInput(t('Сәлеметсіз бе! Мен өз руымды білмеймін, табуға көмектесіңізші.', 'Здравствуйте! Я не знаю свой род, помогите мне его найти.'));
                }}
                userProfile={userProfile}
                allShejires={[...allShejires, ...(myShejire && !user && myShejire.clanName ? [myShejire] : [])]}
              />
            </div>
          )}
          {activeTab === 'add' && (
            <div key="add">
              <AddClanSection lang={lang} t={t} />
            </div>
          )}
          {activeTab === 'about' && (
            <div key="about">
              <AboutSection lang={lang} t={t} />
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Onboarding Modal */}
      <AnimatePresence>
        {showOnboarding && (
          <Onboarding 
            lang={lang} 
            t={t} 
            onComplete={(profile) => {
              const normalizedProfile = {
                ...profile,
                id: user?.uid || profile.id,
                name: profile.name || user?.displayName || '',
                badges: profile.badges?.length ? profile.badges : calculateBadges(profile),
                verified: profile.verified ?? false,
                updatedAt: Date.now()
              };
              setUserProfile(normalizedProfile);
              localStorage.setItem('user_profile', JSON.stringify(normalizedProfile));
              if (user?.uid) {
                saveProfileToDb(normalizedProfile, user.uid, user.displayName || '');
              }
              
              // Sync to myShejire
              const ancestors = Array(8).fill('');
              normalizedProfile.jetiAta.forEach((a, i) => {
                if (i < 8) ancestors[i] = a.name;
              });
              
              setMyShejire(prev => ({
                ...prev,
                zhuzId: normalizedProfile.zhuzId,
                tribeId: normalizedProfile.tribeId,
                clanName: normalizedProfile.clanName,
                ancestors
              }));

              setShowOnboarding(false);
              setActiveTab('profile');
              localStorage.removeItem('onboarding_started');
            }} 
          />
        )}
      </AnimatePresence>

      {/* AI Assistant Toggle */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-24 lg:bottom-8 right-6 w-14 h-14 bg-gradient-to-br from-[#C8A84B] to-[#E5C76B] text-black rounded-2xl shadow-2xl shadow-[#C8A84B]/20 flex items-center justify-center hover:scale-110 transition-transform z-40"
      >
        <Sparkles size={24} />
      </button>

      {/* AI Chat Window */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-8 w-[360px] h-[520px] bg-[#151921] border border-white/10 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-white/5 bg-[#C8A84B] text-black flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield size={20} />
                <span className="font-bold tracking-tight">Шежіре Жолбасшысы</span>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="hover:bg-black/10 p-1 rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
              {chatMessages.length === 0 && (
                <div className="text-center py-10 text-white/40 space-y-4">
                  <TreePine size={48} className="mx-auto opacity-20" />
                  <p className="text-sm italic">
                    {t("Армысың, бауырым! Мен саған шежіреңді табуға көмектесемін.", "Приветствую, брат! Я помогу тебе найти твою родословную.")}
                  </p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] p-3 rounded-2xl text-sm",
                    msg.role === 'user' ? "bg-[#C8A84B] text-black" : "bg-white/5 text-[#F0ECD8]"
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-3 rounded-2xl text-sm animate-pulse">...</div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/5 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={t("Сұрақ қойыңыз...", "Задайте вопрос...")}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-[#C8A84B]"
              />
              <button
                onClick={handleSendMessage}
                className="bg-[#C8A84B] text-black p-2 rounded-xl hover:scale-105 transition-transform"
              >
                <Send size={20} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="py-16 border-t border-white/5 mt-20 pb-24 lg:pb-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C8A84B] to-[#E5C76B] flex items-center justify-center text-black font-bold text-sm">
                  Ш
                </div>
                <span className="font-serif tracking-widest font-bold">AI SHEJIRE</span>
              </div>
              <p className="text-white/25 text-sm leading-relaxed">
                {t("Қазақ халқының цифрлық родословнаясы. Өз тегіңізді біліп, туыстарыңызды табыңыз.", "Цифровая родословная казахского народа. Узнайте свой род и найдите родственников.")}
              </p>
            </div>
            <div className="space-y-4">
              <h4 className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40">{t("Бөлімдер", "Разделы")}</h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'feed', kaz: 'Лента', rus: 'Лента' },
                  { id: 'people', kaz: 'Адамдар', rus: 'Люди' },
                  { id: 'catalog', kaz: 'Рулар каталогы', rus: 'Каталог родов' },
                  { id: 'tree', kaz: 'Шежіре ағашы', rus: 'Дерево шежире' },
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as any)}
                    className="text-left text-sm text-white/20 hover:text-[#C8A84B] transition-colors"
                  >
                    {t(item.kaz, item.rus)}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40">{t("Әлеуметтік желілер", "Социальные сети")}</h4>
              <div className="flex gap-3">
                {['Instagram', 'Facebook', 'Telegram', 'YouTube'].map(social => (
                  <a key={social} href="#" className="px-3 py-1.5 bg-white/5 border border-white/5 rounded-lg text-[10px] text-white/25 hover:text-[#C8A84B] hover:border-[#C8A84B]/20 transition-all font-bold">
                    {social}
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-white/15 text-xs">
              © 2026 AI Shejire. {t("Барлық құқықтар қорғалған.", "Все права защищены.")}
            </p>
            <button 
              onClick={() => setActiveTab('about')}
              className="text-white/15 text-xs hover:text-[#C8A84B] transition-colors"
            >
              {t("Жоба туралы", "О проекте")}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

const KAZAKH_PROVERBS = [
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

function HomeSection({ setActiveTab, lang, t }: { setActiveTab: any, lang: Language, t: any }) {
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

function CatalogSection({ lang, t }: { lang: Language, t: any }) {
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
                  <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1">Ұран</div>
                  <div className="text-[#C8A84B] font-bold italic">{tribe.uran}</div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {tribe.clans && (
                <div className="flex flex-wrap gap-2">
                  {tribe.clans.map((c: any, i: number) => {
                    const displayName = typeof c === 'string' ? c : (lang === 'kaz' ? (c.name_kaz || c.name_rus) : (c.name_rus || c.name_kaz));
                    return (
                      <span key={`clan-${i}`} className="px-3 py-1 bg-white/5 rounded-full text-xs text-white/60">
                        {displayName}
                      </span>
                    );
                  })}
                </div>
              )}
              {tribe.subtribes && tribe.subtribes !== tribe.clans && (
                <div className="flex flex-wrap gap-2">
                  {tribe.subtribes.map((c: any, i: number) => {
                    const displayName = typeof c === 'string' ? c : (lang === 'kaz' ? (c.name_kaz || c.name_rus) : (c.name_rus || c.name_kaz));
                    return (
                      <span key={`subtribe-${i}`} className="px-3 py-1 bg-white/5 rounded-full text-xs text-white/60">
                        {displayName}
                      </span>
                    );
                  })}
                </div>
              )}
              <p className="text-sm text-white/40 line-clamp-2 italic">
                {t(tribe.description_kaz || '', tribe.description_rus || '')}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

const ClanNode: React.FC<{ clan: any, lang: Language, allShejires: ShejireData[] }> = ({ clan, lang, allShejires }) => {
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

import InteractiveTree from './components/InteractiveTree';

function TreeSection({ lang, t, allShejires, userProfile, myShejire, setMyShejire, onSaveMyShejire, exportShejire, setIsChatOpen, setChatInput }: { lang: Language, t: any, allShejires: ShejireData[], userProfile: UserProfile | null, myShejire: ShejireData, setMyShejire: any, onSaveMyShejire: () => Promise<void>, exportShejire: () => void, setIsChatOpen: (open: boolean) => void, setChatInput: (input: string) => void }) {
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

function MyShejireSection({ data, setData, lang, t, onSave, onExport, onAskAI, userProfile, allShejires }: { data: ShejireData, setData: any, lang: Language, t: any, onSave: () => Promise<void>, onExport: () => void, onAskAI: () => void, userProfile: UserProfile | null, allShejires: ShejireData[] }) {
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

function AddClanSection({ lang, t }: { lang: Language, t: any }) {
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

function AboutSection({ lang, t }: { lang: Language, t: any }) {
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
