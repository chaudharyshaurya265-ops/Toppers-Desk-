export type ClassLevel = '9' | '10' | '12';

export type SubjectKey =
  | 'mathematics'
  | 'science'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'social-science'
  | 'english'
  | 'hindi';

export type ChapterStatus = 'unstarted' | 'needs-revision' | 'learned';

export type StudyTab = 'ncert' | 'summary' | 'pyqs' | 'mock' | 'viva';

export type ChapterModule = 'ncert' | 'videos' | 'notes' | 'studio' | 'pyqs' | 'mock' | 'viva';

export type AppRoute =
  | { page: 'landing' }
  | { page: 'vault' }
  | { page: 'sample-papers' }
  | { page: 'class'; classId: ClassLevel }
  | { page: 'subject'; classId: ClassLevel; subjectId: SubjectKey }
  | { page: 'chapter'; classId: ClassLevel; subjectId: SubjectKey; chapterId: string }
  | {
      page: 'module';
      classId: ClassLevel;
      subjectId: SubjectKey;
      chapterId: string;
      module: ChapterModule;
    };

export type PYQMarkFilter =
  | 'All'
  | '1-Mark MCQ'
  | '2-Mark'
  | '3-Mark'
  | '5-Mark'
  | 'Case-Study Based';

export interface NcertSolution {
  id: string;
  exercise: string;
  questionNumber: string;
  question: string;
  difficulty: 'Easy' | 'Medium' | 'Board Favorite';
  steps: string[];
  finalAnswer: string;
}

export interface VideoSolution {
  id: string;
  title: string;
  educator: string;
  duration: string;
  category: 'Concept Lecture' | 'Exercise Walkthrough' | 'One-Shot Revision' | 'PYQ Breakdown';
  keyTimestamps: Array<{ time: string; label: string }>;
  summary: string;
  searchQuery: string;
}

export interface FormulaItem {
  label: string;
  expression: string;
  note: string;
}

export interface LongSection {
  heading: string;
  explanation: string;
  keyPoints: string[];
  workedExample?: {
    problem: string;
    solution: string;
  };
}

export interface PYQItem {
  id: string;
  year: number;
  category: Exclude<PYQMarkFilter, 'All'>;
  marks: number;
  setLabel: string;
  question: string;
  options?: string[];
  markingScheme: string[];
  boardAnswer: string;
  videoQuery: string;
}

export interface SamplePaper {
  id: string;
  title: string;
  year: string;
  type: 'Official CBSE SQP' | 'Marking Scheme' | 'Model Test Paper';
  duration: string;
  maxMarks: number;
  url: string;
}

export interface MockQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  marks: number;
  questionType: string;
  topic: string;
  difficulty: string;
}

export interface VivaQuestion {
  question: string;
  spokenPrompt: string;
  topic: string;
  marks: number;
  expectedKeywords: string[];
  hint: string;
}

export interface VivaEvaluation {
  score: number;
  maxMarks: number;
  verdict: string;
  feedback: string;
  spokenFeedback: string;
  strengths: string[];
  missingKeywords: string[];
  mistakes: string[];
  idealAnswer: string;
}

export interface StudentProfile {
  name: string;
  age: number;
  classLevel: ClassLevel;
  createdAt: string;
}

export interface StudyStreak {
  count: number;
  lastActiveDate: string; // YYYY-MM-DD local date
}

export interface GamificationState {
  xp: number;
  awardedChapterMaster: string[];
  awardedNoteSaves: string[];
  lastWarmupDate: string; // YYYY-MM-DD local date
  warmupCompletedScore?: number;
}

export interface RealLifeExample {
  concept: string;
  indianExample: string;
  whyItWorks: string;
}

export interface TopperNotesData {
  lineByLineHighlights: Array<{ topic: string; highlight: string; ncertRef: string }>;
  realLifeExamples?: RealLifeExample[];
  mnemonics: Array<{ title: string; trick: string; remembers: string }>;
  diagramsAndFormulas: Array<{ label: string; detail: string; boardNote: string }>;
  examTrapAlerts: Array<{ trap: string; fix: string }>;
  quickRecallChecklist: string[];
  generatedAt: string;
}

export interface ChapterData {
  id: string;
  classLevel: ClassLevel;
  subjectKey: SubjectKey;
  subjectName: string;
  chapterNumber: number;
  title: string;
  bookName: string;
  estimatedWeightage: string;
  estimatedReadTime: string;
  ncertPdfUrl: string;
  ncertBookCode: string;
  videoUrl?: string;
  customNotesPdfUrl?: string;
  customVideoUrl?: string;
  topics: string[];
  overview: string;
  solutions: NcertSolution[];
  videos: VideoSolution[];
  briefSummary: {
    bullets: string[];
    formulasOrDates: FormulaItem[];
    examTips: string[];
  };
  longSummary: LongSection[];
  pyqs: PYQItem[];
  samplePapers: SamplePaper[];
  mockQuestions: MockQuestion[];
  vivaStarter: VivaQuestion;
}

export interface SubjectMeta {
  key: SubjectKey;
  name: string;
  shortName: string;
  bookTitle: string;
  description: string;
  accentClass: string;
  surfaceTintClass: string;
  imageUrl?: string;
}

export interface ClassCurriculum {
  level: ClassLevel;
  label: string;
  subtitle: string;
  boardBadge: string;
  subjects: Array<{
    meta: SubjectMeta;
    chapters: ChapterData[];
  }>;
}

export interface StudentNoteRecord {
  content: string;
  updatedAt: string;
}

export interface MockResultRecord {
  chapterId: string;
  score: number;
  totalMarks: number;
  accuracy: number;
  completedAt: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}
