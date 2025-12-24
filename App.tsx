
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { geminiService } from './services/geminiService';
import { Exam, ExamSession, ExamStatus, Question, Notification, User, UserRole } from './types';
import ExamTimer from './components/ExamTimer';
import SessionRow from './components/SessionRow';
import { 
  CheckCircle, Users, Zap, Activity, Cpu, LogOut, GraduationCap, Briefcase, 
  Save, Binary, Layout, Plus, List, ChevronLeft, ChevronRight, BookOpen, Clock,
  User as UserIcon, Sparkles, Loader2, XCircle, HelpCircle, MessageSquare, Terminal
} from 'lucide-react';

const AUTO_SAVE_INTERVAL = 10000;

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('student');
  const [authForm, setAuthForm] = useState({ username: '', password: '', fullName: '' });

  const [exams, setExams] = useState<Exam[]>([]);
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);

  const [isCreatingExam, setIsCreatingExam] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSettings, setAiSettings] = useState({
    subject: '',
    count: 5,
    difficulty: 'intermediate'
  });
  const [newExam, setNewExam] = useState<Partial<Exam>>({
    title: '',
    duration: 300,
    questions: []
  });

  const [activeView, setActiveView] = useState<'dashboard' | 'help'>('dashboard');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const timersRef = useRef<Record<string, number>>({});
  const autoSaveRef = useRef<Record<string, number>>({});
  const locksRef = useRef<Record<string, boolean>>({});

  const activeSession = sessions.find(s => s.id === activeSessionId);

  useEffect(() => {
    const savedUser = localStorage.getItem('jvm_user');
    if (savedUser) setCurrentUser(JSON.parse(savedUser));

    const savedExams = localStorage.getItem('jvm_exams');
    if (savedExams) setExams(JSON.parse(savedExams));
    
    const savedSessions = localStorage.getItem('exam_sessions');
    if (savedSessions) setSessions(JSON.parse(savedSessions));

    if (!savedExams) {
      const defaultExam: Exam = {
        id: 'default-001',
        title: 'Basic Computing Test',
        duration: 300,
        createdAt: Date.now(),
        questions: [
          { id: 'q1', text: 'What is a Race Condition?', options: ['A state where output depends on sequence of events', 'A fast running thread', 'A hardware error', 'Memory overflow'], correctAnswer: 'A state where output depends on sequence of events', explanation: 'Race conditions occur when multiple threads access shared data.', points: 10 },
          { id: 'q2', text: 'Which mechanism prevents simultaneous access?', options: ['Mutex', 'Pointer', 'Array', 'Buffer'], correctAnswer: 'Mutex', explanation: 'Mutex stands for Mutual Exclusion.', points: 10 }
        ]
      };
      setExams([defaultExam]);
      localStorage.setItem('jvm_exams', JSON.stringify([defaultExam]));
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('exam_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const pushNotification = useCallback((message: string, type: Notification['type'] = 'info') => {
    const id = crypto.randomUUID();
    setNotifications(prev => [{ id, message, timestamp: Date.now(), type }, ...prev].slice(0, 5));
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4000);
  }, []);

  const addLog = useCallback((sessionId: string, message: string) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? {
      ...s,
      evaluationLogs: [...s.evaluationLogs, `[${new Date().toLocaleTimeString()}] ${message}`].slice(-40)
    } : s));
  }, []);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    const db = JSON.parse(localStorage.getItem('jvm_db') || '[]');
    
    if (isSigningUp) {
      if (db.find((u: User) => u.username === authForm.username)) {
        pushNotification("This username is already taken", "warning");
        return;
      }
      const newUser = { ...authForm, id: crypto.randomUUID(), role: authRole };
      db.push(newUser);
      localStorage.setItem('jvm_db', JSON.stringify(db));
      setIsSigningUp(false);
      pushNotification("Account created successfully", "success");
    } else {
      const found = db.find((u: User) => u.username === authForm.username && u.password === authForm.password && u.role === authRole);
      if (found) {
        setCurrentUser(found);
        localStorage.setItem('jvm_user', JSON.stringify(found));
        pushNotification("Welcome back", "success");
      } else {
        pushNotification("Invalid details, please try again", "warning");
      }
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setActiveSessionId(null);
    localStorage.removeItem('jvm_user');
  };

  const handleAiGenerate = async () => {
    if (!aiSettings.subject) {
      pushNotification("Please enter a subject first", "warning");
      return;
    }
    setIsAiGenerating(true);
    try {
      const generated = await geminiService.generateExamQuestions(
        aiSettings.subject, 
        aiSettings.count, 
        aiSettings.difficulty
      );
      setNewExam(prev => ({
        ...prev,
        questions: generated,
        title: prev.title || `${aiSettings.subject} Exam`
      }));
      pushNotification(`Created ${generated.length} questions.`, "success");
    } catch (error) {
      pushNotification("Failed to create questions.", "warning");
    } finally {
      setIsAiGenerating(false);
    }
  };

  const saveCreatedExam = () => {
    if (!newExam.title || !newExam.questions?.length) {
      pushNotification("Title and questions are required", "warning");
      return;
    }
    const exam: Exam = {
      id: crypto.randomUUID(),
      title: newExam.title,
      duration: newExam.duration || 300,
      questions: newExam.questions,
      createdAt: Date.now()
    };
    const updatedExams = [...exams, exam];
    setExams(updatedExams);
    localStorage.setItem('jvm_exams', JSON.stringify(updatedExams));
    setIsCreatingExam(false);
    setNewExam({ title: '', duration: 300, questions: [] });
    setAiSettings({ subject: '', count: 5, difficulty: 'intermediate' });
    pushNotification("Exam saved", "success");
  };

  const submitExam = async (sessionId: string, method: 'MANUAL' | 'AUTO' | 'FORCE' = 'MANUAL') => {
    if (locksRef.current[sessionId]) return;
    locksRef.current[sessionId] = true;

    const session = sessions.find(s => s.id === sessionId);
    if (!session || session.status === ExamStatus.COMPLETED) return;

    if (timersRef.current[sessionId]) clearInterval(timersRef.current[sessionId]);
    if (autoSaveRef.current[sessionId]) clearInterval(autoSaveRef.current[sessionId]);

    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, status: ExamStatus.EVALUATING, submitMethod: method } : s));
    addLog(sessionId, `Submitting answers...`);

    try {
      for (let i = 0; i <= 100; i += 25) {
        setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, evaluationProgress: i } : s));
        await new Promise(r => setTimeout(r, 400));
      }

      const result = await geminiService.evaluateExam(session.questions, session.answers, session.examTitle, session.studentName);
      setSessions(prev => prev.map(s => s.id === sessionId ? { 
        ...s, 
        status: ExamStatus.COMPLETED, 
        score: result.score,
        feedback: result.feedback,
        evaluationLogs: [...s.evaluationLogs, `[System] Grading complete: ${result.score}%`]
      } : s));
      
      pushNotification(`Exam finished! Your score: ${result.score}%`, "success");
    } catch (e) {
      locksRef.current[sessionId] = false;
      addLog(sessionId, "Something went wrong during grading.");
    }
  };

  const startExamThread = async (exam: Exam) => {
    if (activeSessionId) {
      pushNotification("Finish your current exam first", "warning");
      return;
    }

    const hasAlreadyTaken = sessions.some(s => 
      s.examId === exam.id && 
      s.studentName === currentUser?.fullName && 
      (s.status === ExamStatus.COMPLETED || s.status === ExamStatus.TIMED_OUT)
    );

    if (hasAlreadyTaken) {
      pushNotification("You have already taken this test.", "warning");
      return;
    }

    const newId = crypto.randomUUID();
    const newSession: ExamSession = {
      id: newId,
      studentName: currentUser?.fullName || 'Student',
      examId: exam.id,
      examTitle: exam.title,
      status: ExamStatus.IN_PROGRESS,
      questions: exam.questions,
      answers: {},
      score: 0,
      totalPoints: exam.questions.length * 10,
      timeRemaining: exam.duration,
      evaluationLogs: [`[System] Started exam: ${exam.title}`],
      cheatingCount: 0,
      isSaving: false,
      evaluationProgress: 0
    };

    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newId);
    setCurrentQuestionIdx(0);

    timersRef.current[newId] = window.setInterval(() => {
      setSessions(prev => prev.map(s => {
        if (s.id === newId && s.status === ExamStatus.IN_PROGRESS) {
          if (s.timeRemaining <= 1) {
            submitExam(newId, 'AUTO');
            return { ...s, timeRemaining: 0, status: ExamStatus.TIMED_OUT };
          }
          return { ...s, timeRemaining: s.timeRemaining - 1 };
        }
        return s;
      }));
    }, 1000);

    autoSaveRef.current[newId] = window.setInterval(() => {
      setSessions(prev => prev.map(s => {
        if (s.id === newId && s.status === ExamStatus.IN_PROGRESS) {
          addLog(newId, "Background save completed.");
          return { ...s, isSaving: true };
        }
        return s;
      }));
      setTimeout(() => setSessions(prev => prev.map(s => s.id === newId ? { ...s, isSaving: false } : s)), 800);
    }, AUTO_SAVE_INTERVAL);
  };

  const handleAnswer = (questionId: string, answer: string) => {
    if (!activeSessionId) return;
    setSessions(prev => prev.map(s => s.id === activeSessionId ? {
      ...s,
      answers: { ...s.answers, [questionId]: answer }
    } : s));
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-900">
        <div className="mb-12 flex flex-col items-center animate-in fade-in slide-in-from-top-10 duration-700">
          <div className="p-4 bg-indigo-600 rounded-3xl shadow-xl mb-4">
            <BookOpen className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-center">Online Exam System</h1>
          <p className="text-slate-500 font-medium text-sm text-center">Take tests anytime, anywhere</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full">
          {['student', 'teacher'].map((role) => (
            <div 
              key={role}
              onClick={() => setAuthRole(role as UserRole)}
              className={`p-8 rounded-[2rem] border-2 transition-all cursor-pointer flex flex-col min-h-[400px] ${authRole === role ? 'bg-white border-indigo-600 shadow-2xl scale-[1.02]' : 'bg-slate-100 border-slate-200 grayscale opacity-60 hover:grayscale-0'}`}
            >
              <div className="flex items-center justify-between mb-6">
                <div className={`p-4 rounded-2xl ${authRole === role ? 'bg-indigo-600 shadow-lg' : 'bg-slate-300'}`}>
                  {role === 'student' ? <GraduationCap className="w-6 h-6 text-white" /> : <Briefcase className="w-6 h-6 text-white" />}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{role} Mode</span>
              </div>
              <h2 className="text-2xl font-bold mb-2 capitalize">{role} Login</h2>
              <p className="text-slate-500 text-sm mb-8">Sign in to access your dashboard.</p>
              
              {authRole === role && (
                <form onSubmit={handleAuth} className="mt-auto space-y-3 animate-in fade-in slide-in-from-bottom-4">
                  {isSigningUp && <input required className="w-full bg-white border border-slate-300 p-3 rounded-xl outline-none text-sm" placeholder="Your Full Name" value={authForm.fullName} onChange={e => setAuthForm({...authForm, fullName: e.target.value})} />}
                  <input required className="w-full bg-white border border-slate-300 p-3 rounded-xl outline-none text-sm" placeholder="Username" value={authForm.username} onChange={e => setAuthForm({...authForm, username: e.target.value})} />
                  <input required type="password" className="w-full bg-white border border-slate-300 p-3 rounded-xl outline-none text-sm" placeholder="Password" value={authForm.password} onChange={e => setAuthForm({...authForm, password: e.target.value})} />
                  <button type="submit" className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg transition-all active:scale-95">
                    {isSigningUp ? 'Sign Up' : 'Submit'}
                  </button>
                  <button type="button" onClick={() => setIsSigningUp(!isSigningUp)} className="w-full text-[10px] font-bold text-slate-400 hover:text-indigo-600 uppercase">
                    {isSigningUp ? 'I have an account' : 'Create an account'}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const renderDashboard = () => {
    if (currentUser.role === 'teacher') {
      return (
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Teacher Dashboard</h2>
            <button onClick={() => setIsCreatingExam(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg hover:bg-indigo-500 transition-all">
              <Plus className="w-4 h-4" /> Create New Exam
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
               <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><List className="w-5 h-5" /> All Exams</h3>
               <div className="space-y-3">
                 {exams.map(e => (
                   <div key={e.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm">{e.title}</p>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">{e.questions.length} Questions • {e.duration/60} Mins</p>
                      </div>
                      <div className="text-[10px] bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full font-bold uppercase tracking-widest">LIVE</div>
                   </div>
                 ))}
               </div>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
               <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Activity className="w-5 h-5" /> Recent Students</h3>
               <div className="space-y-3">
                 {sessions.filter(s => s.status === ExamStatus.EVALUATING || s.status === ExamStatus.COMPLETED).map(s => (
                   <div key={s.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-xs">{s.studentName}</span>
                        <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-tighter ${s.status === ExamStatus.COMPLETED ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
                          {s.status === ExamStatus.COMPLETED ? `SCORE: ${s.score}%` : 'GRADING'}
                        </span>
                      </div>
                      {s.status === ExamStatus.EVALUATING && (
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 transition-all duration-300 shadow-lg" style={{ width: `${s.evaluationProgress}%` }}></div>
                        </div>
                      )}
                   </div>
                 ))}
                 {sessions.length === 0 && <p className="text-center py-10 text-slate-400 text-sm italic">No data yet.</p>}
               </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <h2 className="text-2xl font-bold">Available Exams</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exams.map(e => {
            const hasAlreadyTaken = sessions.some(s => 
              s.examId === e.id && 
              s.studentName === currentUser?.fullName && 
              (s.status === ExamStatus.COMPLETED || s.status === ExamStatus.TIMED_OUT)
            );
            return (
              <div key={e.id} className={`bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 flex flex-col transition-all ${hasAlreadyTaken ? 'opacity-60 grayscale' : 'hover:border-indigo-300'}`}>
                <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6">
                  <BookOpen className="w-7 h-7 text-indigo-600" />
                </div>
                <h3 className="font-bold text-xl mb-2">{e.title}</h3>
                <div className="flex items-center gap-4 text-slate-400 text-xs mb-8">
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {e.duration/60} mins</span>
                  <span className="flex items-center gap-1.5"><List className="w-4 h-4" /> {e.questions.length} MCQ</span>
                </div>
                {hasAlreadyTaken ? (
                  <div className="mt-auto py-4 bg-slate-100 text-rose-500 rounded-2xl text-xs font-bold text-center border border-rose-100 px-4">
                    You have already taken this test.
                  </div>
                ) : (
                  <button 
                    onClick={() => startExamThread(e)}
                    className="mt-auto py-4 bg-indigo-600 text-white rounded-2xl text-xs font-bold shadow-xl hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    Start Exam
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderHelp = () => (
    <div className="max-w-4xl mx-auto bg-white p-12 rounded-[3rem] shadow-sm border border-slate-200 space-y-10">
      <h2 className="text-3xl font-black text-indigo-600 uppercase tracking-tight text-center">How the System Works</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center"><UserIcon className="w-6 h-6 text-emerald-600" /></div>
             <h4 className="font-bold text-lg">Independent Sessions</h4>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed">Every student gets their own private session. Multiple students can take the same exam at the same time without any issues.</p>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center"><Clock className="w-6 h-6 text-amber-600" /></div>
             <h4 className="font-bold text-lg">Automatic Timer</h4>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed">A timer tracks your progress. If time runs out, your work is saved and submitted automatically.</p>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center"><Save className="w-6 h-6 text-indigo-600" /></div>
             <h4 className="font-bold text-lg">Safe Saving</h4>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed">We save your progress every few seconds in the background. You won't lose your work if your connection drops.</p>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center"><Activity className="w-6 h-6 text-purple-600" /></div>
             <h4 className="font-bold text-lg">Personal AI Feedback</h4>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed">Our AI grader reviews your specific mistakes and gives you personal advice on what to study next.</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden">
      <aside className={`${isSidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white border-r border-slate-200 flex flex-col relative z-20`}>
        <div className="p-8 border-b border-slate-200">
          <div className="flex items-center gap-4 mb-10">
            <div className={`p-3 rounded-2xl bg-indigo-600 shadow-xl shadow-indigo-600/20`}>
              <Binary className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter uppercase">EXAM SYSTEM</h1>
          </div>
          
          <div className="flex items-center gap-4 p-5 bg-slate-50 rounded-[2rem] border border-slate-200 mb-6">
             <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white text-lg shadow-lg">
               {currentUser?.fullName?.charAt(0) || 'U'}
             </div>
             <div className="flex flex-col min-w-0">
               <span className="text-sm font-bold truncate">{currentUser?.fullName}</span>
               <span className="text-[10px] text-indigo-500 font-black uppercase tracking-widest">{currentUser?.role}</span>
             </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-center px-4 mb-4">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Session Monitor</span>
          </div>
          {sessions.map(s => (
            <div key={s.id} onClick={() => s.studentName === currentUser?.fullName && setActiveSessionId(s.id)} className={`cursor-pointer transition-all ${activeSessionId === s.id ? 'scale-[1.02]' : 'hover:scale-[1.01]'}`}>
              <SessionRow session={s} />
              {currentUser?.role === 'teacher' && s.status === ExamStatus.IN_PROGRESS && (
                <button 
                  onClick={(e) => { e.stopPropagation(); submitExam(s.id, 'FORCE'); }}
                  className="w-full mt-2 py-2 bg-rose-50 text-rose-500 text-[9px] font-black rounded-xl border border-rose-100 hover:bg-rose-500 hover:text-white transition-all uppercase"
                >
                  Force Stop
                </button>
              )}
            </div>
          ))}
          {sessions.length === 0 && <p className="text-center py-20 text-slate-300 text-[10px] font-black uppercase tracking-widest">No Active Sessions</p>}
        </div>

        <div className="p-6 border-t border-slate-200">
           <button onClick={logout} className="w-full py-4 bg-white border border-slate-200 text-slate-500 hover:text-rose-500 rounded-2xl text-xs font-bold flex items-center justify-center gap-3 transition-all hover:border-rose-200">
              <LogOut className="w-5 h-5" /> LOGOUT
           </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative bg-slate-50 overflow-hidden">
        <header className="h-20 border-b border-slate-200 bg-white/80 backdrop-blur-md flex items-center justify-between px-10 sticky top-0 z-10">
           <div className="flex items-center gap-6">
             <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-3 hover:bg-slate-100 rounded-2xl text-slate-400 transition-colors">
               <Users className="w-6 h-6" />
             </button>
             <div className="h-6 w-px bg-slate-200"></div>
             <nav className="flex items-center gap-10">
                <button onClick={() => { setActiveView('dashboard'); setActiveSessionId(null); }} className={`text-sm font-bold transition-all ${activeView === 'dashboard' ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-600'}`}>Dashboard</button>
                <button onClick={() => { setActiveView('help'); setActiveSessionId(null); }} className={`text-sm font-bold transition-all ${activeView === 'help' ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-600'}`}>Information</button>
             </nav>
           </div>

           <div className="flex items-center gap-6">
              {activeSession && activeSession.status === ExamStatus.IN_PROGRESS && (
                <>
                  <div className="flex items-center gap-3 text-slate-400">
                    <Save className={`w-4 h-4 ${activeSession.isSaving ? 'text-emerald-500 animate-bounce' : ''}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{activeSession.isSaving ? 'Saving...' : 'Safe Mode'}</span>
                  </div>
                  <ExamTimer seconds={activeSession.timeRemaining} isActive={true} onTimeUp={() => {}} />
                  <button onClick={() => submitExam(activeSession.id, 'MANUAL')} className="px-8 py-3 bg-emerald-600 text-white rounded-2xl text-xs font-bold shadow-xl shadow-emerald-600/20 active:scale-95 hover:bg-emerald-700 transition-all">
                    Submit Exam
                  </button>
                </>
              )}
           </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 scrollbar-hide">
          {activeSession ? (
            <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700 pb-20">
               <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-black">{activeSession.examTitle}</h2>
                    <p className="text-xs text-slate-400 font-mono mt-2 uppercase tracking-tighter">Session ID: {activeSession.id}</p>
                  </div>
                  <div className="flex items-center gap-4">
                     <div className={`w-4 h-4 rounded-full animate-pulse ${activeSession.status === ExamStatus.IN_PROGRESS ? 'bg-emerald-500' : 'bg-indigo-500'}`}></div>
                     <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">{activeSession.status}</span>
                  </div>
               </div>

               <div className="min-h-[500px]">
                  {activeSession.status === ExamStatus.IN_PROGRESS && (
                    <div className="space-y-10">
                       <div className="bg-white p-12 rounded-[4rem] shadow-sm border border-slate-200 relative">
                          <span className="absolute top-10 left-12 text-[11px] font-black text-indigo-400 uppercase tracking-[0.4em]">Question {currentQuestionIdx + 1} of {activeSession.questions.length}</span>
                          <h3 className="text-2xl font-bold mt-10 mb-10 leading-relaxed text-slate-800">{activeSession.questions[currentQuestionIdx].text}</h3>
                          <div className="grid grid-cols-1 gap-4">
                             {activeSession.questions[currentQuestionIdx].options.map((opt, i) => (
                               <button 
                                key={i} 
                                onClick={() => handleAnswer(activeSession.questions[currentQuestionIdx].id, opt)}
                                className={`p-6 rounded-3xl border-2 text-left text-sm font-semibold transition-all flex items-center gap-5 ${
                                  activeSession.answers[activeSession.questions[currentQuestionIdx].id] === opt 
                                  ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-xl shadow-indigo-600/5' 
                                  : 'bg-white border-slate-100 hover:border-slate-300 text-slate-600'
                                }`}
                               >
                                  <div className={`w-6 h-6 rounded-xl border-2 flex items-center justify-center flex-shrink-0 transition-colors ${activeSession.answers[activeSession.questions[currentQuestionIdx].id] === opt ? 'bg-indigo-600 border-indigo-600 shadow-lg' : 'border-slate-200'}`}>
                                    {activeSession.answers[activeSession.questions[currentQuestionIdx].id] === opt && <CheckCircle className="w-4 h-4 text-white" />}
                                  </div>
                                  {opt}
                               </button>
                             ))}
                          </div>
                       </div>
                       
                       <div className="flex items-center justify-between px-4">
                          <button 
                            disabled={currentQuestionIdx === 0}
                            onClick={() => setCurrentQuestionIdx(prev => prev - 1)}
                            className="flex items-center gap-3 text-sm font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-all"
                          >
                            <ChevronLeft className="w-6 h-6" /> Back
                          </button>
                          <button 
                            disabled={currentQuestionIdx === activeSession.questions.length - 1}
                            onClick={() => setCurrentQuestionIdx(prev => prev + 1)}
                            className="flex items-center gap-3 text-sm font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 disabled:opacity-20 transition-all"
                          >
                            Next <ChevronRight className="w-6 h-6" />
                          </button>
                       </div>
                    </div>
                  )}

                  {activeSession.status === ExamStatus.EVALUATING && (
                    <div className="bg-white p-24 rounded-[5rem] shadow-sm border border-slate-200 text-center space-y-12 animate-in zoom-in">
                       <Cpu className="w-24 h-24 text-indigo-600 mx-auto animate-pulse" />
                       <div className="space-y-4">
                          <h3 className="text-4xl font-black tracking-tighter uppercase">Grading Exam</h3>
                          <p className="text-slate-400 text-sm max-w-sm mx-auto leading-relaxed italic">The AI is checking your answers and writing personalized feedback...</p>
                       </div>
                       <div className="w-full max-w-lg mx-auto h-3 bg-slate-100 rounded-full overflow-hidden p-1 border border-slate-200">
                          <div className="h-full bg-indigo-600 rounded-full transition-all duration-300 shadow-lg shadow-indigo-600/20" style={{ width: `${activeSession.evaluationProgress}%` }}></div>
                       </div>
                    </div>
                  )}

                  {activeSession.status === ExamStatus.COMPLETED && (
                    <div className="space-y-10 animate-in zoom-in duration-500">
                       <div className="bg-white p-20 rounded-[5rem] shadow-sm border border-slate-200 text-center space-y-12 relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500/20"></div>
                          <div className="w-56 h-56 rounded-full border-[15px] border-emerald-50 flex flex-col items-center justify-center mx-auto bg-white shadow-2xl relative z-10">
                             <span className="text-8xl font-black text-emerald-600 leading-none tracking-tighter">{activeSession.score}</span>
                             <span className="text-xs font-black text-emerald-400 uppercase mt-4 tracking-[0.3em]">Grade</span>
                          </div>
                          <div className="space-y-4">
                             <h3 className="text-4xl font-black tracking-tight">Exam Complete</h3>
                             <p className="text-slate-400 max-w-md mx-auto text-sm leading-relaxed italic">Your work was graded via <span className="text-indigo-600 font-bold uppercase">{activeSession.submitMethod}</span>. Here is what we found.</p>
                          </div>
                          <button onClick={() => { setActiveView('dashboard'); setActiveSessionId(null); }} className="px-14 py-5 bg-indigo-600 text-white rounded-[2.5rem] font-black text-xs shadow-2xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest">
                             Back to Hub
                          </button>
                       </div>

                       {/* Personalized AI Feedback Section */}
                       {activeSession.feedback && (
                         <div className="bg-indigo-600 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden">
                            <Sparkles className="absolute top-8 right-8 w-20 h-20 opacity-10" />
                            <div className="flex items-center gap-4 mb-6">
                               <div className="p-3 bg-white/20 rounded-2xl"><MessageSquare className="w-6 h-6" /></div>
                               <h3 className="text-2xl font-black uppercase tracking-tight">Personal Tutor Feedback</h3>
                            </div>
                            <p className="text-lg leading-relaxed font-medium text-indigo-50 italic">
                               "{activeSession.feedback}"
                            </p>
                         </div>
                       )}

                       <div className="space-y-6">
                         <h3 className="text-2xl font-black px-4 flex items-center gap-3"><Activity className="w-6 h-6 text-indigo-500" /> Review Questions</h3>
                         
                         {activeSession.questions.map((q, idx) => {
                           const studentAnswer = activeSession.answers[q.id];
                           const isCorrect = studentAnswer === q.correctAnswer;
                           return (
                             <div key={q.id} className={`p-10 rounded-[3rem] border-2 bg-white transition-all ${isCorrect ? 'border-emerald-100' : 'border-rose-100 shadow-xl shadow-rose-900/5'}`}>
                                <div className="flex items-start gap-8">
                                   <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 font-black text-xl ${isCorrect ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                                      {idx + 1}
                                   </div>
                                   <div className="flex-1 space-y-6">
                                      <div className="flex items-center justify-between">
                                        <h4 className="text-xl font-bold text-slate-800 leading-tight">{q.text}</h4>
                                        <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                          {isCorrect ? 'Correct' : 'Incorrect'}
                                        </span>
                                      </div>
                                      
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                         {q.options.map((opt, i) => {
                                           const isSelected = opt === studentAnswer;
                                           const isTarget = opt === q.correctAnswer;
                                           return (
                                             <div key={i} className={`p-4 rounded-2xl border-2 text-sm font-semibold flex items-center gap-3 ${
                                               isTarget ? 'bg-emerald-50 border-emerald-400 text-emerald-800' :
                                               isSelected ? 'bg-rose-50 border-rose-400 text-rose-800' :
                                               'bg-slate-50 border-slate-100 text-slate-400'
                                             }`}>
                                                {isTarget ? <CheckCircle className="w-4 h-4" /> : 
                                                 isSelected ? <XCircle className="w-4 h-4" /> : 
                                                 <div className="w-4 h-4" />}
                                                {opt}
                                             </div>
                                           );
                                         })}
                                      </div>

                                      <div className={`p-6 rounded-[2rem] text-sm flex gap-4 ${isCorrect ? 'bg-emerald-50/50 text-emerald-700' : 'bg-indigo-50/50 text-indigo-700'}`}>
                                         <HelpCircle className="w-5 h-5 flex-shrink-0" />
                                         <div>
                                            <p className="font-black uppercase text-[10px] tracking-widest mb-1">Concept</p>
                                            <p className="font-medium leading-relaxed italic">{q.explanation}</p>
                                         </div>
                                      </div>
                                   </div>
                                </div>
                             </div>
                           )
                         })}
                       </div>
                    </div>
                  )}
               </div>

               <div className="p-10 bg-slate-900 rounded-[3rem] shadow-2xl font-mono text-[11px] text-slate-400 overflow-hidden relative">
                  <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-5">
                    <div className="flex items-center gap-4 text-indigo-400 font-bold"><Terminal className="w-5 h-5" /> Activity Log</div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">System Log</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 scrollbar-hide text-[10px]">
                    {activeSession.evaluationLogs.map((log, i) => (
                      <div key={i} className="flex gap-6 animate-in slide-in-from-left-2 duration-300">
                        <span className="text-slate-700 font-black shrink-0">[{i.toString().padStart(3, '0')}]</span>
                        <span className="leading-relaxed">{log}</span>
                      </div>
                    ))}
                    <div className="animate-pulse text-indigo-500 font-black">_</div>
                  </div>
               </div>
            </div>
          ) : activeView === 'help' ? (
            renderHelp()
          ) : (
            renderDashboard()
          )}
        </div>
      </main>

      {isCreatingExam && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-8 animate-in fade-in">
          <div className="bg-white w-full max-w-4xl rounded-[4rem] shadow-2xl p-12 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-4xl font-black tracking-tighter uppercase">Exam Creator</h2>
              <button onClick={() => setIsCreatingExam(false)} className="p-3 bg-slate-100 rounded-2xl text-slate-400 hover:text-rose-500 transition-all">
                <Layout className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase text-slate-400 ml-4 tracking-widest">Exam Name</label>
                  <input className="w-full bg-slate-50 border-2 border-slate-100 p-5 rounded-3xl outline-none focus:border-indigo-600 transition-all text-sm font-bold" placeholder="e.g. History Test" value={newExam.title} onChange={e => setNewExam({...newExam, title: e.target.value})} />
                </div>
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase text-slate-400 ml-4 tracking-widest">Time Limit (Seconds)</label>
                  <input type="number" className="w-full bg-slate-50 border-2 border-slate-100 p-5 rounded-3xl outline-none focus:border-indigo-600 transition-all text-sm font-bold" value={newExam.duration} onChange={e => setNewExam({...newExam, duration: parseInt(e.target.value) || 300})} />
                </div>
              </div>

              <div className="p-10 bg-indigo-50/50 rounded-[3rem] border-2 border-indigo-100 space-y-8 shadow-inner shadow-indigo-600/5">
                <h3 className="text-sm font-black uppercase text-indigo-600 tracking-[0.4em] flex items-center gap-3">
                  <Sparkles className="w-5 h-5" /> Smart Creator
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-1 space-y-2">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Subject</label>
                    <input 
                      className="w-full bg-white border-2 border-indigo-100 p-4 rounded-2xl outline-none focus:border-indigo-400 text-xs font-bold" 
                      placeholder="e.g. Science"
                      value={aiSettings.subject}
                      onChange={e => setAiSettings({...aiSettings, subject: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Number of Questions</label>
                    <input 
                      type="number"
                      className="w-full bg-white border-2 border-indigo-100 p-4 rounded-2xl outline-none focus:border-indigo-400 text-xs font-bold"
                      value={aiSettings.count}
                      onChange={e => setAiSettings({...aiSettings, count: Math.min(20, Math.max(1, parseInt(e.target.value) || 1))})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Difficulty</label>
                    <select 
                      className="w-full bg-white border-2 border-indigo-100 p-4 rounded-2xl outline-none focus:border-indigo-400 text-xs font-bold appearance-none"
                      value={aiSettings.difficulty}
                      onChange={e => setAiSettings({...aiSettings, difficulty: e.target.value})}
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <button 
                  disabled={isAiGenerating}
                  onClick={handleAiGenerate}
                  className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-xs shadow-2xl hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-4 transition-all uppercase tracking-widest"
                >
                  {isAiGenerating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Zap className="w-6 h-6" />}
                  {isAiGenerating ? 'AI is creating questions...' : 'Generate Questions with AI'}
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <h4 className="font-black text-lg flex items-center gap-3">
                    <List className="w-6 h-6 text-indigo-500" /> Exam List ({newExam.questions?.length || 0})
                  </h4>
                  <button 
                    onClick={() => {
                      const q: Question = { id: crypto.randomUUID(), text: 'New Question?', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A', explanation: 'Added manually.', points: 10 };
                      setNewExam({...newExam, questions: [...(newExam.questions || []), q]});
                    }}
                    className="text-[11px] font-black text-indigo-600 uppercase tracking-widest hover:text-indigo-800 transition-colors"
                  >
                    + Add Question Manually
                  </button>
                </div>
                <div className="space-y-4 max-h-80 overflow-y-auto pr-4 scrollbar-hide">
                  {newExam.questions?.map((q, idx) => (
                    <div key={q.id} className="p-8 bg-slate-50 rounded-[2.5rem] border-2 border-slate-100 space-y-5 relative group transition-all hover:bg-white hover:border-indigo-100">
                       <input className="w-full bg-transparent font-bold text-sm outline-none border-b-2 border-transparent focus:border-indigo-200 py-1" value={q.text} onChange={e => {
                         const qs = [...newExam.questions!];
                         qs[idx].text = e.target.value;
                         setNewExam({...newExam, questions: qs});
                       }} />
                       <div className="grid grid-cols-2 gap-3">
                          {q.options.map((opt, oi) => (
                            <input key={oi} className="bg-white border-2 border-slate-100 p-3 rounded-2xl text-xs font-semibold outline-none focus:border-indigo-200" value={opt} onChange={e => {
                              const qs = [...newExam.questions!];
                              qs[idx].options[oi] = e.target.value;
                              setNewExam({...newExam, questions: qs});
                            }} />
                          ))}
                       </div>
                       <button 
                        onClick={() => {
                          const qs = newExam.questions?.filter((_, i) => i !== idx);
                          setNewExam({...newExam, questions: qs});
                        }}
                        className="absolute -top-3 -right-3 w-8 h-8 bg-rose-500 text-white rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-xs font-black shadow-lg"
                       >
                         x
                       </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-6 pt-10 border-t border-slate-100">
                <button onClick={() => setIsCreatingExam(false)} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-[2.5rem] font-black text-xs hover:bg-slate-200 transition-all uppercase tracking-widest">Cancel</button>
                <button onClick={saveCreatedExam} className="flex-1 py-5 bg-indigo-600 text-white rounded-[2.5rem] font-black text-xs shadow-2xl hover:bg-indigo-700 transition-all uppercase tracking-widest">Save Exam</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-12 right-12 flex flex-col gap-4 pointer-events-none z-50">
        {notifications.map(n => (
          <div key={n.id} className={`p-6 rounded-3xl border shadow-2xl min-w-[360px] animate-in slide-in-from-right-full backdrop-blur-2xl pointer-events-auto border-l-[12px] ${
            n.type === 'success' ? 'bg-white/95 border-emerald-500 text-emerald-800' :
            n.type === 'warning' ? 'bg-white/95 border-rose-500 text-rose-800' :
            'bg-white/95 border-slate-300 text-slate-800'
          }`}>
             <div className="flex items-center gap-5">
                <Activity className="w-6 h-6 shrink-0 opacity-40" />
                <div className="flex flex-col">
                   <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Notice</span>
                   <p className="text-sm font-bold tracking-tight">{n.message}</p>
                </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
