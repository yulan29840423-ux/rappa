
import React, { useState, useEffect, useMemo } from 'react';
import { Navigation } from './components/Navigation';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { TaskBoard } from './components/TaskBoard';
import { PomodoroTimer } from './components/PomodoroTimer';
import { Analytics } from './components/Analytics';
import { Corpus } from './components/Corpus';
import { WritingEditor } from './components/WritingEditor';
import { VoiceRecorderModal } from './components/VoiceRecorderModal';
import { ViewType, Task, CorpusItem, TimelineRecord } from './types';
import { translations, Language } from './translations';
import { X, Check, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'chronos_app_data_v8';

export interface WritingRecord {
  id: string;
  timestamp: number;
  content: string;
  feedback: any | null;
}

export interface WritingFolder {
  id: string;
  name: string;
  records: WritingRecord[];
}

interface AppState {
  tasks: Task[];
  timelineRecords: TimelineRecord[];
  lang: Language;
  diaries: Record<number, any>;
  corpus: CorpusItem[];
  layoutOrder: string[];
  writingHistory: WritingRecord[];
  folders: WritingFolder[];
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timelineRecords, setTimelineRecords] = useState<TimelineRecord[]>([]);
  const [lang, setLang] = useState<Language>('zh');
  const [diaries, setDiaries] = useState<Record<number, any>>({});
  const [corpus, setCorpus] = useState<CorpusItem[]>([]);
  const [layoutOrder, setLayoutOrder] = useState<string[]>(['stats', 'progress', 'calendar']);
  const [writingHistory, setWritingHistory] = useState<WritingRecord[]>([]);
  const [folders, setFolders] = useState<WritingFolder[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Global Modals State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [recordText, setRecordText] = useState('');
  const [isSavingRecord, setIsSavingRecord] = useState(false);

  useEffect(() => {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData) as AppState;
        if (parsed.tasks) setTasks(parsed.tasks);
        if (parsed.timelineRecords) setTimelineRecords(parsed.timelineRecords);
        if (parsed.lang) setLang(parsed.lang);
        if (parsed.diaries) setDiaries(parsed.diaries);
        if (parsed.corpus) setCorpus(parsed.corpus);
        if (parsed.layoutOrder) setLayoutOrder(parsed.layoutOrder);
        if (parsed.writingHistory) setWritingHistory(parsed.writingHistory);
        if (parsed.folders) setFolders(parsed.folders);
      } catch (e) {
        console.error("Failed to parse saved data", e);
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const stateToSave: AppState = { tasks, timelineRecords, lang, diaries, corpus, layoutOrder, writingHistory, folders };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    }
  }, [tasks, timelineRecords, lang, diaries, corpus, layoutOrder, writingHistory, folders, isLoaded]);

  const streak = useMemo(() => {
    const today = new Date().getDate();
    let count = 0;
    for (let d = today; d > 0; d--) {
      const entry = diaries[d];
      const hasContent = entry && (entry.text?.trim().length > 0 || entry.attachments?.length > 0);
      if (hasContent) {
        count++;
      } else {
        if (d !== today) break;
      }
    }
    return count;
  }, [diaries]);

  const t = translations[lang];

  const handleOpenRecordModal = (image?: string) => {
    if (image) setSelectedImage(image);
    setIsRecordModalOpen(true);
  };

  const handleOpenVoiceModal = () => {
    setIsVoiceModalOpen(true);
  };

  const handleSaveTimelineRecord = async (recordData: Partial<TimelineRecord>) => {
    let transcribedText = recordData.text || '';
    
    // 如果有音频数据，使用 Gemini API 进行语音转文字
    if (recordData.audioBase64) {
      setIsTranscribing(true);
      try {
        // 从 base64 URL 中提取纯 base64 数据
        const base64Data = recordData.audioBase64.split(',')[1];
        
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/webm',
                      data: base64Data
                    }
                  },
                  {
                    text: '请将这段音频转换成文字。只输出转换后的文字内容，不要添加任何解释或前缀。如果听不清或无法识别，请输出"[无法识别]"。'
                  }
                ]
              }]
            })
          }
        );

        if (response.ok) {
          const result = await response.json();
          const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text && text !== '[无法识别]') {
            transcribedText = text.trim();
          }
        } else {
          console.error('语音转文字API调用失败:', await response.text());
        }
      } catch (error) {
        console.error('语音转文字出错:', error);
      } finally {
        setIsTranscribing(false);
      }
    }

    const newRecord: TimelineRecord = {
      id: Date.now().toString(),
      timestamp: recordData.timestamp || Date.now(),
      text: transcribedText,
      imageUrl: recordData.imageUrl,
      audioUrl: recordData.audioUrl,
      audioBase64: recordData.audioBase64,
      aiResponse: recordData.aiResponse,
      category: (transcribedText?.includes('工作') ? '工作' : (transcribedText?.includes('想') ? '思考' : '日记')) as any,
    };

    setTimelineRecords(prev => [newRecord, ...prev]);
    setCurrentView('tasks'); 
  };

  const updateTimelineRecord = (id: string, updates: Partial<TimelineRecord>) => {
    setTimelineRecords(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard tasks={tasks} onCorpusClick={() => setCurrentView('corpus')} onWritingClick={() => setCurrentView('writing')} folders={folders} t={t} />;
      case 'tasks':
        return <TaskBoard tasks={tasks} setTasks={setTasks} timelineRecords={timelineRecords} updateTimelineRecord={updateTimelineRecord} onAddRecord={handleOpenRecordModal} onAddVoice={handleOpenVoiceModal} t={t} />;
      case 'focus':
        return <PomodoroTimer t={t} />;
      case 'analytics':
        return <Analytics tasks={tasks} diaries={diaries} setDiaries={setDiaries} corpus={corpus} streak={streak} isEditing={isEditing} layoutOrder={layoutOrder} setLayoutOrder={setLayoutOrder} t={t} lang={lang} />;
      case 'corpus':
        return <Corpus corpus={corpus} setCorpus={setCorpus} t={t} onBack={() => setCurrentView('dashboard')} />;
      case 'writing':
        return <WritingEditor t={t} onBack={() => setCurrentView('dashboard')} history={writingHistory} setHistory={setWritingHistory} folders={folders} setFolders={setFolders} />;
      default:
        return <Dashboard tasks={tasks} onCorpusClick={() => setCurrentView('corpus')} onWritingClick={() => setCurrentView('writing')} folders={folders} t={t} />;
    }
  };

  if (!isLoaded) return null;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#F7F7F7] font-sans">
      <Header lang={lang} setLang={setLang} t={t} currentView={currentView} streak={streak} />
      
      <main className="flex-1 overflow-y-auto pt-2 px-6">
        <div className="max-w-md mx-auto h-full">
          {renderView()}
        </div>
      </main>

      <Navigation 
        activeView={currentView} 
        onViewChange={(v) => { setCurrentView(v); setIsEditing(false); }} 
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        onOpenRecordModal={handleOpenRecordModal}
        onOpenVoiceModal={handleOpenVoiceModal}
        t={t} 
      />

      {isRecordModalOpen && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-md flex items-end justify-center animate-in fade-in duration-300">
          <div className="w-full max-w-lg bg-white rounded-t-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom duration-500 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-900">新图文记录</h2>
              <button onClick={() => setIsRecordModalOpen(false)} className="text-slate-300 hover:text-slate-900 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-6">
              {selectedImage && (
                <div className="relative rounded-3xl overflow-hidden shadow-md group">
                  <img src={selectedImage} alt="Selected" className="w-full h-48 object-cover" />
                  <button onClick={() => setSelectedImage(null)} className="absolute top-3 right-3 p-2 bg-black/40 text-white rounded-full hover:bg-black/60 transition-colors"><X className="w-4 h-4" /></button>
                </div>
              )}
              <textarea
                value={recordText}
                onChange={(e) => setRecordText(e.target.value)}
                placeholder="这一刻在想什么？"
                className="w-full bg-slate-50 border-none rounded-3xl p-6 text-base font-medium outline-none focus:ring-2 focus:ring-brand-green transition-all min-h-[120px] resize-none"
                autoFocus
              />
              <button 
                onClick={async () => {
                  setIsSavingRecord(true);
                  await handleSaveTimelineRecord({ text: recordText, imageUrl: selectedImage || undefined });
                  setIsSavingRecord(false);
                  setIsRecordModalOpen(false);
                  setSelectedImage(null);
                  setRecordText('');
                }}
                disabled={isSavingRecord || (!recordText.trim() && !selectedImage)}
                className="w-full bg-slate-900 text-white py-5 rounded-[1.8rem] font-black text-sm flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all disabled:opacity-30"
              >
                {isSavingRecord ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                保存记录
              </button>
            </div>
          </div>
        </div>
      )}

      {isVoiceModalOpen && (
        <VoiceRecorderModal 
          onClose={() => setIsVoiceModalOpen(false)} 
          onSave={handleSaveTimelineRecord} 
        />
      )}

      {isTranscribing && (
        <div className="fixed inset-0 z-[400] bg-black/70 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
            <p className="text-lg font-black text-slate-900">正在转换语音...</p>
            <p className="text-sm text-slate-500">请稍候，AI正在识别您的录音</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
