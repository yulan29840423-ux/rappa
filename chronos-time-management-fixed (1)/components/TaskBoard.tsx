
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, Check, X, Clock, ChevronDown, MessageCircle, Image as ImageIcon, Sparkles, Loader2, Pencil, HelpCircle, ChevronRight, Mic, Play, Pause } from 'lucide-react';
import { Task, TimelineRecord } from '../types';
import { GoogleGenAI } from "@google/genai";

interface TaskBoardProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  timelineRecords?: TimelineRecord[];
  updateTimelineRecord: (id: string, updates: Partial<TimelineRecord>) => void;
  onAddRecord: (image?: string) => void;
  onAddVoice: () => void;
  t: any;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ t, timelineRecords = [], updateTimelineRecord, onAddRecord, onAddVoice }) => {
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const calendarDates = useMemo(() => {
    const dates = [];
    for (let i = -7; i <= 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, []);

  // 核心修复：自动触发转写逻辑
  useEffect(() => {
    timelineRecords.forEach(record => {
      if (record.audioBase64 && !record.text && !analyzingIds.has(record.id)) {
        handleTranscribe(record);
      }
    });
  }, [timelineRecords]);

  const handleTranscribe = async (record: TimelineRecord) => {
    if (analyzingIds.has(record.id)) return;
    setAnalyzingIds(prev => new Set(prev).add(record.id));
    
    try {
      const base64Data = record.audioBase64!.split(',')[1]; // 去掉 data:audio/webm;base64, 前缀
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              { inlineData: { data: base64Data, mimeType: 'audio/webm' } },
              { text: "请将这段录音精准地转写成中文文本。如果音频不清晰，请尽力识别关键词。只返回转写文本。" }
            ]
          }
        ]
      });
      
      const text = response.text?.trim() || "未识别到清晰语音";
      
      const responseInsight = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `针对这段话："${text}"，给出一个温暖治愈的共鸣回复（50字以内），并分类为工作、日记或思考。`
      });
      
      const insight = responseInsight.text || "";
      const category = (insight.includes('工作') ? '工作' : (insight.includes('思考') ? '思考' : '日记')) as any;

      updateTimelineRecord(record.id, { text, aiResponse: insight, category });
    } catch (e) {
      console.error("Transcribe error:", e);
      updateTimelineRecord(record.id, { text: "AI 转写暂时无法识别，请重试。" });
    } finally {
      setAnalyzingIds(prev => {
        const next = new Set(prev);
        next.delete(record.id);
        return next;
      });
    }
  };

  const togglePlay = (record: TimelineRecord) => {
    if (playingId === record.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current && record.audioBase64) {
        audioRef.current.src = record.audioBase64;
        audioRef.current.play();
        setPlayingId(record.id);
        audioRef.current.onended = () => setPlayingId(null);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F7F7F7] -mx-6 -mt-2 overflow-hidden">
      <audio ref={audioRef} className="hidden" />
      <div className="px-6 pt-4 bg-[#F7F7F7] flex-shrink-0">
        <h1 className="text-2xl font-black text-slate-900 mb-4">记录清单</h1>
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-2 mb-4">
          {calendarDates.map((date, i) => (
            <div key={i} onClick={() => setSelectedDate(date)} className={`flex flex-col items-center gap-1 py-2 px-4 rounded-2xl min-w-[64px] flex-shrink-0 ${isSameDay(date, selectedDate) ? 'bg-slate-900 text-white' : 'text-slate-400'}`}>
              <span className="text-[10px] font-bold">{t.weekDays[date.getDay()]}</span>
              <span className="text-sm font-black">{date.getDate()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pt-4 pb-48 space-y-8">
        <div className="relative">
          <div className="absolute left-3.5 top-0 bottom-0 w-px border-l-2 border-dashed border-slate-200" />
          <div className="space-y-10 relative z-10">
            {timelineRecords.map((record) => (
              <div key={record.id} className="ml-10 space-y-3">
                <div className="flex items-center gap-3 -ml-10">
                   <div className="w-7 h-7 rounded-full bg-white border-4 border-[#F7F7F7] shadow-sm" />
                   <span className="text-xs font-bold text-slate-300">{new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>

                {record.audioBase64 && (
                  <div 
                    onClick={() => togglePlay(record)}
                    className={`flex items-center gap-4 bg-white p-5 rounded-[2rem] border-2 cursor-pointer transition-all shadow-sm ${playingId === record.id ? 'border-brand-green-dark bg-brand-green/20' : 'border-white'}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-brand-green-dark flex items-center justify-center text-white">
                      {playingId === record.id ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">语音录制</div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        {playingId === record.id && <div className="h-full bg-brand-green-dark animate-progress" style={{ animationDuration: '10s' }} />}
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-[2rem] p-7 shadow-sm border border-slate-50 relative group">
                  {analyzingIds.has(record.id) ? (
                    <div className="flex items-center gap-3 py-2">
                       <Loader2 className="w-5 h-5 animate-spin text-brand-green-dark" />
                       <span className="text-sm font-black text-slate-400">AI 正在努力听懂你的话...</span>
                    </div>
                  ) : (
                    <p className="text-slate-800 font-medium leading-relaxed">{record.text || "正在初始化转录..."}</p>
                  )}
                  {record.aiResponse && !analyzingIds.has(record.id) && (
                    <div className="mt-4 pt-4 border-t border-slate-50">
                       <div className="flex items-center gap-2 mb-2">
                         <Sparkles className="w-4 h-4 text-brand-green-dark" />
                         <span className="text-[10px] font-black uppercase text-brand-green-dark">AI 温暖回应</span>
                       </div>
                       <p className="text-sm text-slate-500 italic">"{record.aiResponse}"</p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div className="ml-10 grid grid-cols-2 gap-4 pb-12">
               <div onClick={() => onAddRecord()} className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col gap-4 cursor-pointer">
                  <Pencil className="w-8 h-8 text-slate-200" /><span className="text-sm font-bold text-slate-400">图文记录</span>
               </div>
               <div onClick={() => onAddVoice()} className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col gap-4 cursor-pointer">
                  <Mic className="w-8 h-8 text-brand-green-dark" /><span className="text-sm font-bold text-slate-400">语音记录</span>
               </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes progress { from { width: 0; } to { width: 100%; } }
        .animate-progress { animation: progress linear forwards; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

function isSameDay(d1: Date, d2: Date) {
  return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth();
}
