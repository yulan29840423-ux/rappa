
import React, { useState, useRef } from 'react';
import { 
  List, 
  CheckSquare, 
  Lightbulb,
  Plus,
  Check,
  Timer,
  Mic,
  Link,
  Calendar,
  Zap,
  Image as ImageIcon
} from 'lucide-react';
import { ViewType, TimelineRecord } from '../types';

interface NavigationProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  onOpenRecordModal: (image?: string) => void;
  onOpenVoiceModal: () => void;
  t: any;
}

export const Navigation: React.FC<NavigationProps> = ({ activeView, onViewChange, isEditing, setIsEditing, onOpenRecordModal, onOpenVoiceModal, t }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const menuItems = [
    { icon: <Timer className="w-5 h-5" />, label: '专注计时', action: () => onViewChange('focus') },
    { icon: <Mic className="w-5 h-5" />, label: '语音记录', action: () => onOpenVoiceModal() },
    { icon: <ImageIcon className="w-5 h-5" />, label: '添加图片', action: () => fileInputRef.current?.click() },
    { icon: <Link className="w-5 h-5" />, label: '添加链接', action: () => {} },
    { icon: <Calendar className="w-5 h-5" />, label: '新建日程', action: () => onViewChange('tasks') },
    { icon: <Zap className="w-5 h-5" />, label: '快速待办', action: () => {} },
  ];

  const handleAction = (itemAction: () => void) => {
    itemAction();
    setIsMenuOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onOpenRecordModal(reader.result as string);
        setIsMenuOpen(false);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <>
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {isMenuOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-white/40 backdrop-blur-xl animate-in fade-in duration-300 pointer-events-auto"
          onClick={() => setIsMenuOpen(false)}
        >
          <div className="absolute bottom-40 left-1/2 -translate-x-1/2 w-full max-w-xs space-y-3 px-6">
            {menuItems.map((item, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction(item.action);
                }}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="w-full bg-white/80 border border-white/50 p-4 rounded-[1.8rem] flex items-center gap-4 shadow-xl active:scale-95 transition-all animate-in slide-in-from-bottom-8 duration-500"
              >
                <div className="w-10 h-10 bg-brand-green rounded-2xl flex items-center justify-center text-brand-green-dark">
                  {item.icon}
                </div>
                <span className="font-bold text-slate-800 text-sm">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="fixed bottom-8 left-0 right-0 flex flex-col items-center gap-3 px-6 z-[110] pointer-events-none">
        {!isMenuOpen && (
          <button 
            onClick={() => {
              if (activeView === 'analytics') {
                setIsEditing(!isEditing);
              }
            }}
            className={`px-4 py-1.5 rounded-full pointer-events-auto transition-all transform active:scale-95 ${
              activeView !== 'analytics' ? 'opacity-30 cursor-not-allowed' : 
              isEditing ? 'bg-brand-green-dark text-white shadow-lg' : 'bg-slate-200/80 backdrop-blur-sm text-slate-600'
            }`}
          >
            <div className="flex items-center gap-2">
              {isEditing && <Check className="w-3 h-3" />}
              <span className="text-[10px] font-bold uppercase tracking-tight">
                {isEditing ? t.done : t.editView}
              </span>
            </div>
          </button>
        )}

        <div className="w-full max-w-sm bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] shadow-2xl px-2 py-2 flex items-center justify-between pointer-events-auto">
          <div className="flex flex-1 justify-around items-center">
            <button onClick={() => onViewChange('dashboard')} className={`p-3 rounded-full transition-all ${activeView === 'dashboard' ? 'bg-slate-100 text-slate-900 shadow-inner' : 'text-slate-400'}`}><List className="w-6 h-6" /></button>
            <button onClick={() => onViewChange('tasks')} className={`p-3 rounded-full transition-all ${activeView === 'tasks' ? 'bg-slate-100 text-slate-900 shadow-inner' : 'text-slate-400'}`}><CheckSquare className="w-6 h-6" /></button>
            <button onClick={() => onViewChange('analytics')} className={`p-3 rounded-full transition-all ${activeView === 'analytics' ? 'bg-slate-100 text-slate-900 shadow-inner' : 'text-slate-400'}`}><Lightbulb className="w-6 h-6" /></button>
          </div>
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-all ml-2 z-[120] ${isMenuOpen ? 'bg-brand-green-dark text-white rotate-45' : 'bg-slate-900 text-white'}`}><Plus className="w-7 h-7" /></button>
        </div>
      </div>
    </>
  );
};
