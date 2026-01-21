
import React, { useState, useEffect, useRef } from 'react';
import { X, Trash2, Pause, Play, Info } from 'lucide-react';
import { TimelineRecord } from '../types';

interface VoiceRecorderModalProps {
  onClose: () => void;
  onSave: (record: Partial<TimelineRecord>) => void;
}

export const VoiceRecorderModal: React.FC<VoiceRecorderModalProps> = ({ onClose, onSave }) => {
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState<'recording' | 'paused' | 'saving' | 'transcribing'>('recording');
  const [volume, setVolume] = useState(0);
  const [longPressProgress, setLongPressProgress] = useState(0);

  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const animationRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressIntervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const LONG_PRESS_DURATION = 1000;

  useEffect(() => {
    async function setupAudio() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioCtxRef.current = audioContext;
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;

        const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          if (audioChunksRef.current.length > 0) {
            setStatus('transcribing');
            const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = () => {
              const base64 = reader.result as string;
              onSave({ audioBase64: base64, timestamp: Date.now() });
              onClose();
            };
          } else {
            onClose();
          }
        };

        recorder.start();

        const updateVolume = () => {
          if (analyserRef.current) {
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
            setVolume(sum / dataArray.length);
          }
          animationRef.current = requestAnimationFrame(updateVolume);
        };
        updateVolume();
      } catch (err) {
        alert("麦克风启动失败，请检查权限。");
        onClose();
      }
    }

    setupAudio();
    return () => cleanup();
  }, []);

  const cleanup = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') audioCtxRef.current.close();
    clearLongPressTimers();
  };

  const clearLongPressTimers = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    if (longPressIntervalRef.current) clearInterval(longPressIntervalRef.current);
    longPressTimerRef.current = null;
    longPressIntervalRef.current = null;
  };

  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = window.setInterval(() => setSeconds(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  const handleStop = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      setStatus('saving');
      mediaRecorderRef.current.stop();
      clearLongPressTimers();
    }
  };

  const handlePressStart = () => {
    startTimeRef.current = Date.now();
    setLongPressProgress(0);
    longPressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      setLongPressProgress(Math.min(elapsed / LONG_PRESS_DURATION, 1));
    }, 20);
    longPressTimerRef.current = window.setTimeout(handleStop, LONG_PRESS_DURATION);
  };

  const handlePressEnd = () => {
    const elapsed = Date.now() - startTimeRef.current;
    if (elapsed < LONG_PRESS_DURATION && status !== 'saving') {
      if (mediaRecorderRef.current) {
        if (status === 'recording') {
          mediaRecorderRef.current.pause();
          setStatus('paused');
        } else {
          mediaRecorderRef.current.resume();
          setStatus('recording');
        }
      }
    }
    clearLongPressTimers();
    setLongPressProgress(0);
  };

  const handleDelete = () => {
    if (window.confirm('确定放弃录音并删除吗？')) {
      // 直接关闭，不触发 onSave
      cleanup();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-[#F7F7F7] flex flex-col animate-in fade-in duration-200">
      <div className="px-6 pt-12 pb-6 flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-900 font-black text-xl">
           <div className={`w-3 h-3 rounded-full ${status === 'recording' ? 'bg-rose-500 animate-pulse' : 'bg-slate-300'}`} />
           {status === 'recording' ? '录制中' : (status === 'paused' ? '已暂停' : (status === 'transcribing' ? '正在转文字...' : '正在保存...'))}
        </div>
        <button onClick={() => { if(window.confirm('退出将丢失录音，确定吗？')) onClose(); }} className="p-3 bg-white rounded-2xl shadow-sm"><X className="w-6 h-6" /></button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-12">
        <div className="relative w-72 h-72 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-brand-green/30" style={{ transform: `scale(${1 + (volume / 100)})` }} />
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle cx="50%" cy="50%" r="120" stroke="#E8EBE0" strokeWidth="4" fill="white" />
            <circle cx="50%" cy="50%" r="120" stroke="#6A7056" strokeWidth="6" fill="transparent" strokeDasharray={754} strokeDashoffset={754 - (seconds % 60) * (754/60)} />
          </svg>
          <div className="z-10 text-6xl font-black text-slate-900 tracking-tighter">
            {Math.floor(seconds / 60).toString().padStart(2, '0')}:{(seconds % 60).toString().padStart(2, '0')}
          </div>
        </div>

        <div className="flex items-center gap-10">
          <button onClick={handleDelete} className="p-6 bg-white rounded-full text-slate-300 hover:text-rose-500 shadow-sm border border-slate-100 active:scale-90 transition-all">
            <Trash2 className="w-8 h-8" />
          </button>

          <div className="relative">
            <svg className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] -rotate-90 pointer-events-none">
              <circle cx="50%" cy="50%" r="58" stroke="#6A7056" strokeWidth="4" fill="transparent" strokeDasharray={364} strokeDashoffset={364 - (longPressProgress * 364)} />
            </svg>
            <button 
              onMouseDown={handlePressStart} onMouseUp={handlePressEnd} onTouchStart={handlePressStart} onTouchEnd={handlePressEnd}
              className={`w-28 h-28 rounded-full flex items-center justify-center shadow-2xl active:scale-95 transition-all ${status === 'recording' ? 'bg-brand-green text-brand-green-dark' : 'bg-slate-200 text-slate-600'}`}
            >
              {status === 'recording' ? <Pause className="w-12 h-12 fill-current" /> : <Play className="w-12 h-12 fill-current ml-2" />}
            </button>
          </div>
        </div>

        <div className="bg-yellow-400 px-6 py-3 rounded-2xl shadow-lg border-2 border-white animate-bounce">
           <span className="text-sm font-black text-slate-900">长按 1s 结束并保存</span>
        </div>
      </div>
    </div>
  );
};
