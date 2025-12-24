
export enum ExamStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  IN_PROGRESS = 'IN_PROGRESS',
  EVALUATING = 'EVALUATING',
  COMPLETED = 'COMPLETED',
  TIMED_OUT = 'TIMED_OUT'
}

export type UserRole = 'teacher' | 'student';

export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  role: UserRole;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
}

export interface Exam {
  id: string;
  title: string;
  duration: number; // in seconds
  questions: Question[];
  createdAt: number;
}

export interface Notification {
  id: string;
  message: string;
  timestamp: number;
  type: 'info' | 'warning' | 'success';
}

export enum ThreadType {
  MAIN = 'MAIN',
  WORKER = 'WORKER',
  TIMER = 'TIMER',
  AUTO_SAVE = 'AUTO_SAVE',
  EVALUATOR = 'EVALUATOR'
}

export interface ThreadState {
  id: string;
  parentId?: string;
  type: ThreadType;
  label: string;
  status: 'RUNNING' | 'WAITING' | 'TERMINATED';
}

export interface ExamSession {
  id: string;
  studentName: string;
  examId: string;
  examTitle: string;
  status: ExamStatus;
  questions: Question[];
  answers: Record<string, string>;
  score: number;
  totalPoints: number;
  timeRemaining: number;
  evaluationLogs: string[];
  cheatingCount: number;
  isSaving: boolean;
  isVirtual?: boolean;
  submitMethod?: 'MANUAL' | 'AUTO' | 'FORCE';
  evaluationProgress: number;
  feedback?: string;
}

export interface EvaluationResult {
  score: number;
  feedback: string;
  correctCount: number;
}
