// Quiz-Datenmodell: so liegt ein Quiz nach dem Import in der Datenbank und im Spiel vor.
// Das Upload-Format (quiz.json) ist in /schema/quiz.schema.json beschrieben; der Import
// ergänzt Standardwerte und ersetzt Bildpfade durch verarbeitete Bilder (ImageRef).

export const QUESTION_TYPES = [
  'mcsa',
  'mcma',
  'order',
  'match',
  'estimate',
  'interval',
  'pin',
  'circle',
  'poll',
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

/** Verarbeitetes Bild: Pfad unter /img, Maße in Pixeln. */
export interface ImageRef {
  src: string;
  w: number;
  h: number;
}

/** Kriterien für Gleichstand, in dieser Reihenfolge angewendet. */
export const TIEBREAKS = ['correct', 'time', 'streak', 'name'] as const;
export type Tiebreak = (typeof TIEBREAKS)[number];

/** Lesezeit vor der Antwortzeit: 'auto' = nach Textlänge, sonst feste Sekunden (0 = keine). */
export type ReadTime = 'auto' | number;
/** Obergrenze für eine fest eingestellte Lesezeit in Sekunden. */
export const READ_MAX = 30;

export interface QuizSettings {
  timing: {
    /** Lesezeit für alle Fragen; eine Frage kann sie mit ihrem eigenen readTime übersteuern. */
    readTime: ReadTime;
  };
  phone: {
    /** Fragetext (und Fragebild) auch auf dem Handy zeigen. */
    showQuestion: boolean;
    /** Antworttexte auf dem Handy zeigen; sonst nur Farbe + Symbol. */
    showAnswerText: boolean;
  };
  streak: {
    /** Bonuspunkte je Serien-Stufe ab der zweiten richtigen Antwort in Folge (0 = aus). */
    bonus: number;
    /** Obergrenze des Bonus pro Frage. */
    max: number;
  };
  ranking: {
    /** Gleichstand auflösen: Reihenfolge der Kriterien. */
    tiebreak: Tiebreak[];
    /** Siegerreihenfolge: Plätze in der Reihenfolge, in der sie am Ende enthüllt werden. */
    reveal: number[];
    /** Anzahl der Zeilen in der Zwischen-Rangliste. */
    top: number;
  };
}

export const DEFAULT_SETTINGS: QuizSettings = {
  timing: { readTime: 'auto' },
  phone: { showQuestion: true, showAnswerText: true },
  streak: { bonus: 0, max: 500 },
  ranking: { tiebreak: ['correct', 'time', 'streak'], reveal: [3, 2, 1], top: 5 },
};

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  image?: ImageRef;
  /** Antwortzeit in Sekunden. */
  time: number;
  /** Eigene Lesezeit dieser Frage in Sekunden (0 = keine); ohne Angabe gilt die Einstellung des Quiz. */
  readTime?: number;
  /** Maximalpunkte dieser Frage (Standard 1000). */
  points: number;
  /** Optionaler Satz, der bei der Auflösung erscheint. */
  explanation?: string;
  /** Typspezifisches Antwort-Objekt, siehe src/types/<typ>/logic.ts. */
  answer: any;
}

export interface Quiz {
  title: string;
  description: string;
  settings: QuizSettings;
  questions: Question[];
}

/**
 * Automatische Lesezeit in ms: eine Grundzeit plus ein Zuschlag je Zeichen, mit Bild etwas mehr.
 * Bemessen für eine Runde, die gemeinsam vom großen Bildschirm liest: 60 Zeichen ≈ 5 s,
 * 120 Zeichen ≈ 8 s, nie unter 3 s und nie über 12 s.
 */
export function autoReadMs(text: string, hasImage: boolean): number {
  const ms = 1500 + 55 * text.length + (hasImage ? 1500 : 0);
  return Math.round(Math.min(12_000, Math.max(3000, ms)) / 500) * 500;
}

/** Lesezeit einer Frage in ms: eigene Angabe der Frage vor der Einstellung des Quiz bzw. des Hosts. */
export function readMsFor(q: Pick<Question, 'text' | 'image' | 'readTime'>, setting: ReadTime): number {
  const value = q.readTime ?? setting;
  if (value === 'auto') return autoReadMs(q.text, !!q.image);
  return Math.min(READ_MAX, Math.max(0, value)) * 1000;
}

/** Ergänzt fehlende Einstellungen um die Standardwerte. */
export function mergeSettings(raw: any): QuizSettings {
  const d = DEFAULT_SETTINGS;
  const r = raw ?? {};
  return {
    timing: { readTime: r.timing?.readTime ?? d.timing.readTime },
    phone: {
      showQuestion: r.phone?.showQuestion ?? d.phone.showQuestion,
      showAnswerText: r.phone?.showAnswerText ?? d.phone.showAnswerText,
    },
    streak: {
      bonus: r.streak?.bonus ?? d.streak.bonus,
      max: r.streak?.max ?? d.streak.max,
    },
    ranking: {
      tiebreak: r.ranking?.tiebreak ?? [...d.ranking.tiebreak],
      reveal: r.ranking?.reveal ?? [...d.ranking.reveal],
      top: r.ranking?.top ?? d.ranking.top,
    },
  };
}
