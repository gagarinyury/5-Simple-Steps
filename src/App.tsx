/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ArrowLeft, 
  Brain, 
  Heart, 
  Target, 
  Sparkles,
  Clock,
  Mic,
  MicOff,
  Globe,
  Loader2,
  MessageSquareQuote,
  ChevronDown,
  History,
  Trophy,
  CheckCircle2,
  ShieldAlert,
  Coffee,
  Star,
  Zap,
  CloudLightning,
  Anchor,
  Lock,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

const WORKER_URL = 'https://one-step-ai.yurcheg13.workers.dev';
const TRIAL_DAYS = 7;
const FREE_DAILY_LIMIT = 3;

type Language = 'en' | 'ru' | 'fr' | 'es';
type Step = 'onboarding' | 'task' | 'emotion' | 'contrast' | 'obstacle' | 'compassion' | 'plan' | 'result' | 'history' | 'pro';

interface HistoryItem {
  id: string;
  task: string;
  date: string;
  time: string;
}

interface AppData {
  task: string;
  emotion: string;
  benefit: string;
  obstacle: string;
  planAction: string;
  aiAdvice?: string;
}

const TRANSLATIONS = {
  en: {
    title: "ONE STEP",
    subtitle: "Scientific Protocol v1.1",
    task_q: "What are you putting off?",
    task_p: "Just name the task. No pressure to finish it yet.",
    task_h: "e.g., Write the report...",
    emotion_q: "How does it feel?",
    emotion_p: "Labeling the emotion reduces its power over you.",
    contrast_q: "Imagine it's done.",
    contrast_p: "What's the best thing about having this finished?",
    contrast_h: "e.g., The weight off my shoulders...",
    obstacle_q: "What's the real obstacle?",
    obstacle_p: "What is the main thing stopping you right now?",
    obstacle_h: "e.g., I don't know where to start...",
    compassion_q: "Take a breath.",
    compassion_p: (task: string) => `I've been putting off "${task}", and that is okay. I'm human, and I'm ready to try one tiny step now.`,
    compassion_btn: "Get AI Insight",
    ai_q: "AI Insight",
    ai_p: "Generating a personalized perspective for you...",
    plan_q: "The \"Right Now\" Plan",
    plan_p: "Procrastination is an emotional hurdle. Let's break it by starting for just 1 minute.",
    plan_then: "I will start right now by...",
    plan_h_then: "e.g., opening the document and writing one sentence",
    commit: "I'm starting now",
    ready: "Action Mode",
    zeigarnik: "The Zeigarnik effect: once you start, your brain will want to finish.",
    mission: "The Mission",
    first_step: "Your 1-Minute Start",
    start_timer: "I did it!",
    start_over: "New task",
    history_title: "Your Progress",
    history_empty: "No completed steps yet. Start small!",
    custom_emotion: "Custom...",
    next: "Next",
    emotions: {
      fear: "Fear",
      boredom: "Boredom",
      anxiety: "Anxiety",
      overwhelmed: "Overwhelmed",
      guilt: "Guilt",
      resistance: "Resistance"
    },
    onboarding_title: "Stop Procrastinating, Gently.",
    onboarding_p: "A scientific protocol to bypass emotional blocks and start your tasks in just 1 minute.",
    onboarding_btn: "Get Started",
    pro_title: "Lifetime Pro",
    pro_p: "Support the mission and unlock the full scientific toolkit forever.",
    pro_feature_1: "Unlimited AI Coaching",
    pro_feature_2: "Advanced Progress Analytics",
    pro_feature_3: "Data Export & Backup",
    pro_price: "$9.99",
    pro_btn: "Get Lifetime Access",
    pro_monthly_price: "$0.99",
    pro_monthly_btn: "Monthly Subscription",
    pro_restore: "Restore Purchases",
    pro_tag: "LIFETIME",
    pro_active: "Pro Status Active"
  },
  ru: {
    title: "ОДИН ШАГ",
    subtitle: "Научный протокол v1.1",
    task_q: "Что вы откладываете?",
    task_p: "Просто назовите задачу. Пока не нужно её завершать.",
    task_h: "напр., Написать отчёт...",
    emotion_q: "Что вы чувствуете?",
    emotion_p: "Называние эмоции снижает её власть над вами.",
    contrast_q: "Представьте, что всё готово.",
    contrast_p: "Что самое лучшее в том, что это будет завершено?",
    contrast_h: "напр., Груз с плеч...",
    obstacle_q: "В чем реальное препятствие?",
    obstacle_p: "Что мешает вам прямо сейчас?",
    obstacle_h: "напр., Не знаю, с чего начать...",
    compassion_q: "Сделайте вдох.",
    compassion_p: (task: string) => `Я откладывал "${task}", и это нормально. Я человек, и я готов сделать один крошечный шаг прямо сейчас.`,
    compassion_btn: "Получить совет ИИ",
    ai_q: "Совет ИИ",
    ai_p: "Генерируем персональный взгляд для вас...",
    plan_q: "План «Прямо сейчас»",
    plan_p: "Прокрастинация — это эмоциональный барьер. Давайте преодолеем его, начав всего на 1 минуту.",
    plan_then: "Я начну прямо сейчас с того, что...",
    plan_h_then: "напр., открою документ и напишу одно предложение",
    commit: "Я начинаю",
    ready: "Время действовать",
    zeigarnik: "Эффект Зейгарник: как только вы начнете, мозг захочет закончить.",
    mission: "Миссия",
    first_step: "Ваш 1-минутный старт",
    start_timer: "Я это сделал!",
    start_over: "Новая задача",
    history_title: "Ваш прогресс",
    history_empty: "Пока нет завершенных шагов. Начните с малого!",
    custom_emotion: "Свой вариант...",
    next: "Далее",
    emotions: {
      fear: "Страх",
      boredom: "Скука",
      anxiety: "Тревога",
      overwhelmed: "Перегруз",
      guilt: "Вина",
      resistance: "Сопротивление"
    },
    onboarding_title: "Побеждайте прокрастинацию мягко.",
    onboarding_p: "Научный протокол для обхода эмоциональных блоков и старта задач всего за 1 минуту.",
    onboarding_btn: "Начать",
    pro_title: "Вечный Pro",
    pro_p: "Поддержите проект и откройте полный набор инструментов навсегда.",
    pro_feature_1: "Безлимитный ИИ-коучинг",
    pro_feature_2: "Расширенная аналитика прогресса",
    pro_feature_3: "Экспорт и бэкап данных",
    pro_price: "990 ₽",
    pro_btn: "Купить навсегда",
    pro_monthly_price: "99 ₽",
    pro_monthly_btn: "Подписка на месяц",
    pro_restore: "Восстановить покупки",
    pro_tag: "LIFETIME",
    pro_active: "Статус Pro активен"
  },
  fr: {
    title: "UN PAS",
    subtitle: "Protocole Scientifique v1.1",
    task_q: "Qu'est-ce que vous remettez à plus tard ?",
    task_p: "Nommez simplement la tâche. Pas de pression pour la finir maintenant.",
    task_h: "ex: Écrire ce rapport...",
    emotion_q: "Qu'est-ce que vous ressentez ?",
    emotion_p: "Nommer l'émotion réduit son pouvoir sur vous.",
    contrast_q: "Imaginez que c'est fait.",
    contrast_p: "Quelle est la meilleure chose une fois terminé ?",
    contrast_h: "ex: Un poids en moins...",
    obstacle_q: "Quel est le véritable obstacle ?",
    obstacle_p: "Qu'est-ce qui vous arrête en ce moment ?",
    obstacle_h: "ex: Je ne sais pas par où commencer...",
    compassion_q: "Prenez une respiration.",
    compassion_p: (task: string) => `J'ai repoussé "${task}", et c'est correct. Je suis humain, et je suis prêt à faire un tout petit pas maintenant.`,
    compassion_btn: "Obtenir l'avis de l'IA",
    ai_q: "Avis de l'IA",
    ai_p: "Génération d'une perspective personnalisée...",
    plan_q: "Le Plan \"Maintenant\"",
    plan_p: "La procrastination est un obstacle émotionnel. Brisons-le en commençant pendant seulement 1 minute.",
    plan_then: "Je vais commencer maintenant par...",
    plan_h_then: "ex: ouvrir le document et écrire une phrase",
    commit: "Je commence maintenant",
    ready: "Mode Action",
    zeigarnik: "L'effet Zeigarnik : une fois commencé, votre cerveau voudra finir.",
    mission: "La Mission",
    first_step: "Votre Départ d'une Minute",
    start_timer: "Je l'ai fait !",
    start_over: "Nouvelle tâche",
    history_title: "Votre Progrès",
    history_empty: "Pas encore d'étapes terminées. Commencez petit !",
    custom_emotion: "Personnalisé...",
    next: "Suivant",
    emotions: {
      fear: "Peur",
      boredom: "Ennui",
      anxiety: "Anxiété",
      overwhelmed: "Submergé",
      guilt: "Culpabilité",
      resistance: "Résistance"
    },
    onboarding_title: "Vaincre la procrastination, en douceur.",
    onboarding_p: "Un protocole scientifique pour contourner les blocages émotionnels et commencer vos tâches en seulement 1 minute.",
    onboarding_btn: "Commencer",
    pro_title: "Lifetime Pro",
    pro_p: "Soutenez la mission et débloquez la boîte à outils scientifique complète pour toujours.",
    pro_feature_1: "Coaching IA Illimité",
    pro_feature_2: "Analyses de Progrès Avancées",
    pro_feature_3: "Exportation et Sauvegarde",
    pro_price: "9,99 €",
    pro_btn: "Accès à Vie",
    pro_monthly_price: "0,99 €",
    pro_monthly_btn: "Abonnement Mensuel",
    pro_restore: "Restaurer les achats",
    pro_tag: "LIFETIME",
    pro_active: "Statut Pro Actif"
  },
  es: {
    title: "UN PASO",
    subtitle: "Protocolo Científico v1.1",
    task_q: "¿Qué estás postergando?",
    task_p: "Solo nombra la tarea. Sin presión para terminarla todavía.",
    task_h: "ej: Escribir ese informe...",
    emotion_q: "¿Cómo se siente?",
    emotion_p: "Etiquetar la emoción reduce su poder sobre ti.",
    contrast_q: "Imagina que está hecho.",
    contrast_p: "¿Qué es lo mejor de haber terminado esto?",
    contrast_h: "ej: Un peso menos de encima...",
    obstacle_q: "¿Cuál es el obstáculo real?",
    obstacle_p: "¿Qué es lo principal que te detiene ahora mismo?",
    obstacle_h: "ej: No sé por dónde empezar...",
    compassion_q: "Toma un respiro.",
    compassion_p: (task: string) => `He estado postergando "${task}", y eso está bien. Soy humano y estoy listo para dar un pequeño paso ahora.`,
    compassion_btn: "Obtener perspectiva de IA",
    ai_q: "Perspectiva de IA",
    ai_p: "Generando una perspectiva personalizada para ti...",
    plan_q: "El Plan \"Ahora Mismo\"",
    plan_p: "La procrastinación es un obstáculo emocional. Vamos a romperlo empezando solo por 1 minuto.",
    plan_then: "Empezaré ahora mismo por...",
    plan_h_then: "ej: abrir el documento y escribir una frase",
    commit: "Empiezo ahora",
    ready: "Modo Acción",
    zeigarnik: "El efecto Zeigarnik: una vez que empiezas, tu cerebro querrá terminar.",
    mission: "La Misión",
    first_step: "Tu Inicio de 1 Minuto",
    start_timer: "¡Lo logré!",
    start_over: "Nueva tarea",
    history_title: "Tu Progreso",
    history_empty: "Aún no hay pasos completados. ¡Empieza poco a poco!",
    custom_emotion: "Personalizado...",
    next: "Siguiente",
    emotions: {
      fear: "Miedo",
      boredom: "Aburrimiento",
      anxiety: "Ansiedad",
      overwhelmed: "Abrumado",
      guilt: "Culpa",
      resistance: "Resistencia"
    },
    onboarding_title: "Vence la procrastinación, suavemente.",
    onboarding_p: "Un protocolo científico para evitar bloqueos emocionales y comenzar tus tareas en solo 1 minuto.",
    onboarding_btn: "Empezar",
    pro_title: "Lifetime Pro",
    pro_p: "Apoya la misión и desbloquea el kit de herramientas científicas completo para siempre.",
    pro_feature_1: "Coaching de IA Ilimitado",
    pro_feature_2: "Analítica de Progreso Avanzada",
    pro_feature_3: "Exportación y Respaldo",
    pro_price: "$9.99",
    pro_btn: "Acceso de por Vida",
    pro_monthly_price: "$0.99",
    pro_monthly_btn: "Suscripción Mensual",
    pro_restore: "Restaurar compras",
    pro_tag: "LIFETIME",
    pro_active: "Estado Pro Activo"
  }
};

