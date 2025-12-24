
import React from 'react';
import { ExamSession, ExamStatus } from '../types';
import { ShieldAlert, Save, Cpu, Terminal } from 'lucide-react';

interface SessionRowProps {
  session: ExamSession;
}

const SessionRow: React.FC<SessionRowProps> = ({ session }) => {
  const getStatusColor = (status: ExamStatus) => {
    switch (status) {
      case ExamStatus.IN_PROGRESS: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case ExamStatus.COMPLETED: return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case ExamStatus.EVALUATING: return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30 animate-pulse';
      case ExamStatus.TIMED_OUT: return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="group flex items-center justify-between p-4 bg-slate-900/40 rounded-2xl border border-slate-800/50 hover:border-slate-600 transition-all hover:bg-slate-800/40 shadow-lg">
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-bold text-slate-200 truncate text-sm">{session.studentName}</span>
          {session.isVirtual && <span className="text-[8px] px-1 bg-amber-500/20 text-amber-400 rounded border border-amber-500/20 font-bold uppercase">Virtual</span>}
        </div>
        <div className="flex items-center gap-2 text-[9px] text-slate-500 font-mono">
           <Terminal className="w-2.5 h-2.5" />
           <span className="truncate">{session.id.slice(0, 8)}</span>
           <div className="w-1 h-1 rounded-full bg-slate-800"></div>
           {/* Fix: Property 'subject' does not exist on type 'ExamSession'. Using examTitle instead. */}
           <span className="truncate">{session.examTitle}</span>
        </div>
      </div>
      
      <div className="flex items-center gap-4 ml-4">
        <div className="flex -space-x-1">
          {session.isSaving && <div className="p-1 rounded bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 scale-75 animate-bounce"><Save className="w-3 h-3" /></div>}
          {session.cheatingCount > 0 && <div className="p-1 rounded bg-rose-500 text-white shadow-lg shadow-rose-500/20 scale-75 animate-pulse"><ShieldAlert className="w-3 h-3" /></div>}
        </div>
        <div className={`px-2 py-1 rounded-lg text-[8px] font-black border tracking-widest uppercase ${getStatusColor(session.status)}`}>
          {session.status}
        </div>
      </div>
    </div>
  );
};

export default SessionRow;
