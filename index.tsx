import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Play, Square, Save, Download, FileText, BarChart2, History, Bell, Sun, Moon, Plus, Minus, Calendar, Clock, X, ChevronLeft, ChevronRight } from 'lucide-react';

// --- Types & Constants ---

type Language = 'en' | 'cn';
type ChartPeriod = 'daily' | 'weekly' | 'monthly';

interface MeditationRecord {
  id: string;
  timestamp: number;
  durationMinutes: number;
  wanderCount: number;
  reflection: string;
}

const LANGUAGES = {
  en: {
    appTitle: 'Mindful Moment',
    tabMeditate: 'Meditate',
    tabHistory: 'History',
    tabAnalytics: 'Analytics',
    selectDuration: 'Select Duration (min)',
    custom: 'Custom',
    start: 'Start Meditation',
    stop: 'End Session',
    sessionInProgress: 'Session in Progress',
    mindWander: 'Mind Wandered',
    tapToTrack: 'Tap to track',
    sessionComplete: 'Session Complete',
    saveRecord: 'Save Record',
    durationLabel: 'Duration (min)',
    wanderLabel: 'Mind Wandered (times)',
    reflectionLabel: 'Reflections / Thoughts',
    reflectionPlaceholder: 'How did it feel?',
    exportMD: 'Export MD',
    noRecords: 'No meditation records yet.',
    date: 'Date',
    time: 'Time',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    totalMinutes: 'Total Minutes',
    totalWanders: 'Total Wanders',
    exportCSV: 'Export Data (Excel/CSV)',
    exportPDF: 'Print / Save PDF',
    analysisTitle: 'Progress Analysis',
    delete: 'Delete',
    addRecord: 'Add Past Record',
    manualEntryTitle: 'Add Manual Entry',
    dateTimeLabel: 'Date & Time',
    cancel: 'Cancel',
    chartTitle: 'Trends',
    minutes: 'Minutes',
    wanders: 'Wanders',
    weekPrefix: 'W',
    monthSuffix: '',
    weekLabel: 'Week'
  },
  cn: {
    appTitle: '静心冥想',
    tabMeditate: '冥想',
    tabHistory: '记录',
    tabAnalytics: '分析',
    selectDuration: '选择时间 (分钟)',
    custom: '自定义',
    start: '开始冥想',
    stop: '结束冥想',
    sessionInProgress: '冥想进行中',
    mindWander: '念头跑动',
    tapToTrack: '点击记录',
    sessionComplete: '冥想结束',
    saveRecord: '保存记录',
    durationLabel: '时长 (分钟)',
    wanderLabel: '念头跑动 (次)',
    reflectionLabel: '感想 / 心得',
    reflectionPlaceholder: '记录当下的感受...',
    exportMD: '导出 MD',
    noRecords: '暂无冥想记录',
    date: '日期',
    time: '时间',
    daily: '每日',
    weekly: '每周',
    monthly: '每月',
    totalMinutes: '冥想时长',
    totalWanders: '跑动次数',
    exportCSV: '导出数据 (Excel/CSV)',
    exportPDF: '打印 / 导出 PDF',
    analysisTitle: '数据分析',
    delete: '删除',
    addRecord: '补录记录',
    manualEntryTitle: '补录冥想',
    dateTimeLabel: '日期和时间',
    cancel: '取消',
    chartTitle: '趋势分析',
    minutes: '时长',
    wanders: '跑动',
    weekPrefix: '第',
    monthSuffix: '月',
    weekLabel: '周'
  }
};

const PRESET_TIMES = [5, 10, 15, 20, 30];

// --- Helper Functions ---

const generateId = () => Math.random().toString(36).substr(2, 9);

const getCurrentDateISO = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return (new Date(now.getTime() - offset)).toISOString().slice(0, 10);
};

const getCurrentTimeISO = () => {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
};

