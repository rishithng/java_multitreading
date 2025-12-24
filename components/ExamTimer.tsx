
import React, { useEffect } from 'react';
import { Clock } from 'lucide-react';

interface ExamTimerProps {
  seconds: number;
  onTimeUp: () => void;
  isActive: boolean;
}

const ExamTimer: React.FC<ExamTimerProps> = ({ seconds, onTimeUp, isActive }) => {
  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (isActive && seconds <= 0) {
      onTimeUp();
    }
  }, [seconds, isActive, onTimeUp]);

  const getColorClass = () => {
    if (seconds > 60) return 'text-emerald-400';
    if (seconds > 20) return 'text-amber-400';
    return 'text-rose-500 animate-pulse';
  };

  return (
    <div className={`flex items-center gap-4 p-3 bg-black/40 rounded-2xl border border-slate-800 shadow-xl px-6`}>
      <Clock className={`w-5 h-5 ${getColorClass()}`} />
      <div className="flex flex-col">
        <span className="text-[8px] uppercase font-black text-slate-500 tracking-[0.2em]">Runtime Remaining</span>
        <span className={`text-2xl font-mono font-black ${getColorClass()}`}>
          {formatTime(seconds)}
        </span>
      </div>
    </div>
  );
};

export default ExamTimer;
