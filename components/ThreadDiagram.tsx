
import React from 'react';
import { ThreadState, ThreadType } from '../types';
import { Cpu, User, Clock, Save, Activity } from 'lucide-react';

interface ThreadDiagramProps {
  threads: ThreadState[];
}

const ThreadDiagram: React.FC<ThreadDiagramProps> = ({ threads }) => {
  const mainThread = threads.find(t => t.type === ThreadType.MAIN);
  const workerThreads = threads.filter(t => t.type === ThreadType.WORKER);
  
  const getIcon = (type: ThreadType) => {
    switch (type) {
      case ThreadType.MAIN: return <Cpu className="w-4 h-4" />;
      case ThreadType.WORKER: return <User className="w-4 h-4" />;
      case ThreadType.TIMER: return <Clock className="w-4 h-4" />;
      case ThreadType.AUTO_SAVE: return <Save className="w-4 h-4" />;
      case ThreadType.EVALUATOR: return <Activity className="w-4 h-4" />;
    }
  };

  const getColor = (status: string) => {
    if (status === 'RUNNING') return 'text-emerald-400 border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]';
    if (status === 'WAITING') return 'text-amber-400 border-amber-500/50 bg-amber-500/10';
    return 'text-slate-500 border-slate-800 bg-slate-900/50 opacity-40';
  };

  return (
    <div className="p-8 bg-black/40 border border-slate-800 rounded-[2rem] overflow-hidden">
      <div className="flex flex-col items-center gap-12">
        {/* Main Server Thread */}
        {mainThread && (
          <div className={`flex flex-col items-center p-4 border-2 rounded-2xl transition-all duration-500 ${getColor(mainThread.status)}`}>
            {getIcon(mainThread.type)}
            <span className="text-[10px] font-black mt-2 uppercase tracking-widest">{mainThread.label}</span>
          </div>
        )}

        <div className="w-full flex flex-wrap justify-center gap-12 relative">
          {/* Connection Lines (Simulated with relative positioning) */}
          <div className="absolute -top-12 left-1/2 w-0.5 h-12 bg-slate-800"></div>

          {workerThreads.map(worker => {
            const children = threads.filter(t => t.parentId === worker.id);
            return (
              <div key={worker.id} className="flex flex-col items-center gap-6 animate-in zoom-in duration-500">
                <div className={`p-4 border-2 rounded-2xl flex flex-col items-center transition-all ${getColor(worker.status)}`}>
                  {getIcon(worker.type)}
                  <span className="text-[9px] font-bold mt-1 uppercase">{worker.label}</span>
                  <span className="text-[8px] font-mono opacity-60">ID: {worker.id.slice(0, 4)}</span>
                </div>
                
                <div className="flex gap-4">
                  {children.map(child => (
                    <div key={child.id} className={`p-3 border rounded-xl flex flex-col items-center transition-all ${getColor(child.status)}`}>
                      {getIcon(child.type)}
                      <span className="text-[7px] font-bold mt-1 uppercase">{child.type.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {workerThreads.length === 0 && (
            <div className="text-slate-700 font-mono text-xs py-10">NO ACTIVE WORKER NODES</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThreadDiagram;
