
import React from 'react';
import { Mic, Pencil, FileText, Sprout, Sparkles, Cloud, CheckCircle, Plus, Camera, BookOpen, PenTool, Folder, ChevronRight } from 'lucide-react';
import { WritingFolder } from '../App';

interface DashboardProps {
  tasks: any[];
  onCorpusClick: () => void;
  onWritingClick: () => void;
  folders: WritingFolder[];
  t: any;
}

export const Dashboard: React.FC<DashboardProps> = ({ t, onCorpusClick, onWritingClick, folders }) => {
  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-700">
      {/* Top Action Grid */}
      <div className="grid grid-cols-2 gap-3">
        <ActionCard icon={<Mic className="w-6 h-6" />} label={t.startRecording} />
        <ActionCard icon={<Pencil className="w-6 h-6" />} label={t.textInput} />
        
        <ActionCard 
          icon={<BookOpen className="w-6 h-6 text-pink-500" />} 
          label={t.myCorpus} 
          iconBg="bg-pink-50" 
          onClick={onCorpusClick}
        />
        <ActionCard 
          icon={<FileText className="w-6 h-6 text-blue-300" />} 
          label={t.keyPoints} 
          iconBg="bg-blue-50" 
        />
        
        <ActionCard 
          icon={<PenTool className="w-6 h-6 text-brand-green-dark" />} 
          label={t.learnMore} 
          iconBg="bg-brand-green" 
          onClick={onWritingClick}
        />
        <ActionCard 
          icon={<Sparkles className="w-5 h-5 text-slate-400" />} 
          label={t.viewMore + " →"} 
          iconBg="bg-slate-50"
        />
      </div>

      {/* Event Cards Section */}
      <div className="border-2 border-dashed border-slate-200 rounded-[2rem] p-4 flex items-center justify-between bg-white/50">
        <div className="flex items-center gap-3 text-slate-400">
          <Cloud className="w-5 h-5" />
          <span className="text-sm font-medium">{t.noEventCards}</span>
        </div>
        <button className="flex items-center gap-1 bg-slate-100/80 px-4 py-2 rounded-2xl text-slate-600 text-sm font-bold">
          <Plus className="w-4 h-4" /> {t.new}
        </button>
      </div>

      {/* Recent To-dos Section */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-800 ml-1">{t.recentTodos}</h2>
        <div className="border-2 border-dashed border-slate-200 rounded-[2rem] p-4 flex items-center justify-between bg-white/50">
          <div className="flex items-center gap-3 text-slate-400">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm font-medium">{t.noRecentTodos}</span>
          </div>
          <button className="flex items-center gap-1 bg-slate-100/80 px-4 py-2 rounded-2xl text-slate-600 text-sm font-bold">
            <Plus className="w-4 h-4" /> {t.new}
          </button>
        </div>
      </div>

      {/* AI Insights Section */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-800 ml-1">{t.aiInsights}</h2>
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm w-40 flex flex-col gap-3">
          <div className="bg-slate-50 w-10 h-10 rounded-xl flex items-center justify-center">
             <Camera className="w-6 h-6 text-slate-600" />
             <span className="absolute text-[8px] mt-6 ml-6">📸</span>
          </div>
          <p className="text-sm font-bold text-slate-900">{t.dailyReview}</p>
        </div>
      </div>

      {/* Folders Section - AT THE BOTTOM */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center justify-between ml-1">
          <h2 className="text-base font-bold text-slate-800">{t.myFolders}</h2>
          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{folders.length} Collections</span>
        </div>
        
        {folders.length === 0 ? (
          <div className="border-2 border-dashed border-slate-200 rounded-[2rem] p-10 flex flex-col items-center justify-center gap-3 bg-white/30">
            <Folder className="w-8 h-8 text-slate-200" />
            <p className="text-xs text-slate-400 font-medium italic">{t.noFolders}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {folders.map(folder => (
              <div 
                key={folder.id} 
                className="bg-white border border-slate-100 p-4 rounded-[1.8rem] flex items-center justify-between group hover:shadow-lg hover:border-brand-green transition-all cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-brand-green group-hover:text-brand-green-dark transition-colors">
                    <Folder className="w-6 h-6 fill-current" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-800 text-sm">{folder.name}</span>
                    <span className="text-[10px] font-bold text-slate-400">{folder.records.length} {folder.records.length === 1 ? 'Record' : 'Records'}</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-200 group-hover:text-brand-green-dark transition-all" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ActionCard = ({ icon, label, iconBg = "bg-slate-50", onClick }: { icon: React.ReactNode, label: string, iconBg?: string, onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className="bg-white p-5 rounded-[1.8rem] flex flex-col gap-4 shadow-sm border border-slate-50 active:scale-95 transition-transform cursor-pointer"
  >
    <div className={`${iconBg} w-12 h-12 rounded-full flex items-center justify-center`}>
      {icon}
    </div>
    <span className="text-sm font-bold text-slate-800">{label}</span>
  </div>
);
