
import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Coffee, Zap, Bell, BellRing } from 'lucide-react';

export const PomodoroTimer: React.FC<{ t: any }> = ({ t }) => {
  const [initialWorkTime, setInitialWorkTime] = useState(25 * 60);
  const [initialBreakTime, setInitialBreakTime] = useState(5 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [isRinging, setIsRinging] = useState(false);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Sync timeLeft when mode or initial times change (if not active)
  useEffect(() => {
    if (!isActive) {
      setTimeLeft(mode === 'work' ? initialWorkTime : initialBreakTime);
    }
  }, [mode, initialWorkTime, initialBreakTime, isActive]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleComplete();
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, timeLeft]);

  const playRingSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
      
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.error("Audio failed", e);
    }
  };

  const handleComplete = () => {
    setIsActive(false);
    setIsRinging(true);
    playRingSound();
    // Auto reset ring after 5s
    setTimeout(() => setIsRinging(false), 5000);
  };

  const toggleTimer = () => {
    if (isRinging) {
      setIsRinging(false);
      return;
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsRinging(false);
    setTimeLeft(mode === 'work' ? initialWorkTime : initialBreakTime);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const secs = s % 60;
    return `${m.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Adjust time by dragging/sliding logic
  const handleDialAdjust = (e: React.MouseEvent | React.TouchEvent) => {
    if (isActive) return; // Disable adjustment during countdown
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = x / rect.width;
    
    // Range from 1 minute to 120 minutes
    const minutes = Math.max(1, Math.min(120, Math.round(percentage * 120)));
    const newSeconds = minutes * 60;

    if (mode === 'work') {
      setInitialWorkTime(newSeconds);
    } else {
      setInitialBreakTime(newSeconds);
    }
  };

  const currentInitial = mode === 'work' ? initialWorkTime : initialBreakTime;
  const progress = (timeLeft / currentInitial) * 100;

  return (
    <div className={`flex flex-col items-center space-y-8 animate-in zoom-in duration-500 max-w-sm mx-auto transition-colors duration-1000 ${isRinging ? 'bg-rose-50/50 -mx-6 px-6 py-8 rounded-[3rem]' : ''}`}>
      <div className="text-center">
        <h1 className="text-2xl font-black text-slate-900">{t.focus}</h1>
      </div>

      <div className={`w-full aspect-square bg-white rounded-[3rem] p-8 border border-slate-100 shadow-2xl transition-all duration-500 ${isRinging ? 'shadow-rose-200 border-rose-200 scale-105' : 'shadow-indigo-100'}`}>
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-8 relative z-10">
          <button 
            onClick={() => { setMode('work'); setIsActive(false); setIsRinging(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-black transition-all ${mode === 'work' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
          >
            <Zap className="w-3 h-3" /> {t.work}
          </button>
          <button 
            onClick={() => { setMode('break'); setIsActive(false); setIsRinging(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-black transition-all ${mode === 'break' ? 'bg-white text-brand-green-dark shadow-sm' : 'text-slate-400'}`}
          >
            <Coffee className="w-3 h-3" /> {t.break}
          </button>
        </div>

        {/* DIAL ADJUST AREA */}
        <div 
          className={`relative w-full h-48 mb-8 flex items-center justify-center ${!isActive ? 'cursor-ew-resize group' : ''}`}
          onMouseDown={handleDialAdjust}
          onTouchMove={handleDialAdjust}
        >
          <svg className="w-full h-full transform -rotate-90 overflow-visible">
            {/* Background Circle */}
            <circle cx="50%" cy="50%" r="85" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
            
            {/* Progress Circle */}
            <circle 
              cx="50%" cy="50%" r="85" 
              stroke={mode === 'work' ? '#6366f1' : '#6A7056'} 
              strokeWidth="10" 
              fill="transparent" 
              strokeDasharray={534} 
              strokeDashoffset={534 - (534 * progress) / 100} 
              strokeLinecap="round"
              className="transition-all duration-1000 ease-linear" 
            />

            {/* Adjustment Indicator (Only visible when not active) */}
            {!isActive && (
              <circle 
                cx="50%" cy="50%" r="85" 
                stroke="white" 
                strokeWidth="4" 
                fill="transparent" 
                strokeDasharray="2, 10" 
                className="opacity-20"
              />
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {isRinging ? (
              <BellRing className="w-12 h-12 text-rose-500 animate-bounce" />
            ) : (
              <>
                <span className={`text-4xl font-black text-slate-900 tracking-tighter transition-transform ${!isActive ? 'group-active:scale-110' : ''}`}>
                  {formatTime(timeLeft)}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                  {!isActive ? '滑动调整' : t.remaining}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 relative z-10">
          <button 
            onClick={resetTimer} 
            className="p-4 rounded-2xl bg-slate-50 text-slate-400 active:scale-90 transition-transform"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          
          <button 
            onClick={toggleTimer} 
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-xl transition-all active:scale-95 ${
              isRinging ? 'bg-rose-500 animate-pulse' : 
              mode === 'work' ? 'bg-indigo-600' : 'bg-brand-green-dark'
            }`}
          >
            {isRinging ? <Bell className="w-6 h-6 fill-current" /> : 
             isActive ? <Pause className="w-6 h-6 fill-current" /> : 
             <Play className="w-6 h-6 fill-current ml-0.5" />}
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-3 w-full">
        <div className="bg-white p-5 rounded-3xl border border-slate-100 text-center shadow-sm">
          <p className="text-slate-400 text-[10px] font-bold uppercase mb-1">{t.sessions}</p>
          <p className="text-lg font-black text-slate-900">
            {mode === 'work' ? (initialWorkTime / 60) : (initialBreakTime / 60)} min
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-100 text-center shadow-sm">
          <p className="text-slate-400 text-[10px] font-bold uppercase mb-1">已累计</p>
          <p className="text-lg font-black text-slate-900">1.6h</p>
        </div>
      </div>

      {!isActive && !isRinging && (
        <div className="text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em] animate-pulse">
          提示: 在圆环区域左右拖动可调整时间
        </div>
      )}
    </div>
  );
};