const playDing = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Master Gain to control overall volume
    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    // Attack
    masterGain.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 0.05); 
    // Long exponential decay for "lingering" temple bell effect
    masterGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 8.0);

    // Oscillator 1: Fundamental Tone (Deep)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(200, ctx.currentTime); // ~G3, deep bell
    osc1.connect(masterGain);

    // Oscillator 2: Overtone (Metallic character)
    // Non-integer ratio creates the bell-like inharmonicity
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(200 * 1.5, ctx.currentTime); 
    
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.3, ctx.currentTime);
    // Overtone decays faster than fundamental
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.0);
    
    osc2.connect(osc2Gain);
    osc2Gain.connect(masterGain);

    // Oscillator 3: Sub-harmonic (Hum)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(200 * 0.5, ctx.currentTime);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.1, ctx.currentTime);
    osc3.connect(osc3Gain);
    osc3Gain.connect(masterGain);

    osc1.start();
    osc2.start();
    osc3.start();

    // Stop all after decay
    const stopTime = ctx.currentTime + 8.5;
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);

  } catch (e) {
    console.error("Audio play failed", e);
  }
};

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

const getISOWeek = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

// --- Components ---

const App = () => {
  const [lang, setLang] = useState<Language>('cn');
  const [activeTab, setActiveTab] = useState<'meditate' | 'history' | 'analytics'>('meditate');
  const [records, setRecords] = useState<MeditationRecord[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('daily');

  // Timer State
  const [targetDuration, setTargetDuration] = useState(10);
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [sessionWanders, setSessionWanders] = useState(0);
  const [showCompletionForm, setShowCompletionForm] = useState(false);

  // Completion Form State
  const [formDuration, setFormDuration] = useState(0);
  const [formWanders, setFormWanders] = useState(0);
  const [formReflection, setFormReflection] = useState('');

  // Manual Entry State
  const [isManualEntry, setIsManualEntry] = useState(false);
  const [manualDateStr, setManualDateStr] = useState(getCurrentDateISO());
  const [manualTimeStr, setManualTimeStr] = useState(getCurrentTimeISO());
  const [manualDuration, setManualDuration] = useState(15);
  const [manualWanders, setManualWanders] = useState(0);
  const [manualReflection, setManualReflection] = useState('');

  const timerRef = useRef<number | null>(null);

  const t = LANGUAGES[lang];

  // Load data on mount
  useEffect(() => {
    const saved = localStorage.getItem('meditation_records');
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse records");
      }
    }
    const savedLang = localStorage.getItem('meditation_lang');
    if (savedLang) setLang(savedLang as Language);

    const savedTheme = localStorage.getItem('meditation_theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Save data on change
  useEffect(() => {
    localStorage.setItem('meditation_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem('meditation_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('meditation_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('meditation_theme', 'light');
    }
  }, [darkMode]);

  // Timer Logic
  const startSession = () => {
    playDing();
    setTimeLeft(targetDuration * 60);
    setSessionWanders(0);
    setTimerActive(true);
    setShowCompletionForm(false);
  };

  const endSession = (completed: boolean) => {
    if (completed) playDing();
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(false);
    
    // Prepare form
    const minutesMeditated = completed 
      ? targetDuration 
      : Math.floor((targetDuration * 60 - timeLeft) / 60);
    
    setFormDuration(minutesMeditated > 0 ? minutesMeditated : 0);
    setFormWanders(sessionWanders);
    setFormReflection('');
    setShowCompletionForm(true);
  };

  useEffect(() => {
    if (timerActive) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            endSession(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive]);

  const saveRecord = () => {
    const newRecord: MeditationRecord = {
      id: generateId(),
      timestamp: Date.now(),
      durationMinutes: Number(formDuration),
      wanderCount: Number(formWanders),
      reflection: formReflection
    };
    // Add new record and sort descending by timestamp
    const updatedRecords = [newRecord, ...records].sort((a, b) => b.timestamp - a.timestamp);
    setRecords(updatedRecords);
    setShowCompletionForm(false);
    setActiveTab('history');
  };

  const saveManualRecord = () => {
    const dateTimeStr = `${manualDateStr}T${manualTimeStr}`;
    const timestamp = new Date(dateTimeStr).getTime();
    
    const newRecord: MeditationRecord = {
      id: generateId(),
      timestamp: isNaN(timestamp) ? Date.now() : timestamp,
      durationMinutes: Number(manualDuration),
      wanderCount: Number(manualWanders),
      reflection: manualReflection
    };
    // Add new record and sort descending by timestamp
    const updatedRecords = [newRecord, ...records].sort((a, b) => b.timestamp - a.timestamp);
    setRecords(updatedRecords);
    setIsManualEntry(false);
    setActiveTab('history');
  };

  const deleteRecord = (id: string) => {
    setRecords(records.filter(r => r.id !== id));
  };

  // Export Logic
  const exportMD = (record: MeditationRecord) => {
    const content = `# Meditation Record
Date: ${new Date(record.timestamp).toLocaleString()}
Duration: ${record.durationMinutes} minutes
Mind Wanders: ${record.wanderCount} times

## Reflections
${record.reflection}
`;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meditation-${new Date(record.timestamp).toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const headers = ['Date', 'Time', 'Duration (min)', 'Wanders', 'Reflection'];
    const rows = records.map(r => {
      const d = new Date(r.timestamp);
      return [
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        r.durationMinutes,
        r.wanderCount,
        `"${r.reflection.replace(/"/g, '""')}"` // Escape quotes
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    // Add BOM for Excel utf-8 compatibility
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meditation_data.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Analytics Helpers
  const getAnalytics = (period: 'daily' | 'weekly' | 'monthly') => {
    const now = new Date();
    const filtered = records.filter(r => {
      const d = new Date(r.timestamp);
      if (period === 'daily') {
        return d.getDate() === now.getDate() && 
               d.getMonth() === now.getMonth() && 
               d.getFullYear() === now.getFullYear();
      } else if (period === 'weekly') {
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return d >= oneWeekAgo;
      } else {
        return d.getMonth() === now.getMonth() && 
               d.getFullYear() === now.getFullYear();
      }
    });

    const totalMin = filtered.reduce((acc, r) => acc + r.durationMinutes, 0);
    const totalWander = filtered.reduce((acc, r) => acc + r.wanderCount, 0);
    
    return { totalMin, totalWander };
  };

  const getChartData = () => {
    // Generate data based on selected period
    // Daily: Last 7 days
    // Weekly: Last 8 weeks
    // Monthly: Last 6 months
    const data: { label: string, duration: number, wanders: number }[] = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (chartPeriod === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dayRecords = records.filter(r => {
          const rd = new Date(r.timestamp);
          return rd.getDate() === d.getDate() && rd.getMonth() === d.getMonth() && rd.getFullYear() === d.getFullYear();
        });
        
        data.push({
          label: `${d.getMonth()+1}/${d.getDate()}`,
          duration: dayRecords.reduce((acc, r) => acc + r.durationMinutes, 0),
          wanders: dayRecords.reduce((acc, r) => acc + r.wanderCount, 0),
        });
      }
    } else if (chartPeriod === 'weekly') {
      // Last 8 weeks
      for (let i = 7; i >= 0; i--) {
         // Determine start of week (Monday)
         const d = new Date(today);
         d.setDate(today.getDate() - (i * 7));
         // Adjust to Monday of that week
         const day = d.getDay() || 7; 
         if (day !== 1) d.setHours(-24 * (day - 1));
         
         const startOfWeek = new Date(d);
         const endOfWeek = new Date(d);
         endOfWeek.setDate(d.getDate() + 6);
         endOfWeek.setHours(23, 59, 59, 999);

         const weekRecords = records.filter(r => r.timestamp >= startOfWeek.getTime() && r.timestamp <= endOfWeek.getTime());
         
         const weekNum = getISOWeek(startOfWeek);
         data.push({
           label: lang === 'en' ? `${t.weekPrefix}${weekNum}` : `${t.weekPrefix}${weekNum}${t.weekLabel}`,
           duration: weekRecords.reduce((acc, r) => acc + r.durationMinutes, 0),
           wanders: weekRecords.reduce((acc, r) => acc + r.wanderCount, 0),
         });
      }

    } else if (chartPeriod === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthRecords = records.filter(r => {
          const rd = new Date(r.timestamp);
          return rd.getMonth() === d.getMonth() && rd.getFullYear() === d.getFullYear();
        });
        
        data.push({
          label: `${d.getMonth()+1}${t.monthSuffix}`,
          duration: monthRecords.reduce((acc, r) => acc + r.durationMinutes, 0),
          wanders: monthRecords.reduce((acc, r) => acc + r.wanderCount, 0),
        });
      }
    }
    return data;
  };

  const renderCompletionForm = () => (
    <div className="flex flex-col items-center w-full max-w-md animate-fade-in space-y-6">
      <h2 className="text-2xl font-bold dark:text-white">{t.sessionComplete}</h2>
      
      {/* Duration Stepper */}
      <div className="w-full">
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.durationLabel}</label>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setFormDuration(Math.max(1, formDuration - 1))}
            className="p-3 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <Minus className="w-5 h-5 text-gray-600 dark:text-white" />
          </button>
          <div className="flex-1 text-center font-mono text-3xl font-bold text-teal-600 dark:text-teal-400">
            {formDuration}
          </div>
          <button 
            onClick={() => setFormDuration(formDuration + 1)}
            className="p-3 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <Plus className="w-5 h-5 text-gray-600 dark:text-white" />
          </button>
        </div>
      </div>

      {/* Wanders Stepper */}
      <div className="w-full">
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.wanderLabel}</label>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setFormWanders(Math.max(0, formWanders - 1))}
            className="p-3 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <Minus className="w-5 h-5 text-gray-600 dark:text-white" />
          </button>
          <div className="flex-1 text-center font-mono text-3xl font-bold text-orange-500">
            {formWanders}
          </div>
          <button 
            onClick={() => setFormWanders(formWanders + 1)}
            className="p-3 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <Plus className="w-5 h-5 text-gray-600 dark:text-white" />
          </button>
        </div>
      </div>

      <div className="w-full">
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.reflectionLabel}</label>
        <textarea
          value={formReflection}
          onChange={(e) => setFormReflection(e.target.value)}
          placeholder={t.reflectionPlaceholder}
          className="w-full p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all resize-none h-32"
        />
      </div>

      <button
        onClick={saveRecord}
        className="w-full bg-teal-600 hover:bg-teal-700 text-white py-4 rounded-xl font-semibold flex items-center justify-center space-x-2 transition-all shadow-lg shadow-teal-600/20"
      >
        <Save className="w-5 h-5" />
        <span>{t.saveRecord}</span>
      </button>
    </div>
  );

  const renderManualEntryView = () => (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold dark:text-white">{t.manualEntryTitle}</h2>
          <button onClick={() => setIsManualEntry(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Split Date & Time Inputs */}
          <div>
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.dateTimeLabel}</label>
            <div className="flex space-x-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Calendar className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="date"
                  value={manualDateStr}
                  onChange={(e) => setManualDateStr(e.target.value)}
                  className="pl-10 w-full p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                />
              </div>
              <div className="relative w-32">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Clock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="time"
                  value={manualTimeStr}
                  onChange={(e) => setManualTimeStr(e.target.value)}
                  className="pl-10 w-full p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Duration Stepper */}
          <div>
             <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.durationLabel}</label>
             <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setManualDuration(Math.max(1, manualDuration - 1))}
                  className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="flex-1 flex items-center justify-center p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
                  <span className="text-xl font-mono font-bold text-teal-600 dark:text-teal-400">{manualDuration}</span>
                </div>
                <button 
                  onClick={() => setManualDuration(manualDuration + 1)}
                  className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
             </div>
          </div>

          {/* Wanders Stepper */}
          <div>
             <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.wanderLabel}</label>
             <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setManualWanders(Math.max(0, manualWanders - 1))}
                  className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="flex-1 flex items-center justify-center p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
                   <span className="text-xl font-mono font-bold text-orange-500">{manualWanders}</span>
                </div>
                <button 
                  onClick={() => setManualWanders(manualWanders + 1)}
                  className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">{t.reflectionLabel}</label>
            <textarea
              value={manualReflection}
              onChange={(e) => setManualReflection(e.target.value)}
              placeholder={t.reflectionPlaceholder}
              className="w-full p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all resize-none h-24"
            />
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={() => setIsManualEntry(false)}
              className="flex-1 py-3 rounded-xl font-medium text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              onClick={saveManualRecord}
              className="flex-1 py-3 rounded-xl font-medium text-white bg-teal-600 hover:bg-teal-700 transition-colors shadow-lg shadow-teal-600/20"
            >
              {t.saveRecord}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderChart = () => {
    const data = getChartData();
    const maxVal = Math.max(...data.map(d => Math.max(d.duration, d.wanders)), 10);

    return (
      <div className="w-full h-64 flex items-end justify-between space-x-2 pt-8 pb-2">
        {data.map((item, i) => {
           // Calculate heights as percentage
           const hDuration = (item.duration / maxVal) * 100;
           const hWanders = (item.wanders / maxVal) * 100;

           return (
            <div key={i} className="flex-1 flex flex-col items-center group h-full justify-end">
              <div className="w-full flex space-x-1 items-end justify-center h-full relative">
                 {/* Duration Bar */}
                 <div 
                   style={{ height: `${Math.max(hDuration, 2)}%` }} 
                   className="w-1/2 bg-teal-500/80 rounded-t-sm relative transition-all duration-500"
                 >
                     {/* Value Label (Always visible) */}
                     <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-teal-700 dark:text-teal-400">
                        {item.duration > 0 ? item.duration : ''}
                     </span>
                 </div>
                 
                 {/* Wanders Bar */}
                 <div 
                   style={{ height: `${Math.max(hWanders, 2)}%` }} 
                   className="w-1/2 bg-orange-400/80 rounded-t-sm relative transition-all duration-500"
                 >
                     {/* Value Label (Always visible) */}
                     <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                        {item.wanders > 0 ? item.wanders : ''}
                     </span>
                 </div>
              </div>
              <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 transform -rotate-45 origin-top-left translate-y-2 whitespace-nowrap">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-300 flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-md px-6 py-6 flex justify-between items-center sticky top-0 bg-gray-50/80 dark:bg-gray-950/80 backdrop-blur-md z-10">
        <h1 className="text-xl font-bold tracking-tight text-teal-900 dark:text-teal-100 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-500"></div>
          {t.appTitle}
        </h1>
        <div className="flex items-center space-x-3">
          <button 
             onClick={() => setLang(lang === 'en' ? 'cn' : 'en')}
             className="text-xs font-semibold px-2 py-1 rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {lang === 'en' ? 'CN' : 'EN'}
          </button>
          <button
             onClick={() => setDarkMode(!darkMode)}
             className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-md flex-1 px-6 pb-24 flex flex-col relative overflow-hidden">
        
        {/* Tab 1: Meditate */}
        {activeTab === 'meditate' && (
          <div className="flex flex-col items-center justify-center flex-1 h-full animate-fade-in">
            {!timerActive && !showCompletionForm ? (
              <div className="flex flex-col items-center w-full space-y-10">
                {/* Time Selection */}
                <div className="w-full space-y-4">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center">{t.selectDuration}</h3>
                  <div className="flex flex-wrap justify-center gap-3">
                    {PRESET_TIMES.map(min => (
                      <button
                        key={min}
                        onClick={() => setTargetDuration(min)}
                        className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all transform hover:scale-105 ${
                          targetDuration === min 
                          ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 ring-2 ring-teal-600 ring-offset-2 dark:ring-offset-gray-950' 
                          : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {min}
                      </button>
                    ))}
                  </div>
                  
                  {/* Custom Input */}
                  <div className="flex justify-center mt-4">
                     <div className="relative">
                       <input 
                         type="number" 
                         value={targetDuration}
                         onChange={(e) => setTargetDuration(Number(e.target.value))}
                         className="w-24 text-center py-2 border-b-2 border-gray-200 dark:border-gray-700 focus:border-teal-500 bg-transparent outline-none text-xl font-bold text-gray-800 dark:text-gray-200 transition-colors"
                       />
                       <span className="absolute right-0 bottom-2 text-xs text-gray-400">min</span>
                     </div>
                  </div>
                </div>

                <button
                  onClick={startSession}
                  className="group relative flex items-center justify-center w-20 h-20 bg-teal-600 rounded-full shadow-xl shadow-teal-600/30 transition-all hover:scale-110 hover:shadow-2xl hover:shadow-teal-600/40"
                >
                  <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />
                  <span className="absolute -bottom-10 text-sm font-semibold text-gray-400 group-hover:text-teal-600 transition-colors">
                    {t.start}
                  </span>
                </button>
              </div>
            ) : showCompletionForm ? (
              renderCompletionForm()
            ) : (
              <div className="flex flex-col items-center w-full h-full justify-center space-y-12">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-bold text-teal-800 dark:text-teal-200 tracking-tight">{t.sessionInProgress}</h2>
                  <p className="text-gray-500 dark:text-gray-400">Breathe in... Breathe out...</p>
                </div>
                
                {/* Timer Visualization */}
                <div className="relative w-full max-w-[300px] aspect-square flex items-center justify-center">
                   {/* Progress Ring */}
                   <svg className="w-full h-full transform -rotate-90 drop-shadow-2xl" viewBox="0 0 100 100">
                     <circle
                       cx="50" cy="50" r="45"
                       fill="none"
                       stroke="currentColor"
                       className="text-gray-200 dark:text-gray-800"
                       strokeWidth="4"
                     />
                     <circle
                       cx="50" cy="50" r="45"
                       fill="none"
                       stroke="currentColor"
                       className="text-teal-500 transition-all duration-1000 ease-linear"
                       strokeWidth="4"
                       strokeDasharray="283" // 2 * pi * 45
                       strokeDashoffset={283 - (283 * timeLeft) / (targetDuration * 60)}
                       strokeLinecap="round"
                     />
                   </svg>
                   
                   {/* Time Display */}
                   <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-6xl font-mono font-bold text-gray-800 dark:text-white tracking-tighter">
                        {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                      </span>
                   </div>
                </div>

                <div className="flex flex-col space-y-6 w-full max-w-xs">
                  {/* Mind Wander Button */}
                  <button 
                    onClick={() => setSessionWanders(p => p + 1)}
                    className="w-full py-4 rounded-2xl bg-orange-50 dark:bg-orange-900/20 border-2 border-orange-100 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-all active:scale-95 flex flex-col items-center justify-center group"
                  >
                    <span className="text-orange-600 dark:text-orange-400 font-bold text-lg group-hover:scale-105 transition-transform">{t.mindWander}</span>
                    <span className="text-xs text-orange-400 dark:text-orange-500 mt-1 uppercase tracking-wide">{t.tapToTrack}</span>
                    <span className="mt-2 text-3xl font-bold text-orange-500">{sessionWanders}</span>
                  </button>

                  <button
                    onClick={() => endSession(false)}
                    className="w-full py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-center space-x-2"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>{t.stop}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: History */}
        {activeTab === 'history' && (
          <div className="flex flex-col h-full animate-fade-in">
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-2xl font-bold dark:text-white">{t.tabHistory}</h2>
               <button 
                 onClick={() => setIsManualEntry(true)}
                 className="flex items-center space-x-1 px-3 py-2 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors text-sm font-medium"
               >
                 <Plus className="w-4 h-4" />
                 <span>{t.addRecord}</span>
               </button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-1 space-y-4 pb-4">
              {records.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 space-y-4">
                   <History className="w-12 h-12 opacity-20" />
                   <p>{t.noRecords}</p>
                </div>
              ) : (
                records.map(record => (
                  <div key={record.id} className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="text-sm font-medium text-gray-400 dark:text-gray-500 mb-1">{formatDate(record.timestamp)}</p>
                        <div className="flex items-baseline space-x-3">
                           <span className="text-xl font-bold text-teal-700 dark:text-teal-400">{record.durationMinutes} <span className="text-sm font-normal text-gray-500">min</span></span>
                           <span className="text-sm text-gray-400">|</span>
                           <span className="text-orange-500 font-medium">{record.wanderCount} <span className="text-xs text-gray-400">{t.mindWander}</span></span>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => exportMD(record)}
                          className="p-2 text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                          title={t.exportMD}
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => deleteRecord(record.id)}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          title={t.delete}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {record.reflection && (
                      <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-700">
                        <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed italic">"{record.reflection}"</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Analytics */}
        {activeTab === 'analytics' && (
          <div className="flex flex-col h-full animate-fade-in space-y-6">
            <h2 className="text-2xl font-bold dark:text-white mb-2">{t.analysisTitle}</h2>
            
            {/* Dimension Toggle */}
            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
               {(['daily', 'weekly', 'monthly'] as ChartPeriod[]).map(p => (
                 <button
                   key={p}
                   onClick={() => setChartPeriod(p)}
                   className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                     chartPeriod === p 
                     ? 'bg-white dark:bg-gray-700 text-teal-700 dark:text-white shadow-sm' 
                     : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                   }`}
                 >
                   {t[p]}
                 </button>
               ))}
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-2xl border border-teal-100 dark:border-teal-900/50">
                  <h4 className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-2">{t.totalMinutes}</h4>
                  <div className="text-3xl font-bold text-teal-800 dark:text-teal-200">
                    {getAnalytics(chartPeriod).totalMin}
                  </div>
               </div>
               <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-2xl border border-orange-100 dark:border-orange-900/50">
                  <h4 className="text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider mb-2">{t.totalWanders}</h4>
                  <div className="text-3xl font-bold text-orange-600 dark:text-orange-500">
                    {getAnalytics(chartPeriod).totalWander}
                  </div>
               </div>
            </div>

            {/* Charts */}
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-1 flex flex-col">
               <div className="flex justify-between items-center mb-4">
                 <h3 className="font-semibold text-gray-700 dark:text-gray-200">{t.chartTitle}</h3>
                 <div className="flex space-x-3 text-xs">
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-gray-500">{t.minutes}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="text-gray-500">{t.wanders}</span>
                    </div>
                 </div>
               </div>
               
               {/* Bar Chart Visualization */}
               <div className="flex-1 w-full min-h-[150px]">
                  {renderChart()}
               </div>
            </div>

            {/* Export Actions */}
            <div className="grid grid-cols-1 gap-3 pb-4">
               <button 
                 onClick={exportCSV}
                 className="flex items-center justify-center space-x-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300 font-medium"
               >
                 <FileText className="w-5 h-5 text-green-600" />
                 <span>{t.exportCSV}</span>
               </button>
               <button 
                 onClick={() => window.print()}
                 className="flex items-center justify-center space-x-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300 font-medium print:hidden"
               >
                 <Download className="w-5 h-5 text-gray-500" />
                 <span>{t.exportPDF}</span>
               </button>
            </div>
          </div>
        )}

      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 w-full max-w-md bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 pb-safe pt-2 px-6 flex justify-between items-center z-40 print:hidden">
        <button 
          onClick={() => setActiveTab('meditate')}
          className={`flex flex-col items-center space-y-1 p-3 rounded-xl transition-colors ${activeTab === 'meditate' ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
        >
          <Play className={`w-6 h-6 ${activeTab === 'meditate' ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">{t.tabMeditate}</span>
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center space-y-1 p-3 rounded-xl transition-colors ${activeTab === 'history' ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
        >
          <History className="w-6 h-6" />
          <span className="text-[10px] font-medium">{t.tabHistory}</span>
        </button>
        <button 
          onClick={() => setActiveTab('analytics')}
          className={`flex flex-col items-center space-y-1 p-3 rounded-xl transition-colors ${activeTab === 'analytics' ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
        >
          <BarChart2 className="w-6 h-6" />
          <span className="text-[10px] font-medium">{t.tabAnalytics}</span>
        </button>
      </nav>

      {/* Modals */}
      {isManualEntry && renderManualEntryView()}

    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
