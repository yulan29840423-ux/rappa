
import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Image as ImageIcon, 
  Video, 
  FileText, 
  Save,
  Trash2,
  File,
  Lightbulb,
  Clock,
  BookOpen,
  Mic,
  PenLine,
  Calendar as CalendarIcon,
  Flame,
  ChevronUp,
  ChevronDown,
  GripVertical
} from 'lucide-react';
import { Task, CorpusItem } from '../types';
import { Language } from '../translations';

interface Attachment {
  type: 'image' | 'video' | 'pdf' | 'other';
  url: string;
  name: string;
}

interface DiaryEntry {
  text: string;
  attachments: Attachment[];
}

interface AnalyticsProps {
  tasks: Task[];
  diaries: Record<number, DiaryEntry>;
  corpus: CorpusItem[];
  streak: number;
  isEditing: boolean;
  layoutOrder: string[];
  setLayoutOrder: (order: string[]) => void;
  setDiaries: React.Dispatch<React.SetStateAction<Record<number, DiaryEntry>>>;
  t: any;
  lang: Language;
}

export const Analytics: React.FC<AnalyticsProps> = ({ 
  tasks, diaries, setDiaries, corpus, streak, isEditing, layoutOrder, setLayoutOrder, t, lang 
}) => {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [currentEntry, setCurrentEntry] = useState<DiaryEntry>({ text: '', attachments: [] });
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('month');

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const weekDays = t.weekDays;

  const stats = useMemo(() => {
    const entryCount = Number(Object.keys(diaries).length);
    const totalWords = Number(Object.values(diaries).reduce((acc: number, curr: DiaryEntry) => {
      const wordsCount = curr.text ? curr.text.split(/\s+/).filter(Boolean).length : 0;
      return acc + wordsCount;
    }, 0));
    const totalExpr = Number(corpus.length);
    const multiplier: number = timeRange === 'week' ? 0.35 : 1;
    
    return {
      days: Math.round(entryCount * multiplier),
      duration: Math.round(entryCount * 45 * multiplier),
      expr: Math.round(totalExpr * multiplier),
      words: Math.round(totalWords * multiplier),
      recordTime: Math.round(entryCount * 5 * multiplier)
    };
  }, [diaries, corpus, timeRange]);

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...layoutOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;
    setLayoutOrder(newOrder);
  };

  const handleDayClick = (day: number) => {
    if (isEditing) return;
    setSelectedDay(day);
    setCurrentEntry(diaries[day] || { text: '', attachments: [] });
  };

  const handleSaveEntry = () => {
    if (selectedDay !== null) {
      setDiaries(prev => ({ ...prev, [selectedDay]: currentEntry }));
      setSelectedDay(null);
    }
  };

  const renderSection = (type: string, index: number) => {
    const wrapperClass = `relative group transition-all duration-300 ${isEditing ? 'scale-95 opacity-80 border-2 border-brand-green border-dashed rounded-[3rem] p-2' : ''}`;
    
    const editHandles = isEditing && (
      <div className="absolute -top-4 -right-2 flex flex-col gap-1 z-10 animate-in zoom-in duration-200">
        <button onClick={() => moveSection(index, 'up')} className="bg-white p-2 rounded-full shadow-md text-slate-600 hover:text-brand-green-dark disabled:opacity-30" disabled={index === 0}>
          <ChevronUp className="w-4 h-4" />
        </button>
        <button onClick={() => moveSection(index, 'down')} className="bg-white p-2 rounded-full shadow-md text-slate-600 hover:text-brand-green-dark disabled:opacity-30" disabled={index === layoutOrder.length - 1}>
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    );

    switch(type) {
      case 'stats':
        return (
          <div key="stats" className={wrapperClass}>
            {editHandles}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-50 flex flex-col justify-between h-40">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${streak > 0 ? 'bg-orange-50 text-orange-500' : 'bg-slate-50 text-slate-300'}`}>
                  <Flame className={`w-6 h-6 ${streak > 0 ? 'fill-orange-400' : ''}`} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{t.learningDays}</p>
                  <p className="text-3xl font-black text-slate-900">{stats.days} <span className="text-sm text-slate-400">{t.days}</span></p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-50 flex flex-col justify-between h-40">
                <div className="w-12 h-12 bg-brand-green rounded-2xl flex items-center justify-center text-brand-green-dark">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{t.focusTime}</p>
                  <p className="text-3xl font-black text-slate-900">{(stats.duration / 60).toFixed(1)} <span className="text-sm text-slate-400">h</span></p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'progress':
        return (
          <div key="progress" className={wrapperClass}>
            {editHandles}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 space-y-6">
              <StatBar icon={<BookOpen className="w-4 h-4" />} label={t.newExpr} value={stats.expr} unit="个" color="bg-pink-400" total={50} />
              <StatBar icon={<PenLine className="w-4 h-4" />} label={t.wordCount} value={stats.words} unit="字" color="bg-blue-400" total={2000} />
              <StatBar icon={<Mic className="w-4 h-4" />} label={t.recTime} value={stats.recordTime} unit="分" color="bg-orange-400" total={120} />
            </div>
          </div>
        );
      case 'calendar':
        return (
          <div key="calendar" className={wrapperClass}>
            {editHandles}
            <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-slate-50">
              <div className="flex items-center justify-between mb-10 ml-1">
                <h3 className="text-slate-400 font-bold text-sm flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-slate-300" />
                  {t.recordCalendar}
                </h3>
                <div className="flex items-center gap-1.5 opacity-40 scale-75">
                   <div className="w-2.5 h-2.5 bg-slate-50 rounded-sm"></div>
                   <div className="w-2.5 h-2.5 bg-brand-green rounded-sm"></div>
                   <div className="w-2.5 h-2.5 bg-brand-green-dark rounded-sm"></div>
                </div>
              </div>
              
              <div className="grid grid-cols-7 mb-8">
                {weekDays.map((day: string) => (
                  <div key={day} className="text-center text-slate-300 text-[10px] font-black uppercase tracking-widest">{day}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-10 gap-x-2">
                <div className="col-span-4" />
                {days.map((day) => {
                  const entry = diaries[day];
                  const hasContent = entry && (entry.text?.trim().length > 0 || entry.attachments?.length > 0);
                  const displayCount = hasContent ? (entry.attachments.length + 1) : 0;
                  return (
                    <div key={day} className="flex flex-col items-center">
                      <button 
                        onClick={() => handleDayClick(day)}
                        className={`flex flex-col items-center gap-2 group outline-none relative ${isEditing ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <span className={`text-[11px] font-black mb-1 transition-colors ${hasContent ? 'text-slate-900' : 'text-slate-200'}`}>
                          {day}
                        </span>
                        
                        {/* 圆角主体：白灰/品牌绿 */}
                        <div className={`w-12 h-12 rounded-[1.2rem] flex items-center justify-center relative transition-all duration-300 ${hasContent ? 'bg-white shadow-md border border-brand-green' : 'bg-slate-50/50'} group-active:scale-90`}>
                          {hasContent ? (
                            <Lightbulb className="w-6 h-6 text-brand-green-dark" />
                          ) : null}
                        </div>
                      </button>

                      {/* Pill */}
                      <div className="h-6 mt-1.5 flex items-center justify-center">
                        {hasContent && (
                          <div className="bg-brand-green text-brand-green-dark px-4 py-0.5 rounded-full flex items-center justify-center min-w-[32px] animate-in fade-in slide-in-from-top-1 duration-500">
                            <span className="text-[11px] font-black leading-none">{displayCount}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="space-y-6 pb-48 animate-in fade-in duration-500 relative">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xl font-black text-slate-900 tracking-tight">{t.trends}</h2>
        <div className="bg-slate-100 p-1 rounded-xl flex">
          <button onClick={() => setTimeRange('week')} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${timeRange === 'week' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            {lang === 'zh' ? '本周' : 'Week'}
          </button>
          <button onClick={() => setTimeRange('month')} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${timeRange === 'month' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            {lang === 'zh' ? '本月' : 'Month'}
          </button>
        </div>
      </div>

      <div className="space-y-6 flex flex-col">
        {layoutOrder.map((section, idx) => renderSection(section, idx))}
      </div>

      <div className="flex items-center justify-between px-2 pt-4">
        <button className="p-2 text-slate-400 hover:bg-white rounded-full transition-all shadow-sm active:scale-90">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-black text-slate-900 text-lg tracking-tight">{t.thisMonth}</span>
        <button className="p-2 text-slate-400 hover:bg-white rounded-full transition-all shadow-sm active:scale-90">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {isEditing && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 bg-brand-green-dark text-white px-6 py-2 rounded-full shadow-2xl flex items-center gap-3 animate-bounce z-[60]">
           <GripVertical className="w-4 h-4" />
           <span className="text-xs font-black">布局编辑模式</span>
        </div>
      )}

      {selectedDay !== null && !isEditing && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300 pointer-events-auto">
          <div className="w-full max-w-md bg-white rounded-t-[3.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom duration-500 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between mb-8">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-brand-green-dark uppercase tracking-[0.2em] mb-1">Growth Record</span>
                <h2 className="text-3xl font-black text-slate-900">{t.thisMonth} {selectedDay}</h2>
              </div>
              <button onClick={() => setSelectedDay(null)} className="p-4 bg-slate-50 rounded-2xl text-slate-400 hover:text-slate-900 active:scale-90">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-8 no-scrollbar pb-4 pr-1">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">感悟记录</label>
                <textarea
                  value={currentEntry.text}
                  onChange={(e) => setCurrentEntry({ ...currentEntry, text: e.target.value })}
                  placeholder="记录今天的进步..."
                  className="w-full min-h-[180px] bg-slate-50 rounded-[2.5rem] p-8 text-slate-800 font-medium leading-relaxed placeholder:text-slate-300 outline-none border-2 border-transparent focus:border-brand-green transition-all resize-none shadow-inner"
                />
              </div>
            </div>
            <div className="pt-6 border-t flex items-center justify-end">
              <button onClick={handleSaveEntry} className="bg-slate-900 text-white px-10 py-5 rounded-[1.8rem] font-black text-sm flex items-center gap-3 shadow-xl active:scale-95 transition-all">
                <Save className="w-5 h-5" /> {t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatBar = ({ icon, label, value, unit, color, total }: any) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={`p-1.5 rounded-lg ${color} text-white`}>{icon}</div>
        <span className="text-[11px] font-black text-slate-600">{label}</span>
      </div>
      <span className="text-xs font-black text-slate-900">{value} <span className="text-[10px] text-slate-400">{unit}</span></span>
    </div>
    <div className="w-full h-2 bg-slate-50 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all duration-1000 ease-out`} style={{ width: `${Math.min((value / total) * 100, 100)}%` }} />
    </div>
  </div>
);
