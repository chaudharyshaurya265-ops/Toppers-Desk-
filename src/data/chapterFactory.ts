import type {
  ChapterData,
  ClassLevel,
  SubjectKey,
  SubjectMeta,
} from '../types/study';
import {
  CBSE_SQP_URL,
  CBSE_SQP_XII_URL,
  getYoutubeSearchUrl,
  NCERT_PORTAL_URL,
  STUDY_IMAGES,
} from '../lib/constants';
import { CORE_CHAPTERS } from './chaptersCore';

export interface ChapterSeed {
  id: string;
  chapterNumber: number;
  title: string;
  bookName: string;
  ncertCode: string;
  weightage: string;
  readTime: string;
  topics: string[];
  overview: string;
  formulasOrDates: Array<{ label: string; expression: string; note: string }>;
  coreBullet?: string;
}

export function buildChapterFromSeed(
  classLevel: ClassLevel,
  subjectKey: SubjectKey,
  subjectName: string,
  seed: ChapterSeed,
): ChapterData {
  const core = CORE_CHAPTERS[seed.id];
  if (core) return core;

  const sqpUrl = classLevel === '12' ? CBSE_SQP_XII_URL : CBSE_SQP_URL;
  const maxMarks = ['physics', 'chemistry', 'biology'].includes(subjectKey) ? 70 : 80;
  const [t1, t2, t3, t4] = [
    seed.topics[0] || seed.title,
    seed.topics[1] || 'Key Concepts & Definitions',
    seed.topics[2] || 'Applications & Examples',
    seed.topics[3] || 'Board Exam Synthesis',
  ];

  return {
    id: seed.id,
    classLevel,
    subjectKey,
    subjectName,
    chapterNumber: seed.chapterNumber,
    title: seed.title,
    bookName: seed.bookName,
    estimatedWeightage: seed.weightage,
    estimatedReadTime: seed.readTime,
    ncertPdfUrl: `${NCERT_PORTAL_URL}?${seed.ncertCode}`,
    ncertBookCode: seed.ncertCode,
    videoUrl: getYoutubeSearchUrl(
      `CBSE Class ${classLevel} ${subjectName} ${seed.title} One Shot Revision`,
    ),
    topics: seed.topics,
    overview: seed.overview,
    solutions: [
      {
        id: `${seed.id}-sol-1`,
        exercise: `Exercise ${seed.chapterNumber}.1`,
        questionNumber: 'Q1',
        question: `Define ${t1} in the context of "${seed.title}" and state its main NCERT textbook significance.`,
        difficulty: 'Easy',
        steps: [
          `Identify the exact NCERT definition of ${t1} from Chapter ${seed.chapterNumber} (${seed.bookName}).`,
          `Link ${t1} clearly to ${t2}, explaining how they interact in standard textbook examples.`,
          'Conclude with a crisp one-line example or SI unit / date / literary quote as required by the subject.',
        ],
        finalAnswer: `${t1} forms the foundational principle of ${seed.title}, enabling clear explanation of ${t2}.`,
      },
      {
        id: `${seed.id}-sol-2`,
        exercise: `Exercise ${seed.chapterNumber}.2`,
        questionNumber: 'Q3',
        question: `Explain the relationship between ${t2} and ${t3} with a structured textbook example.`,
        difficulty: 'Board Favorite',
        steps: [
          `State the governing rule, law, or central theme behind ${t2}.`,
          `Show step-by-step how applying this concept produces the outcome seen in ${t3}.`,
          'Highlight the common exam pitfall students miss when writing this 3-mark answer.',
        ],
        finalAnswer: `Applying ${t2} directly accounts for ${t3}; include the key formula/reference for full board marks.`,
      },
      {
        id: `${seed.id}-sol-3`,
        exercise: `Exercise ${seed.chapterNumber}.3`,
        questionNumber: 'Q5',
        question: `Analyze an application or competency question combining ${t1} and ${t4}.`,
        difficulty: 'Medium',
        steps: [
          `List the given parameters, textual clues, or historical/scientific conditions.`,
          `Select the appropriate concept from ${t4} and substitute systematically.`,
          'Verify units, signs, logical consistency, or textual justification in the final statement.',
        ],
        finalAnswer: `Use the core framework of ${t4} alongside ${t1} to present a structured, marking-scheme-ready answer.`,
      },
    ],
    videos: [
      {
        id: `${seed.id}-vid-1`,
        title: `${seed.title} — Complete Concept Lecture`,
        educator: 'NCERT Concept Studio',
        duration: '28:15',
        category: 'Concept Lecture',
        keyTimestamps: [
          { time: '00:00', label: `Introduction & ${t1}` },
          { time: '11:20', label: `Deep dive into ${t2}` },
          { time: '21:05', label: `${t3} examples` },
        ],
        summary: `Clear board-exam oriented lecture covering every NCERT section of ${seed.title} with visual aids.`,
        searchQuery: `CBSE Class ${classLevel} ${subjectName} ${seed.title} NCERT concept lecture`,
      },
      {
        id: `${seed.id}-vid-2`,
        title: `${seed.title} — Back-Exercise & PYQ Walkthrough`,
        educator: 'BoardPrep Revision Desk',
        duration: '22:40',
        category: 'Exercise Walkthrough',
        keyTimestamps: [
          { time: '00:00', label: 'Important NCERT exercise questions' },
          { time: '12:30', label: 'Most repeated 3-mark & 5-mark PYQs' },
        ],
        summary: `Solves high-weightage exercise questions and points out CBSE marking-scheme keywords for ${seed.title}.`,
        searchQuery: `CBSE Class ${classLevel} ${subjectName} ${seed.title} NCERT solutions PYQ`,
      },
      {
        id: `${seed.id}-vid-3`,
        title: `${seed.title} — Complete One-Shot Revision`,
        educator: 'One-Shot Board Marathon',
        duration: '45:00',
        category: 'One-Shot Revision',
        keyTimestamps: [
          { time: '00:00', label: `Fast-track overview of ${t1}` },
          { time: '18:00', label: `High-yield ${t2} & ${t3}` },
          { time: '34:00', label: `Exam traps & ${t4}` },
        ],
        summary: `Rapid full-chapter revision covering formulas, key NCERT lines, and likely exam questions for ${seed.title}.`,
        searchQuery: `CBSE Class ${classLevel} ${subjectName} ${seed.title} One Shot Revision`,
      },
    ],
    briefSummary: {
      bullets: [
        seed.coreBullet || seed.overview,
        `Core anchor 1 — ${t1}: master the exact NCERT definition and diagram/key terms.`,
        `Core anchor 2 — ${t2}: focus on how changes or causes affect outcomes step-by-step.`,
        `Core anchor 3 — ${t3}: practice at least 3 worked examples or textual extracts before exams.`,
        `High-yield scoring focus: ${t4} appears frequently in Case-Study and 3-Mark sections.`,
      ],
      formulasOrDates: seed.formulasOrDates,
      examTips: [
        `Underline key NCERT keywords related to ${t1} and ${t2} in your answer sheet.`,
        `Check CBSE previous year trends: ${seed.title} typically carries ${seed.weightage}.`,
      ],
    },
    longSummary: [
      {
        heading: `1. Foundation: ${t1}`,
        explanation: `${seed.overview} Starting with ${t1}, build a clean mental map of terminology, assumptions, and how NCERT sequences the chapter.`,
        keyPoints: [
          `Be able to define ${t1} in 2 concise, textbook-accurate sentences.`,
          `Connect it immediately to one real-world, experimental, or textual illustration.`,
        ],
      },
      {
        heading: `2. Core Mechanism: ${t2} & ${t3}`,
        explanation: `Most board questions assess whether you can bridge ${t2} with ${t3} instead of simply reciting definitions. Write answers in numbered points and include labelled diagrams, timelines, or equations wherever relevant.`,
        keyPoints: [
          `Compare similarities and differences between closely related ideas in ${t2}.`,
          `Practice explaining ${t3} under unfamiliar competency-based contexts.`,
        ],
      },
      {
        heading: `3. Exam Mastery: ${t4}`,
        explanation: `For 5-mark long answers and case-study questions, examiners award separate marks for stating the principle, logical steps, and final justified conclusion tied to ${t4}.`,
        keyPoints: [
          'Revise the formula/date sheet at least twice in the final week before boards.',
          'Use the Live Mock Test and AI Oral Viva modules to check active recall.',
        ],
      },
    ],
    pyqs: [
      {
        id: `${seed.id}-pyq-1`,
        year: 2025,
        category: '1-Mark MCQ',
        marks: 1,
        setLabel: 'Set 1 · Board',
        question: `Which of the following statements best describes the core idea of ${t1} in "${seed.title}"?`,
        options: [
          `It directly establishes the basis of ${t2}`,
          'It contradicts the standard NCERT definition completely',
          'It applies only outside the prescribed syllabus',
          'It ignores the evidence presented in the chapter',
        ],
        markingScheme: [`1M: Correctly recognizing the link between ${t1} and ${t2}.`],
        boardAnswer: `Correct Option: (A). In "${seed.title}", ${t1} directly underpins ${t2} and subsequent applications covered in NCERT.`,
        videoQuery: `Class ${classLevel} ${subjectName} ${seed.title} MCQ 2025`,
      },
      {
        id: `${seed.id}-pyq-2`,
        year: 2024,
        category: '2-Mark',
        marks: 2,
        setLabel: 'Set 2 · All India',
        question: `Briefly explain two essential features of ${t1} from the chapter "${seed.title}".`,
        markingScheme: ['1M: First accurate NCERT point.', '1M: Second distinct point with example/term.'],
        boardAnswer: `Two key features of ${t1} are: (1) its foundational role defining the chapter framework in ${seed.bookName}, and (2) its direct connection to ${t2} observed in standard board questions.`,
        videoQuery: `Class ${classLevel} ${subjectName} ${seed.title} important 2 mark questions`,
      },
      {
        id: `${seed.id}-pyq-3`,
        year: 2023,
        category: '3-Mark',
        marks: 3,
        setLabel: 'Set 1 · Delhi',
        question: `Explain ${t2} and illustrate how it influences ${t3}. Support your answer with a clear example.`,
        markingScheme: [`1M: Definition of ${t2}.`, `1M: Link to ${t3}.`, '1M: Concrete NCERT example.'],
        boardAnswer: `State the principle of ${t2}, trace the mechanism leading to ${t3}, and cite one exact example from Chapter ${seed.chapterNumber} of ${seed.bookName}.`,
        videoQuery: `Class ${classLevel} ${subjectName} ${seed.title} 3 mark PYQ`,
      },
      {
        id: `${seed.id}-pyq-4`,
        year: 2021,
        category: '5-Mark',
        marks: 5,
        setLabel: 'Annual Set · 1',
        question: `Give a comprehensive explanation of "${seed.title}" covering ${t1}, ${t2}, and ${t4}.`,
        markingScheme: [
          `1.5M: Structured overview of ${t1}.`,
          `2M: Detailed explanation of ${t2} with example/diagram.`,
          `1.5M: Critical takeaway or application under ${t4}.`,
        ],
        boardAnswer: `Organize your 5-mark response under three clean subheadings: (1) ${t1} — definition & context; (2) ${t2} — mechanism/key points/derivation; (3) ${t4} — concluding significance and exam application.`,
        videoQuery: `Class ${classLevel} ${subjectName} ${seed.title} 5 mark long answer`,
      },
      {
        id: `${seed.id}-pyq-5`,
        year: 2026,
        category: 'Case-Study Based',
        marks: 4,
        setLabel: 'Sample Pattern · 2026',
        question: `Read a competency scenario based on ${t3}. (i) Identify the underlying concept from "${seed.title}". (ii) State one key principle/formula applicable. (iii) Justify the outcome using ${t4}.`,
        markingScheme: ['1M: Concept identification.', '1M: Correct principle/formula.', '2M: Justified reasoning.'],
        boardAnswer: `(i) The scenario illustrates ${t3}. (ii) Apply the core rule from ${seed.formulasOrDates?.[0]?.label ?? t1}. (iii) Explain how the evidence aligns with ${t4}.`,
        videoQuery: `Class ${classLevel} ${subjectName} ${seed.title} case study questions 2026`,
      },
    ],
    samplePapers: [
      {
        id: `${seed.id}-sp-1`,
        title: `CBSE Class ${classLevel} ${subjectName} Official SQP`,
        year: '2026–27',
        type: 'Official CBSE SQP',
        duration: '3 Hours',
        maxMarks,
        url: sqpUrl,
      },
      {
        id: `${seed.id}-sp-2`,
        title: `CBSE Class ${classLevel} ${subjectName} Marking Scheme`,
        year: '2026–27',
        type: 'Marking Scheme',
        duration: 'Step-wise',
        maxMarks,
        url: sqpUrl,
      },
    ],
    mockQuestions: [
      {
        id: `${seed.id}-mq-1`,
        question: `Which concept in "${seed.title}" serves as the starting foundation for analyzing ${t2}?`,
        options: [t1, 'Unrelated appendix note', 'Historical footnote only', 'None of the chapter topics'],
        correctIndex: 0,
        explanation: `${t1} is the core foundation introduced first in NCERT Chapter ${seed.chapterNumber} to build up to ${t2}.`,
        marks: 1,
        questionType: 'MCQ',
        topic: t1,
        difficulty: 'Easy',
      },
      {
        id: `${seed.id}-mq-2`,
        question: `When answering a 3-mark CBSE board question on ${t3}, which approach earns maximum credit?`,
        options: [
          'Writing one vague sentence without terms',
          'Linking key NCERT terms with a structured example or formula',
          'Listing unrelated definitions from another subject',
          'Skipping justification and diagrams entirely',
        ],
        correctIndex: 1,
        explanation: 'CBSE marking schemes reward precise NCERT keywords, clear logical steps, and relevant examples/diagrams.',
        marks: 1,
        questionType: 'Competency MCQ',
        topic: t3,
        difficulty: 'Board Level',
      },
      {
        id: `${seed.id}-mq-3`,
        question: `Which topic pair is most frequently combined in Case-Study questions from "${seed.title}"?`,
        options: [`${t2} and ${t3}`, 'Random dates with no context', 'Only chapter title', 'Bibliography notes'],
        correctIndex: 0,
        explanation: `Examiners regularly test application by connecting ${t2} directly with ${t3}.`,
        marks: 1,
        questionType: 'MCQ',
        topic: t4,
        difficulty: 'Medium',
      },
    ],
    vivaStarter: {
      question: `In your own words, explain the core idea of ${t1} from "${seed.title}" and give one concrete example showing why it matters for ${t3}.`,
      spokenPrompt: `Welcome to your ${seed.title} oral viva! In your own words, explain the core idea of ${t1}, and share one concrete example showing why it matters.`,
      topic: t1,
      marks: 3,
      expectedKeywords: seed.topics.slice(0, 4),
      hint: `Focus on the key definition of ${t1} and connect it briefly to ${t2}.`,
    },
  };
}

