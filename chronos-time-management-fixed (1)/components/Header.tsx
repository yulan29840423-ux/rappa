
import React, { useState, useEffect } from 'react';
import { Menu, Settings, Search, Flame } from 'lucide-react';
import { Language } from '../translations';

interface HeaderProps {
  lang: Language;
  setLang: (lang: Language) => void;
  t: any;
  currentView?: string;
  streak: number;
}

export const Header: React.FC<HeaderProps> = ({ lang, setLang, t, currentView, streak }) => {
  const [timeStatus, setTimeStatus] = useState({ title: '夜猫子', icon: '🦉' });

  useEffect(() => {
    const updateTimeStatus = () => {
      const hour = new Date().getHours();
      let status = { title: '夜猫子', icon: '🦉' };

      if (hour >= 5 && hour < 11) {
        status = { title: lang === 'zh' ? '晨光使者' : 'Morning Messenger', icon: '🌅' };
      } else if (hour >= 11 && hour < 14) {
        status = { title: lang === 'zh' ? '午休选手' : 'Lunch Breaker', icon: '🍱' };
      } else if (hour >= 14 && hour < 18) {
        status = { title: lang === 'zh' ? '效率达人' : 'Efficiency Expert', icon: '⚡' };
      } else if (hour >= 18 && hour < 21) {
        status = { title: lang === 'zh' ? '下课预备队' : 'Evening Ready', icon: '🌇' };
      } else {
        status = { title: lang === 'zh' ? '续航达人' : 'Stamina Expert', icon: '🔋' };
      }
      setTimeStatus(status);
    };

    updateTimeStatus();
    const interval = setInterval(updateTimeStatus, 60000); 
    return () => clearInterval(interval);
  }, [lang]);

  return (
    <header className="px-6 pt-6 pb-2 flex flex-col gap-4 bg-[#F7F7F7]">
      <div className="flex items-center justify-between text-slate-800">
        <div className="flex flex-col gap-1 cursor-pointer">
          <Menu className="w-6 h-6" />
          <Search className="w-3 h-3 -mt-1 ml-4" />
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            className="text-[10px] font-bold text-slate-400 border border-slate-200 px-2 py-0.5 rounded-md hover:bg-white transition-colors"
          >
            {lang === 'en' ? 'ZH' : 'EN'}
          </button>
          <Settings className="w-6 h-6 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer" />
        </div>
      </div>
      
      {currentView === 'dashboard' && (
        <div className="flex items-center gap-2 animate-in slide-in-from-left duration-500">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{timeStatus.title}</h1>
          <span className="text-xl animate-bounce-slow">{timeStatus.icon}</span>
        </div>
      )}

      {(currentView === 'analytics' || currentView === 'corpus') && (
        <div className="flex items-center justify-between animate-in fade-in duration-500">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{currentView === 'analytics' ? t.trends : t.myCorpus}</h1>
          <div className="flex items-center gap-1.5 text-slate-900 font-bold bg-white px-3 py-1 rounded-full shadow-sm border border-slate-100">
            <Flame className={`w-4 h-4 ${streak > 0 ? 'fill-orange-400 text-orange-400' : 'text-slate-300'}`} />
            <span className="text-lg">{streak}</span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s infinite ease-in-out;
        }
      `}</style>
    </header>
  );
};