const EMOTIONS = (lang: Language) => [
  { id: 'fear', label: TRANSLATIONS[lang].emotions.fear, icon: ShieldAlert },
  { id: 'boredom', label: TRANSLATIONS[lang].emotions.boredom, icon: Coffee },
  { id: 'anxiety', label: TRANSLATIONS[lang].emotions.anxiety, icon: Zap },
  { id: 'overwhelmed', label: TRANSLATIONS[lang].emotions.overwhelmed, icon: CloudLightning },
  { id: 'guilt', label: TRANSLATIONS[lang].emotions.guilt, icon: Anchor },
  { id: 'resistance', label: TRANSLATIONS[lang].emotions.resistance, icon: Lock },
];

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [step, setStep] = useState<Step>('onboarding');
  const [isListening, setIsListening] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [aiUsageCount, setAiUsageCount] = useState(0);
  const [installDate, setInstallDate] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [data, setData] = useState<AppData>({
    task: '',
    emotion: '',
    benefit: '',
    obstacle: '',
    planAction: '',
  });

  const t = TRANSLATIONS[lang];
  const recognitionRef = useRef<any>(null);

  // True if still within 7-day free trial
  const isInTrial = (): boolean => {
    if (!installDate) return true;
    const diffMs = Date.now() - new Date(installDate).getTime();
    return diffMs < TRIAL_DAYS * 24 * 60 * 60 * 1000;
  };

  // True if user can use AI (trial OR pro OR under daily limit)
  const canUseAi = (): boolean => {
    if (isPro) return true;
    if (isInTrial()) return true;
    const today = new Date().toDateString();
    const savedDate = localStorage.getItem('onestep_ai_date');
    const count = savedDate === today ? aiUsageCount : 0;
    return count < FREE_DAILY_LIMIT;
  };

  useEffect(() => {
    const savedHistory = localStorage.getItem('onestep_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    const savedPro = localStorage.getItem('onestep_ispro');
    if (savedPro) setIsPro(JSON.parse(savedPro));

    // Reset daily counter if it's a new day
    const today = new Date().toDateString();
    const savedDate = localStorage.getItem('onestep_ai_date');
    if (savedDate !== today) {
      setAiUsageCount(0);
      localStorage.setItem('onestep_ai_date', today);
      localStorage.setItem('onestep_ai_usage', '0');
    } else {
      const savedUsage = localStorage.getItem('onestep_ai_usage');
      if (savedUsage) setAiUsageCount(JSON.parse(savedUsage));
    }

    // Track install date for trial
    let saved = localStorage.getItem('onestep_install_date');
    if (!saved) {
      saved = new Date().toISOString();
      localStorage.setItem('onestep_install_date', saved);
    }
    setInstallDate(saved);

    // Setup native features
    if (Capacitor.isNativePlatform()) {
      // Status bar - dark icons on light background
      StatusBar.setStyle({ style: Style.Light });
      StatusBar.setBackgroundColor({ color: '#F5F5F0' });

      // Push notifications
      PushNotifications.requestPermissions().then(result => {
        if (result.receive === 'granted') {
          PushNotifications.register();
        }
      });
    }
  }, []);

  const saveToHistory = () => {
    const now = new Date();
    const newItem: HistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      task: data.task,
      date: now.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US'),
      time: now.toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
    };
    const newHistory = [newItem, ...history];
    setHistory(newHistory);
    localStorage.setItem('onestep_history', JSON.stringify(newHistory));
    
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#1c1917', '#57534e', '#a8a29e']
    });
  };
  const speechListenerRef = useRef<any>(null);

  // Web Speech API fallback for browser dev
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SR();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.onresult = (event: any) => {
        handleVoiceInput(event.results[0][0].transcript);
        setIsListening(false);
      };
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, [lang, step]);

  const handleVoiceInput = (text: string) => {
    if (step === 'task') updateData({ task: text });
    if (step === 'emotion') updateData({ emotion: text });
    if (step === 'contrast') updateData({ benefit: text });
    if (step === 'obstacle') updateData({ obstacle: text });
    if (step === 'plan') updateData({ planAction: text });
  };

  const toggleListening = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        if (isListening) {
          await SpeechRecognition.stop();
          speechListenerRef.current?.remove();
          speechListenerRef.current = null;
          setIsListening(false);
          return;
        }

        // Check permission first
        const perms = await SpeechRecognition.requestPermissions();
        if (perms.speechRecognition === 'denied') {
          console.warn('Speech recognition permission denied');
          return;
        }

        const { available } = await SpeechRecognition.available();
        if (!available) {
          console.warn('Speech recognition not available');
          return;
        }

        // Remove any existing listener before adding a new one
        speechListenerRef.current?.remove();
        speechListenerRef.current = await SpeechRecognition.addListener(
          'partialResults',
          (data: any) => {
            const match = data.matches?.[0];
            if (match) {
              handleVoiceInput(match);
              SpeechRecognition.stop();
              speechListenerRef.current?.remove();
              speechListenerRef.current = null;
              setIsListening(false);
            }
          }
        );

        setIsListening(true);
        await SpeechRecognition.start({
          language: lang === 'en' ? 'en-US' : lang === 'ru' ? 'ru-RU' : lang === 'fr' ? 'fr-FR' : 'es-ES',
          maxResults: 1,
          popup: false,
        });
      } catch (err) {
        console.error('Speech recognition error:', err);
        setIsListening(false);
      }
    } else {
      // Web browser fallback
      if (isListening) {
        recognitionRef.current?.stop();
      } else if (recognitionRef.current) {
        recognitionRef.current.lang = lang === 'en' ? 'en-US' : lang === 'ru' ? 'ru-RU' : lang === 'fr' ? 'fr-FR' : 'es-ES';
        recognitionRef.current.start();
        setIsListening(true);
      }
    }
  };

  const updateData = (fields: Partial<AppData>) => {
    setData(prev => ({ ...prev, ...fields }));
  };

  const nextStep = (next: Step) => setStep(next);

  const generateAiInsight = async () => {
    if (!canUseAi()) {
      setStep('pro');
      return;
    }

    setIsAiLoading(true);
    setStep('compassion');
    try {
      const response = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: data.task,
          emotion: data.emotion,
          benefit: data.benefit,
          obstacle: data.obstacle,
          lang,
        }),
      });

      const result = await response.json();
      updateData({ aiAdvice: result.text });
      
      if (!isPro) {
        const newCount = aiUsageCount + 1;
        setAiUsageCount(newCount);
        localStorage.setItem('onestep_ai_usage', JSON.stringify(newCount));
      }
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsAiLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 'onboarding':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center text-center space-y-12 py-8"
          >
            <div className="space-y-6">
              <motion.div 
                initial={{ scale: 0.8, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 100 }}
                className="w-20 h-20 bg-stone-800 rounded-[2rem] flex items-center justify-center text-white mx-auto shadow-2xl"
              >
                <Target size={40} />
              </motion.div>
              <h1 className="text-4xl sm:text-5xl font-serif italic text-stone-800 tracking-tight leading-tight">
                {t.onboarding_title}
              </h1>
              <p className="text-lg sm:text-xl text-stone-500 max-w-md mx-auto leading-relaxed px-4">
                {t.onboarding_p}
              </p>
            </div>
            
            <button 
              onClick={() => setStep('task')}
              className="group relative px-12 py-5 bg-stone-800 text-white rounded-full text-xl font-medium overflow-hidden transition-all hover:shadow-2xl hover:-translate-y-1 active:scale-95"
            >
              <span className="relative z-10">{t.onboarding_btn}</span>
              <div className="absolute inset-0 bg-gradient-to-r from-stone-700 to-stone-800 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </motion.div>
        );

      case 'pro':
        const handlePurchase = () => {
          setIsPro(true);
          localStorage.setItem('onestep_ispro', JSON.stringify(true));
          setStep('task');
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        };

        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="max-w-md mx-auto space-y-6"
          >
            <div className="text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 text-stone-600 rounded-full text-[10px] font-bold uppercase tracking-widest mb-2">
                <Star size={10} fill="currentColor" />
                {t.pro_tag}
              </div>
              <h2 className="text-4xl font-serif italic text-stone-800">{t.pro_title}</h2>
              <p className="text-stone-500 px-4">{t.pro_p}</p>
            </div>

            <div className="space-y-4 mx-4">
              {isPro ? (
                <div className="bg-white rounded-[2.5rem] p-10 border border-stone-100 shadow-xl text-center space-y-6">
                  <div className="w-20 h-20 bg-stone-800 text-white rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
                    <Star size={32} fill="currentColor" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-serif italic text-stone-800">{t.pro_active}</h3>
                    <p className="text-stone-500 text-sm leading-relaxed px-4">
                      Your support allows us to keep the scientific protocol accessible to everyone.
                    </p>
                  </div>
                  <button 
                    onClick={() => setStep('task')}
                    className="w-full py-4 bg-stone-800 text-white rounded-3xl font-bold hover:bg-stone-700 transition-all active:scale-95 shadow-lg"
                  >
                    {t.next}
                  </button>
                </div>
              ) : (
                <>
                  {/* Monthly Option */}
                  <div className="bg-white rounded-3xl p-6 border border-stone-100 shadow-lg flex flex-col items-center text-center space-y-4">
                    <div className="text-2xl font-bold text-stone-800">{t.pro_monthly_price} <span className="text-sm font-normal text-stone-400">/ month</span></div>
                    <button 
                      onClick={handlePurchase}
                      className="w-full py-3 bg-stone-100 text-stone-800 rounded-2xl font-bold hover:bg-stone-200 transition-all active:scale-95"
                    >
                      {t.pro_monthly_btn}
                    </button>
                  </div>

                  {/* Lifetime Option */}
                  <div className="bg-stone-800 rounded-3xl p-6 shadow-xl flex flex-col items-center text-center space-y-4 text-white">
                    <div className="text-2xl font-bold">{t.pro_price} <span className="text-sm font-normal opacity-60">lifetime</span></div>
                    <button 
                      onClick={handlePurchase}
                      className="w-full py-3 bg-white text-stone-800 rounded-2xl font-bold hover:bg-stone-50 transition-all active:scale-95"
                    >
                      {t.pro_btn}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="bg-white/50 rounded-3xl p-6 border border-stone-100 mx-4">
              <div className="space-y-3">
                {[t.pro_feature_1, t.pro_feature_2, t.pro_feature_3].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-stone-100 flex items-center justify-center text-stone-800">
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <span className="text-stone-600 text-sm font-medium">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            <button 
              onClick={() => setStep('task')}
              className="w-full text-stone-400 text-xs font-bold uppercase tracking-widest hover:text-stone-800 transition-colors"
            >
              {t.pro_restore}
            </button>
          </motion.div>
        );

      case 'task':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="space-y-1">
              <h1 className="text-3xl font-serif italic text-stone-800">{t.task_q}</h1>
              <p className="text-stone-500 text-sm">{t.task_p}</p>
            </div>
            <div className="relative">
              <input
                autoFocus
                type="text"
                placeholder={t.task_h}
                className="w-full text-xl p-4 pr-28 bg-transparent border-b-2 border-stone-300 focus:border-stone-800 outline-none transition-colors font-light"
                value={data.task}
                onChange={(e) => updateData({ task: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && data.task && nextStep('emotion')}
              />
              <div className="absolute right-0 bottom-4 flex items-center gap-2">
                <button 
                  onClick={toggleListening}
                  className={`p-2 rounded-full transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-stone-400 hover:text-stone-800'}`}
                >
                  {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                </button>
                {data.task && (
                  <button 
                    onClick={() => nextStep('emotion')}
                    className="p-2 text-stone-800 hover:translate-x-1 transition-transform"
                  >
                    <ChevronRight size={32} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        );

      case 'emotion': {
        const isCustomEmotion = data.emotion && !EMOTIONS(lang).some(e => e.label === data.emotion);
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-3xl font-serif italic text-stone-800">{t.emotion_q}</h2>
              <p className="text-stone-500 text-sm">{t.emotion_p}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {EMOTIONS(lang).map((emo) => (
                <button
                  key={emo.id}
                  onClick={() => {
                    updateData({ emotion: emo.label });
                    nextStep('contrast');
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
                    data.emotion === emo.label
                      ? 'bg-stone-800 text-white border-stone-800'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 transition-colors ${
                    data.emotion === emo.label ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    <emo.icon size={18} strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-xs leading-tight break-words">{emo.label}</span>
                </button>
              ))}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder={t.custom_emotion}
                className="w-full text-lg p-3 pr-16 bg-white rounded-2xl border border-stone-200 focus:border-stone-800 outline-none transition-colors"
                value={isCustomEmotion ? data.emotion : ''}
                onChange={(e) => updateData({ emotion: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && data.emotion && nextStep('contrast')}
              />
              <button
                onClick={toggleListening}
                className={`absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-stone-400 hover:text-stone-800'}`}
              >
                <Mic size={18} />
              </button>
            </div>
            {isCustomEmotion && (
              <button
                onClick={() => nextStep('contrast')}
                className="w-full py-3 bg-stone-800 text-white rounded-full font-medium hover:bg-stone-700 transition-colors flex items-center justify-center gap-2 active:scale-95"
              >
                {t.next} <ChevronRight size={18} />
              </button>
            )}
          </motion.div>
        );
      }

      case 'contrast':
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-3xl font-serif italic text-stone-800">{t.contrast_q}</h2>
              <p className="text-stone-500 text-sm">{t.contrast_p}</p>
            </div>
            <div className="relative">
              <textarea
                autoFocus
                className="w-full text-lg p-3 pr-16 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none min-h-[80px] resize-none"
                placeholder={t.contrast_h}
                value={data.benefit}
                onChange={(e) => updateData({ benefit: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && data.benefit && nextStep('obstacle')}
              />
              <button 
                onClick={toggleListening}
                className={`absolute right-4 bottom-4 p-2 rounded-full transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-stone-400 hover:text-stone-800'}`}
              >
                {isListening ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
            </div>
            <button 
              disabled={!data.benefit}
              onClick={() => nextStep('obstacle')}
              className="w-full py-4 bg-stone-800 text-white rounded-full font-medium disabled:opacity-50 hover:bg-stone-700 transition-colors flex items-center justify-center gap-2"
            >
              {t.next} <ChevronRight size={20} />
            </button>
          </motion.div>
        );

      case 'obstacle':
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-3xl font-serif italic text-stone-800">{t.obstacle_q}</h2>
              <p className="text-stone-500 text-sm">{t.obstacle_p}</p>
            </div>
            <div className="relative">
              <textarea
                autoFocus
                className="w-full text-lg p-3 pr-16 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none min-h-[80px] resize-none"
                placeholder={t.obstacle_h}
                value={data.obstacle}
                onChange={(e) => updateData({ obstacle: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && data.obstacle && generateAiInsight()}
              />
              <button 
                onClick={toggleListening}
                className={`absolute right-4 bottom-4 p-2 rounded-full transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-stone-400 hover:text-stone-800'}`}
              >
                {isListening ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
            </div>
            <button 
              disabled={!data.obstacle}
              onClick={generateAiInsight}
              className="w-full py-4 bg-stone-800 text-white rounded-full font-medium disabled:opacity-50 hover:bg-stone-700 transition-colors flex items-center justify-center gap-2"
            >
              {t.next} <ChevronRight size={20} />
            </button>
          </motion.div>
        );

      case 'compassion':
        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="space-y-8"
          >
            <div className="flex justify-center">
              <motion.div 
                animate={{ scale: isAiLoading ? [1, 1.1, 1] : 1 }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center text-rose-500"
              >
                <Heart size={40} fill="currentColor" />
              </motion.div>
            </div>
            
            <div className="min-h-[200px] flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {isAiLoading ? (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6 text-center"
                  >
                    <div className="space-y-4">
                      <h2 className="text-3xl font-serif italic text-stone-800">{t.compassion_q}</h2>
                      <p className="text-xl text-stone-600 leading-relaxed max-w-md mx-auto">
                        {t.compassion_p(data.task)}
                      </p>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="animate-spin text-stone-300" size={24} />
                      <p className="text-stone-400 text-xs uppercase tracking-widest">{t.ai_p}</p>
                    </div>
                  </motion.div>
                ) : data.aiAdvice ? (
                  <motion.div 
                    key="advice"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-stone-200/50 border border-stone-100 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-4 text-stone-50">
                      <MessageSquareQuote size={80} />
                    </div>
                    <p className="text-xl text-stone-800 font-serif italic leading-relaxed relative z-10">
                      {data.aiAdvice}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="static"
                    className="space-y-4 text-center"
                  >
                    <h2 className="text-3xl font-serif italic text-stone-800">{t.compassion_q}</h2>
                    <p className="text-xl text-stone-600 leading-relaxed max-w-md mx-auto">
                      {t.compassion_p(data.task)}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {!isAiLoading && data.aiAdvice && (
              <motion.button 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => nextStep('plan')}
                className="w-full py-4 bg-stone-800 text-white rounded-full font-medium hover:bg-stone-700 transition-colors"
              >
                {t.next}
              </motion.button>
            )}
          </motion.div>
        );

      case 'plan':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <h2 className="text-3xl font-serif italic text-stone-800">{t.plan_q}</h2>
              <p className="text-stone-500">{t.plan_p}</p>
            </div>
            
            <div className="space-y-6 bg-stone-50 p-8 rounded-3xl border border-stone-100">
              <div className="space-y-4">
                <label className="block text-sm font-medium text-stone-500 uppercase tracking-wider">{t.plan_then}</label>
                <div className="relative">
                  <input 
                    autoFocus
                    type="text" 
                    placeholder={t.plan_h_then}
                    className="w-full text-xl bg-transparent border-b border-stone-300 focus:border-stone-800 outline-none pb-2 pr-16"
                    value={data.planAction}
                    onChange={(e) => updateData({ planAction: e.target.value })}
                    onKeyDown={(e) => e.key === 'Enter' && data.planAction && nextStep('result')}
                  />
                  <button 
                    onClick={toggleListening}
                    className={`absolute right-0 bottom-2 p-1 rounded-full transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-stone-400 hover:text-stone-800'}`}
                  >
                    <Mic size={20} />
                  </button>
                </div>
              </div>
            </div>

            <button 
              disabled={!data.planAction}
              onClick={() => nextStep('result')}
              className="w-full py-4 bg-stone-800 text-white rounded-full font-medium disabled:opacity-50 hover:bg-stone-700 transition-colors"
            >
              {t.commit}
            </button>
          </motion.div>
        );

      case 'result':
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-5 text-center"
          >
            <div className="space-y-2">
              <div className="flex justify-center">
                <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500">
                  <Sparkles size={24} />
                </div>
              </div>
              <h2 className="text-3xl font-serif italic text-stone-800">{t.ready}</h2>
              <p className="text-stone-500 text-xs px-4">{t.zeigarnik}</p>
            </div>

            <div className="bg-white p-5 rounded-[1.5rem] shadow-xl shadow-stone-200/50 border border-stone-100 text-left space-y-4">
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">{t.mission}</span>
                <p className="text-xl text-stone-800 font-serif italic leading-tight">{data.task}</p>
              </div>
              <div className="h-px bg-stone-100 w-full" />
              <div className="flex items-start gap-3">
                <div className="mt-1 text-stone-400"><Target size={16} /></div>
                <div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">{t.first_step}</span>
                  <p className="text-base text-stone-700">{t.plan_then} <span className="font-semibold text-stone-900">{data.planAction}</span>.</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  saveToHistory();
                  setData({ task: '', emotion: '', benefit: '', obstacle: '', planAction: '' });
                  setStep('history');
                }}
                className="w-full py-4 bg-stone-800 text-white rounded-full font-medium text-base shadow-lg shadow-stone-800/20 hover:bg-stone-700 transition-all active:scale-95"
              >
                {t.start_timer}
              </button>
              <button
                onClick={() => setStep('task')}
                className="text-stone-400 hover:text-stone-600 text-sm font-medium transition-colors"
              >
                {t.start_over}
              </button>
            </div>
          </motion.div>
        );

      case 'history':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif italic text-stone-800">{t.history_title}</h2>
              <div className="flex items-center gap-2">
                {isPro && history.length > 0 && (
                  <button 
                    onClick={() => {
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history));
                      const downloadAnchorNode = document.createElement('a');
                      downloadAnchorNode.setAttribute("href",     dataStr);
                      downloadAnchorNode.setAttribute("download", "onestep_history.json");
                      document.body.appendChild(downloadAnchorNode);
                      downloadAnchorNode.click();
                      downloadAnchorNode.remove();
                    }}
                    className="p-2 hover:bg-stone-200 rounded-full transition-colors text-stone-600"
                    title="Export Data"
                  >
                    <Zap size={20} />
                  </button>
                )}
                <button onClick={() => setStep('task')} className="p-2 hover:bg-stone-200 rounded-full transition-colors">
                  <ArrowLeft size={24} />
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="text-center py-20 text-stone-400 italic">
                {t.history_empty}
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto">
                {history.map((item) => (
                  <div key={item.id} className="bg-white p-6 rounded-3xl border border-stone-100 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center text-stone-800 shadow-inner border border-stone-200">
                        <Trophy size={24} strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="font-bold text-stone-800 leading-tight">{item.task}</p>
                        <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mt-1">
                          {item.date} • {item.time}
                        </p>
                      </div>
                    </div>
                    <div className="w-8 h-8 bg-stone-50 rounded-full flex items-center justify-center text-stone-300">
                      <Sparkles size={16} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        );
    }
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-[#F5F5F0] text-stone-800 font-sans selection:bg-stone-200 overflow-hidden">
      {/* Background elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-stone-200/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-rose-100/20 blur-[120px] rounded-full" />
      </div>

      <header
        className="relative z-30 px-6 pb-3 flex justify-between items-center flex-shrink-0"
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-8 h-8 bg-stone-800 rounded-lg flex-shrink-0 flex items-center justify-center text-white">
            <Target size={18} />
          </div>
          <span className="font-bold tracking-tighter text-xl whitespace-nowrap">{t.title}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative">
            <button 
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="p-2 bg-white/50 backdrop-blur-sm rounded-full border border-stone-200 text-stone-400 hover:text-stone-800 transition-colors flex items-center justify-center"
            >
              <Globe size={18} />
            </button>
            
            <AnimatePresence>
              {isLangOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2 bg-white rounded-2xl shadow-xl border border-stone-100 overflow-hidden z-50 min-w-[100px]"
                >
                  {(['en', 'ru', 'fr', 'es'] as Language[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        setLang(l);
                        setIsLangOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left text-[10px] font-bold uppercase transition-colors ${lang === l ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-50'}`}
                    >
                      {l}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {step !== 'onboarding' && (
            <div className="flex items-center gap-2">
              {isPro ? (
                <button 
                  onClick={() => setStep('pro')}
                  className="w-9 h-9 bg-stone-800 text-white text-[8px] font-bold rounded-full flex items-center justify-center tracking-tighter"
                >
                  PRO
                </button>
              ) : (
                <button 
                  onClick={() => setStep('pro')}
                  className="p-2 bg-stone-100 text-stone-600 rounded-full border border-stone-200 hover:bg-stone-200 transition-colors"
                >
                  <Star size={18} />
                </button>
              )}
            </div>
          )}

          <button 
            onClick={() => setStep('history')}
            className="p-2 bg-white/50 backdrop-blur-sm rounded-full border border-stone-200 text-stone-400 hover:text-stone-800 transition-colors"
          >
            <History size={18} />
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-2xl mx-auto w-full px-6 pt-4 flex-1 flex flex-col overflow-hidden">
        <div className="mb-6 flex items-center gap-4 flex-shrink-0">
          {step !== 'task' && step !== 'history' && step !== 'onboarding' && step !== 'pro' && (
            <button 
              onClick={() => {
                const steps: Step[] = ['task', 'emotion', 'contrast', 'obstacle', 'compassion', 'plan', 'result'];
                const currentIndex = steps.indexOf(step);
                if (currentIndex > 0) setStep(steps[currentIndex - 1]);
              }}
              className="p-2 hover:bg-stone-200/50 rounded-full transition-colors text-stone-400 hover:text-stone-800"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          {step !== 'history' && step !== 'onboarding' && step !== 'pro' && (
            <div className="flex-1 h-1 bg-stone-200 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-stone-800"
                initial={{ width: '0%' }}
                animate={{ 
                  width: `${(['task', 'emotion', 'contrast', 'obstacle', 'compassion', 'plan', 'result'].indexOf(step) + 1) / 7 * 100}%` 
                }}
                transition={{ type: "spring", stiffness: 50, damping: 20 }}
              />
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <div key={step} className="flex-1 overflow-y-auto pb-4">
            {renderStep()}
          </div>
        </AnimatePresence>
      </main>

      <footer
        className="relative z-10 px-6 pt-2 pb-3 bg-gradient-to-t from-[#F5F5F0] to-transparent pointer-events-none flex-shrink-0"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-2xl mx-auto flex justify-center gap-6 text-[9px] font-bold text-stone-400 uppercase tracking-[0.15em]">
          <span className="flex items-center gap-1"><Brain size={10} /> Affect Labeling</span>
          <span className="flex items-center gap-1"><Target size={10} /> MCII</span>
          <span className="flex items-center gap-1"><Clock size={10} /> Zeigarnik</span>
        </div>
      </footer>
    </div>
  );
}