export const SUBJECT_META: Record<SubjectKey, SubjectMeta> = {
  mathematics: {
    key: 'mathematics',
    name: 'Mathematics',
    shortName: 'Maths',
    bookTitle: 'NCERT Mathematics',
    description: 'Step-by-step derivations, proofs, identities, and board numericals.',
    accentClass: 'text-blue-700 dark:text-blue-400',
    surfaceTintClass: 'bg-blue-50/70 dark:bg-blue-950/30',
    imageUrl: STUDY_IMAGES.mathematics,
  },
  science: {
    key: 'science',
    name: 'Science',
    shortName: 'Science',
    bookTitle: 'NCERT Science',
    description: 'Physics, Chemistry, and Biology concepts, diagrams, and numericals.',
    accentClass: 'text-sky-700 dark:text-sky-400',
    surfaceTintClass: 'bg-sky-50/70 dark:bg-sky-950/30',
    imageUrl: STUDY_IMAGES.scienceLab,
  },
  physics: {
    key: 'physics',
    name: 'Physics',
    shortName: 'Physics',
    bookTitle: 'NCERT Physics Part I & II',
    description: 'Derivations, ray diagrams, circuit laws, and modern physics.',
    accentClass: 'text-indigo-700 dark:text-indigo-400',
    surfaceTintClass: 'bg-indigo-50/70 dark:bg-indigo-950/30',
    imageUrl: STUDY_IMAGES.scienceLab,
  },
  chemistry: {
    key: 'chemistry',
    name: 'Chemistry',
    shortName: 'Chemistry',
    bookTitle: 'NCERT Chemistry Part I & II',
    description: 'Equations, kinetics, electrochemistry, and coordination theory.',
    accentClass: 'text-emerald-700 dark:text-emerald-400',
    surfaceTintClass: 'bg-emerald-50/70 dark:bg-emerald-950/30',
    imageUrl: STUDY_IMAGES.scienceLab,
  },
  biology: {
    key: 'biology',
    name: 'Biology',
    shortName: 'Biology',
    bookTitle: 'NCERT Biology',
    description: 'Labelled diagrams, genetics, reproduction, and biotechnology.',
    accentClass: 'text-teal-700 dark:text-teal-400',
    surfaceTintClass: 'bg-teal-50/70 dark:bg-teal-950/30',
  },
  'social-science': {
    key: 'social-science',
    name: 'Social Science',
    shortName: 'SST',
    bookTitle: 'History, Civics, Geography & Economics',
    description: 'Timelines, constitutional concepts, map work, and case studies.',
    accentClass: 'text-amber-700 dark:text-amber-400',
    surfaceTintClass: 'bg-amber-50/70 dark:bg-amber-950/30',
    imageUrl: STUDY_IMAGES.humanities,
  },
  english: {
    key: 'english',
    name: 'English',
    shortName: 'English',
    bookTitle: 'Kaveri / First Flight / Flamingo',
    description: 'Prose themes, character sketches, poetic devices, and extract PYQs.',
    accentClass: 'text-slate-700 dark:text-slate-300',
    surfaceTintClass: 'bg-slate-100/80 dark:bg-slate-800/50',
    imageUrl: STUDY_IMAGES.humanities,
  },
  hindi: {
    key: 'hindi',
    name: 'Hindi',
    shortName: 'Hindi',
    bookTitle: 'Ganga / Kshitij / Aroh',
    description: 'Bhavarth, vyakhyas, author perspectives, and board writing skills.',
    accentClass: 'text-rose-700 dark:text-rose-400',
    surfaceTintClass: 'bg-rose-50/70 dark:bg-rose-950/30',
  },
};
