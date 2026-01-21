
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, Plus, X, Tag, Book, MessageSquare, ChevronLeft, Trash2, 
  Sparkles, PlayCircle, RefreshCw, CheckCircle2, AlertCircle, Settings2
} from 'lucide-react';
import { CorpusItem } from '../types';
import { GoogleGenAI, Type } from "@google/genai";

interface CorpusProps {
  corpus: CorpusItem[];
  setCorpus: React.Dispatch<React.SetStateAction<CorpusItem[]>>;
  t: any;
  onBack: () => void;
}

export const Corpus: React.FC<CorpusProps> = ({ corpus, setCorpus, t, onBack }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [showReviewSettings, setShowReviewSettings] = useState(false);
  const [reviewItems, setReviewItems] = useState<CorpusItem[]>([]);
  const [currentReviewIdx, setCurrentReviewIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);

  // Review Settings State
  const [reviewConfig, setReviewConfig] = useState({
    count: 10,
    range: 'random' // 'random' or 'recent'
  });

  const [formData, setFormData] = useState({
    english: '',
    chinese: '',
    example: '',
    tags: ''
  });

  const getTagColor = (tag: string) => {
    const t = tag.toLowerCase();
    if (t.includes('学术') || t.includes('academic')) return 'bg-indigo-50 text-indigo-500 border-indigo-100';
    if (t.includes('商务') || t.includes('business')) return 'bg-blue-50 text-blue-500 border-blue-100';
    if (t.includes('日常') || t.includes('daily')) return 'bg-brand-green text-brand-green-dark border-brand-green';
    if (t.includes('俚语') || t.includes('slang')) return 'bg-orange-50 text-orange-500 border-orange-100';
    return 'bg-pink-50 text-pink-500 border-pink-100';
  };

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    corpus.forEach(item => item.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags);
  }, [corpus]);

  const filteredCorpus = useMemo(() => {
    return corpus.filter(item => {
      const matchesSearch = 
        item.english.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.chinese.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.example.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesTag = !selectedTag || item.tags.includes(selectedTag);
      
      return matchesSearch && matchesTag;
    }).sort((a, b) => b.createdAt - a.createdAt);
  }, [corpus, searchQuery, selectedTag]);

  // AI Tagging Logic
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.english.length > 2 && formData.chinese.length > 1) {
        generateAiTags();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [formData.english, formData.chinese]);

  const generateAiTags = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze the English expression "${formData.english}" and its Chinese meaning "${formData.chinese}". Suggest 2-3 short category tags in Chinese (e.g., 学术, 商务, 日常, 俚语, 口语). Return ONLY a JSON array of strings.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      const suggestions = JSON.parse(response.text || '[]');
      setAiSuggestions(suggestions);
    } catch (e) {
      console.error("AI Tagging failed", e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addAiTag = (tag: string) => {
    const currentTags = formData.tags ? formData.tags.split(',').map(s => s.trim()) : [];
    if (!currentTags.includes(tag)) {
      setFormData({
        ...formData,
        tags: [...currentTags, tag].join(', ')
      });
    }
  };

  const handleAdd = () => {
    if (!formData.english || !formData.chinese) return;
    
    const newItem: CorpusItem = {
      id: Date.now().toString(),
      english: formData.english,
      chinese: formData.chinese,
      example: formData.example,
      tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      createdAt: Date.now()
    };

    setCorpus(prev => [newItem, ...prev]);
    setIsAdding(false);
    setAiSuggestions([]);
    setFormData({ english: '', chinese: '', example: '', tags: '' });
  };

  const handleStartReview = () => {
    if (corpus.length === 0) return;
    
    let baseList = [...corpus];
    
    // Range logic
    if (reviewConfig.range === 'recent') {
      baseList.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      baseList.sort(() => Math.random() - 0.5);
    }

    // Count logic
    const finalItems = baseList.slice(0, Math.min(reviewConfig.count, baseList.length));
    
    setReviewItems(finalItems);
    setCurrentReviewIdx(0);
    setIsFlipped(false);
    setShowReviewSettings(false);
    setIsReviewing(true);
  };

  const nextCard = (success: boolean) => {
    setIsFlipped(false);
    setTimeout(() => {
      if (currentReviewIdx < reviewItems.length - 1) {
        setCurrentReviewIdx(prev => prev + 1);
      } else {
        setIsReviewing(false);
      }
    }, 300);
  };

  return (
    <div className="space-y-6 pb-32 animate-in fade-in slide-in-from-right-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="p-2 -ml-2 text-slate-400 hover:text-slate-900 transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-black text-slate-900">{t.myCorpus}</h1>
        </div>
        <div className="flex items-center gap-2">
          {corpus.length > 0 && (
            <button 
              onClick={() => setShowReviewSettings(true)}
              className="flex items-center gap-2 bg-brand-green text-brand-green-dark px-4 py-2 rounded-xl text-xs font-black shadow-sm active:scale-95 transition-all"
            >
              <PlayCircle className="w-4 h-4" />
              {t.startReview}
            </button>
          )}
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-pink-500 text-white p-2 rounded-xl shadow-lg shadow-pink-100 active:scale-90 transition-transform"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search & Tags */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
          <input 
            type="text" 
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-100 rounded-2xl py-3 pl-11 pr-4 text-sm font-medium outline-none focus:ring-2 focus:ring-pink-100 transition-all shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <button 
            onClick={() => setSelectedTag(null)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${!selectedTag ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 border border-slate-50 shadow-sm'}`}
          >
            {t.all}
          </button>
          {allTags.map(tag => (
            <button 
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${selectedTag === tag ? 'bg-pink-500 text-white' : 'bg-white text-slate-400 border border-slate-50 shadow-sm'}`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
        {filteredCorpus.map((item) => (
          <div key={item.id} className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-50 group hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-black text-slate-900 leading-tight">{item.english}</h3>
              <button onClick={() => { if(confirm('Delete?')) setCorpus(prev => prev.filter(i => i.id !== item.id)) }} className="opacity-0 group-hover:opacity-100 p-2 text-slate-200 hover:text-red-500 transition-all">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-500 font-bold text-sm mb-4">{item.chinese}</p>
            {item.example && (
              <div className="bg-slate-50 rounded-2xl p-4 mb-4">
                <p className="text-xs text-slate-600 font-medium leading-relaxed italic">"{item.example}"</p>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map(tag => (
                <span key={tag} className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${getTagColor(tag)}`}>
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Review Settings Modal */}
      {showReviewSettings && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-brand-green rounded-2xl text-brand-green-dark">
                  <Settings2 className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-black text-slate-900">{t.reviewSettings}</h2>
              </div>
              <button onClick={() => setShowReviewSettings(false)} className="text-slate-300 hover:text-slate-900 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-8">
              {/* Range Selector */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.reviewRange}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => setReviewConfig({...reviewConfig, range: 'random'})}
                    className={`py-4 rounded-2xl text-sm font-bold border-2 transition-all ${reviewConfig.range === 'random' ? 'bg-brand-green-dark border-brand-green-dark text-white shadow-lg' : 'bg-slate-50 border-transparent text-slate-400'}`}
                  >
                    {t.randomReview}
                  </button>
                  <button 
                    onClick={() => setReviewConfig({...reviewConfig, range: 'recent'})}
                    className={`py-4 rounded-2xl text-sm font-bold border-2 transition-all ${reviewConfig.range === 'recent' ? 'bg-brand-green-dark border-brand-green-dark text-white shadow-lg' : 'bg-slate-50 border-transparent text-slate-400'}`}
                  >
                    {t.recentlyLearned}
                  </button>
                </div>
              </div>

              {/* Count Selector */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.reviewCount}</label>
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-2xl">
                  {[5, 10, 20, 50].map(n => (
                    <button 
                      key={n}
                      onClick={() => setReviewConfig({...reviewConfig, count: n})}
                      className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${reviewConfig.count === n ? 'bg-white text-brand-green-dark shadow-sm scale-105' : 'text-slate-400'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={handleStartReview}
                className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black text-sm active:scale-95 transition-all shadow-xl shadow-brand-green flex items-center justify-center gap-3"
              >
                <PlayCircle className="w-5 h-5" />
                {t.startNow}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-900">{t.addExpression}</h2>
              <button onClick={() => setIsAdding(false)} className="text-slate-300 hover:text-slate-900 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <InputField label={t.englishExpr} value={formData.english} onChange={v => setFormData({...formData, english: v})} />
              <InputField label={t.chineseMean} value={formData.chinese} onChange={v => setFormData({...formData, chinese: v})} />
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.exampleSentence}</label>
                <textarea value={formData.example} onChange={e => setFormData({...formData, example: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-medium outline-none focus:ring-2 focus:ring-pink-100 transition-all h-20 resize-none" />
              </div>

              <div className="space-y-3">
                <InputField label={t.usageTags} value={formData.tags} onChange={v => setFormData({...formData, tags: v})} />
                
                {/* AI Tag Suggestions */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1 text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                    <Sparkles className={`w-3 h-3 ${isAnalyzing ? 'animate-spin' : 'text-pink-400'}`} />
                    {isAnalyzing ? t.aiSuggesting : t.aiSuggestions}
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[24px]">
                    {aiSuggestions.map(tag => (
                      <button 
                        key={tag} 
                        onClick={() => addAiTag(tag)}
                        className="px-2 py-1 rounded-lg bg-slate-50 text-slate-600 text-[10px] font-bold border border-slate-100 hover:bg-pink-50 hover:text-pink-600 transition-colors"
                      >
                        +{tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold text-sm active:scale-95 transition-all">{t.cancel}</button>
                <button onClick={handleAdd} className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-bold text-sm active:scale-95 transition-all shadow-lg">{t.save}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Mode Overlay */}
      {isReviewing && reviewItems.length > 0 && (
        <div className="fixed inset-0 z-[100] bg-slate-900 flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-sm flex flex-col gap-8">
            <div className="flex items-center justify-between text-white/50 px-4">
              <span className="text-xs font-black uppercase tracking-widest">{currentReviewIdx + 1} / {reviewItems.length}</span>
              <button onClick={() => setIsReviewing(false)}><X className="w-6 h-6" /></button>
            </div>

            {/* Flashcard with 3D Flip */}
            <div 
              className="relative w-full aspect-[4/5] cursor-pointer" 
              onClick={() => setIsFlipped(!isFlipped)}
              style={{ perspective: '1000px' }}
            >
              <div className={`relative w-full h-full transition-transform duration-700 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                
                {/* Front Side */}
                <div className="absolute inset-0 bg-white rounded-[3rem] p-12 flex flex-col items-center justify-center text-center backface-hidden shadow-2xl">
                  <div className="text-4xl font-black text-slate-900 leading-tight mb-4">{reviewItems[currentReviewIdx].english}</div>
                  <div className="flex items-center gap-2 text-slate-300 text-[10px] font-bold uppercase tracking-[0.2em] mt-8 animate-pulse">
                    <RefreshCw className="w-3 h-3" />
                    {t.tapToFlip}
                  </div>
                </div>

                {/* Back Side */}
                <div className="absolute inset-0 bg-white rounded-[3rem] p-8 flex flex-col items-center justify-center text-center backface-hidden rotate-y-180 shadow-2xl overflow-y-auto no-scrollbar">
                  <div className="text-2xl font-black text-slate-900 mb-2">{reviewItems[currentReviewIdx].chinese}</div>
                  {reviewItems[currentReviewIdx].example && (
                    <div className="bg-slate-50 p-6 rounded-3xl mt-6 text-sm italic text-slate-600 leading-relaxed font-medium">
                      "{reviewItems[currentReviewIdx].example}"
                    </div>
                  )}
                  <div className="flex flex-wrap justify-center gap-2 mt-8">
                    {reviewItems[currentReviewIdx].tags.map(tag => (
                      <span key={tag} className={`px-3 py-1 rounded-xl text-[10px] font-black border ${getTagColor(tag)}`}>#{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className={`grid grid-cols-2 gap-4 transition-all duration-300 ${isFlipped ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
              <button 
                onClick={(e) => { e.stopPropagation(); nextCard(false); }}
                className="flex flex-col items-center gap-2 p-6 bg-white/10 rounded-[2rem] text-white hover:bg-white/20 transition-all active:scale-95"
              >
                <AlertCircle className="w-8 h-8 text-orange-400" />
                <span className="text-xs font-black uppercase tracking-widest">{t.reviewAgain}</span>
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); nextCard(true); }}
                className="flex flex-col items-center gap-2 p-6 bg-brand-green-dark rounded-[2rem] text-white hover:bg-brand-green-dark/80 transition-all active:scale-95 shadow-lg"
              >
                <CheckCircle2 className="w-8 h-8" />
                <span className="text-xs font-black uppercase tracking-widest">{t.gotIt}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tailwind Utilities for flip */}
      <style>{`
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};

const InputField = ({ label, value, onChange }: { label: string, value: string, onChange: (v: string) => void }) => (
  <div className="space-y-1">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input 
      type="text" 
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-medium outline-none focus:ring-2 focus:ring-pink-100 transition-all"
    />
  </div>
);
