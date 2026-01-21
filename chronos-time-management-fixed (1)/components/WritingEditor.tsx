
import React, { useState, useRef } from 'react';
import { 
  ChevronLeft, Sparkles, Wand2, SpellCheck, Replace, X, Send, Loader2, 
  BarChart3, MessageCircle, AlertCircle, CheckCircle2, History, Clock, 
  Trash2, ChevronRight, Split, Save, FolderPlus, FolderOpen
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { WritingRecord, WritingFolder } from '../App';

interface Correction {
  original: string;
  fixed: string;
  type: 'error' | 'improvement';
  reason: string;
}

interface FeedbackData {
  score: number;
  suggestions: string;
  corrections: Correction[];
}

interface WritingEditorProps {
  t: any;
  onBack: () => void;
  history: WritingRecord[];
  setHistory: React.Dispatch<React.SetStateAction<WritingRecord[]>>;
  folders: WritingFolder[];
  setFolders: React.Dispatch<React.SetStateAction<WritingFolder[]>>;
}

export const WritingEditor: React.FC<WritingEditorProps> = ({ t, onBack, history, setHistory, folders, setFolders }) => {
  const [content, setContent] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAiMenu, setShowAiMenu] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [showFeedbackSidebar, setShowFeedbackSidebar] = useState(false);
  const [showHistorySidebar, setShowHistorySidebar] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<WritingRecord | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const handleAiAction = async (action: 'polish' | 'grammar' | 'synonym') => {
    if (!content.trim()) return;
    setIsProcessing(true);
    setShowAiMenu(false);
    setAiOutput(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let prompt = "";
      switch(action) {
        case 'polish': prompt = `Please polish the following text to make it more professional and idiomatic: "${content}"`; break;
        case 'grammar': prompt = `Please check the grammar of the following text: "${content}"`; break;
        case 'synonym': prompt = `Please provide synonyms for the following text: "${content}"`; break;
      }
      const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: prompt });
      setAiOutput(response.text);
    } catch (e) {
      console.error("AI Action failed", e);
      setAiOutput("AI processing failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!content.trim()) return;
    setIsProcessing(true);
    setAiOutput(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `As an expert writing tutor, analyze the following English text. Provide score, suggestions, and corrections in JSON format. Text: "${content}"`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              suggestions: { type: Type.STRING },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    fixed: { type: Type.STRING },
                    type: { type: Type.STRING },
                    reason: { type: Type.STRING }
                  },
                  required: ['original', 'fixed', 'type', 'reason']
                }
              }
            },
            required: ['score', 'suggestions', 'corrections']
          }
        }
      });

      const data = JSON.parse(response.text || '{}') as FeedbackData;
      setFeedback(data);
      const newRecord: WritingRecord = { id: Date.now().toString(), timestamp: Date.now(), content, feedback: data };
      setHistory(prev => [newRecord, ...prev]);
      setShowFeedbackSidebar(true);
    } catch (e) {
      console.error("Feedback failed", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDirectSave = (folderId?: string) => {
    if (!content.trim()) return;
    const newRecord: WritingRecord = { id: Date.now().toString(), timestamp: Date.now(), content, feedback: null };
    
    if (folderId) {
      setFolders(prev => prev.map(f => f.id === folderId ? { ...f, records: [newRecord, ...f.records] } : f));
    } else if (newFolderName.trim()) {
      const newFolder: WritingFolder = { id: Date.now().toString(), name: newFolderName, records: [newRecord] };
      setFolders(prev => [newFolder, ...prev]);
      setNewFolderName('');
    } else {
      return; // Need folder info
    }

    setHistory(prev => [newRecord, ...prev]);
    setShowSaveModal(false);
  };

  const deleteHistoryRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if(confirm(t.deleteHistory + '?')) {
      setHistory(prev => prev.filter(r => r.id !== id));
      if (selectedHistoryItem?.id === id) setSelectedHistoryItem(null);
    }
  };

  const renderDiffText = (original: string, corrections: Correction[]) => (
    <div className="space-y-4">
      <div className="p-6 bg-rose-50/20 border border-rose-100 rounded-2xl relative">
        <span className="absolute top-2 right-4 text-[9px] font-black text-rose-300 uppercase">{t.original}</span>
        <p className="text-sm text-slate-800 leading-relaxed">{original}</p>
      </div>
      <div className="flex justify-center"><ChevronRight className="w-5 h-5 text-slate-200 rotate-90" /></div>
      <div className="p-6 bg-brand-green/20 border border-brand-green rounded-2xl relative">
        <span className="absolute top-2 right-4 text-[9px] font-black text-brand-green-dark uppercase tracking-widest">{t.suggested}</span>
        <div className="space-y-2">
          {corrections.map((c, idx) => (
            <div key={idx} className="flex items-start gap-2 bg-white/50 p-2 rounded-lg">
              <span className="text-[10px] shrink-0 font-bold bg-brand-green text-brand-green-dark px-1.5 py-0.5 rounded">#{idx+1}</span>
              <p className="text-brand-green-dark font-bold">{c.fixed}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const showSidebar = showFeedbackSidebar || showHistorySidebar;

  return (
    <div className="flex h-full animate-in slide-in-from-right duration-500 pb-32 relative overflow-hidden">
      <div className={`flex flex-col flex-1 transition-all duration-500 ${showSidebar ? 'mr-[350px] opacity-60 pointer-events-none translate-x-[-20px]' : ''}`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 -ml-2 text-slate-400 hover:text-slate-900 transition-colors"><ChevronLeft className="w-6 h-6" /></button>
            <h1 className="text-xl font-black text-slate-900">{t.learnMore}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { setShowHistorySidebar(true); setShowFeedbackSidebar(false); }} className="p-3 bg-white text-slate-400 rounded-full border border-slate-50 shadow-sm active:scale-90 transition-all">
              <History className="w-5 h-5" />
            </button>
            <button onClick={() => setShowSaveModal(true)} disabled={!content.trim()} className="p-3 bg-white text-brand-green-dark rounded-full border border-slate-50 shadow-sm active:scale-90 transition-all disabled:opacity-30">
              <Save className="w-5 h-5" />
            </button>
            <button onClick={handleSubmitReview} disabled={!content.trim() || isProcessing} className="flex items-center gap-2 px-6 py-2.5 bg-brand-green-dark text-white rounded-full text-xs font-black shadow-lg shadow-brand-green/20 hover:bg-brand-green-dark/90 active:scale-95 transition-all disabled:opacity-30">
              {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
              {t.submitReview}
            </button>
          </div>
        </div>

        <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-slate-50 p-8 relative flex flex-col mb-8">
          <textarea ref={editorRef} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Start writing here..." className="flex-1 w-full bg-transparent border-none outline-none resize-none font-medium text-slate-800 leading-relaxed placeholder:text-slate-200" />
          {aiOutput && (
            <div className="mt-6 p-6 bg-brand-green rounded-3xl border border-brand-green-dark/10 animate-in slide-in-from-bottom-4 duration-300 relative group">
              <button onClick={() => setAiOutput(null)} className="absolute top-4 right-4 text-brand-green-dark opacity-30 hover:opacity-100"><X className="w-4 h-4" /></button>
              <div className="flex items-center gap-2 mb-2 text-[10px] font-black text-brand-green-dark uppercase tracking-widest"><Sparkles className="w-3 h-3" /> AI Assistant</div>
              <p className="text-sm text-slate-700 leading-relaxed">{aiOutput}</p>
            </div>
          )}
        </div>
      </div>

      <aside className={`fixed top-0 right-0 h-full w-[350px] bg-white shadow-[-20px_0_60px_rgba(0,0,0,0.05)] border-l border-slate-50 z-[110] transition-transform duration-500 ease-out transform ${showSidebar ? 'translate-x-0' : 'translate-x-full'}`}>
        {showFeedbackSidebar && feedback && (
           <div className="h-full flex flex-col p-8 overflow-y-auto no-scrollbar">
             <div className="flex items-center justify-between mb-8">
               <h2 className="text-xl font-black text-slate-900 flex items-center gap-3"><BarChart3 className="w-6 h-6 text-brand-green-dark" />{t.writingFeedback}</h2>
               <button onClick={() => setShowFeedbackSidebar(false)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-slate-900"><X className="w-5 h-5" /></button>
             </div>
             <div className="bg-slate-50 rounded-[2rem] p-8 text-center border border-slate-100 mb-8">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{t.overallScore}</p>
                <div className="text-6xl font-black text-slate-900 tracking-tighter">{feedback.score}</div>
             </div>
             <div className="space-y-4">
               {feedback.corrections.map((c, i) => (
                 <div key={i} className={`p-4 rounded-3xl border ${c.type === 'error' ? 'bg-rose-50/30 border-rose-100' : 'bg-brand-green/30 border-brand-green'}`}>
                    <p className="text-xs font-bold mb-2">{c.reason}</p>
                    <p className="text-sm line-through text-slate-400">{c.original}</p>
                    <p className={`text-sm font-black ${c.type === 'error' ? 'text-rose-600' : 'text-brand-green-dark'}`}>{c.fixed}</p>
                 </div>
               ))}
             </div>
           </div>
        )}
        {showHistorySidebar && (
           <div className="h-full flex flex-col p-8 overflow-y-auto no-scrollbar">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-3"><History className="w-6 h-6 text-indigo-500" />{t.history}</h2>
                <button onClick={() => { setShowHistorySidebar(false); setSelectedHistoryItem(null); }} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-slate-900"><X className="w-5 h-5" /></button>
              </div>
              {selectedHistoryItem ? (
                <div className="space-y-6">
                  <button onClick={() => setSelectedHistoryItem(null)} className="text-xs font-black text-indigo-500 flex items-center gap-1"><ChevronLeft className="w-3 h-3" /> BACK</button>
                  {renderDiffText(selectedHistoryItem.content, selectedHistoryItem.feedback?.corrections || [])}
                  <button onClick={() => { setContent(selectedHistoryItem.content); setShowHistorySidebar(false); }} className="w-full py-4 bg-slate-900 text-white rounded-2xl text-sm font-black">Restore</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map(r => (
                    <div key={r.id} onClick={() => setSelectedHistoryItem(r)} className="p-4 bg-white border border-slate-100 rounded-2xl cursor-pointer hover:border-indigo-200">
                      <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">{new Date(r.timestamp).toLocaleString()}</p>
                      <p className="text-sm font-bold line-clamp-1">{r.content}</p>
                    </div>
                  ))}
                </div>
              )}
           </div>
        )}
      </aside>

      {/* Save to Folder Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-brand-green rounded-2xl text-brand-green-dark"><FolderOpen className="w-6 h-6" /></div>
                <h2 className="text-xl font-black text-slate-900">{t.saveTo}</h2>
              </div>
              <button onClick={() => setShowSaveModal(false)} className="text-slate-300 hover:text-slate-900"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              {folders.length > 0 && (
                <div className="space-y-2 max-h-[200px] overflow-y-auto no-scrollbar pr-1">
                  {folders.map(folder => (
                    <button 
                      key={folder.id} 
                      onClick={() => handleDirectSave(folder.id)}
                      className="w-full flex items-center gap-3 p-4 bg-slate-50 hover:bg-brand-green hover:text-brand-green-dark rounded-2xl transition-all text-sm font-bold text-slate-600"
                    >
                      <FolderOpen className="w-4 h-4 opacity-50" />
                      {folder.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-50 space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.newFolder}</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder={t.folderName}
                    className="flex-1 bg-slate-50 rounded-2xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-brand-green"
                  />
                  <button 
                    onClick={() => handleDirectSave()}
                    disabled={!newFolderName.trim()}
                    className="p-3 bg-brand-green-dark text-white rounded-2xl disabled:opacity-30 active:scale-90"
                  >
                    <FolderPlus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!showSidebar && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-4">
          {showAiMenu && (
            <div className="bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2rem] shadow-2xl p-2 flex gap-1 animate-in zoom-in">
              <AiMenuBtn icon={<Wand2 className="w-4 h-4" />} label={t.polish} onClick={() => handleAiAction('polish')} color="text-indigo-500" />
              <AiMenuBtn icon={<SpellCheck className="w-4 h-4" />} label={t.grammar} onClick={() => handleAiAction('grammar')} color="text-rose-500" />
              <AiMenuBtn icon={<Replace className="w-4 h-4" />} label={t.synonym} onClick={() => handleAiAction('synonym')} color="text-orange-500" />
            </div>
          )}
          <button onClick={() => setShowAiMenu(!showAiMenu)} className={`w-16 h-16 rounded-full flex items-center justify-center shadow-2xl ${isProcessing ? 'bg-slate-100' : 'bg-slate-900 text-white'}`}>
             {isProcessing ? <Loader2 className="w-7 h-7 animate-spin" /> : <Sparkles className="w-7 h-7" />}
          </button>
        </div>
      )}

      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; }`}</style>
    </div>
  );
};

const AiMenuBtn = ({ icon, label, onClick, color }: any) => (
  <button onClick={onClick} className="flex items-center gap-2 px-4 py-3 rounded-2xl hover:bg-slate-50 transition-colors">
    <span className={color}>{icon}</span>
    <span className="text-[10px] font-black uppercase text-slate-600">{label}</span>
  </button>
);
