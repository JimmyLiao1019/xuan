
export interface Scorer {
  id: string;
  name: string;
  password?: string; // Password is now optional for backward compatibility, but new scorers should have it.
  isActive: boolean;
  order: number;
}

export interface Subject {
  id: string;
  name: string;
  isActive: boolean;
  order: number;
}

export interface Criterion {
  id: string;
  name: string;
  maxScore: number;
  isActive: boolean;
  category: string;
  group?: string;
}

export interface Score {
  id?: string; // Firestore document ID
  scorerId: string;
  subjectId: string;
  criterionId: string;
  score: number;
}

export interface ScoreHistory {
    id:string;
    scorerId: string;
    subjectName: string;
    criterionName: string;
    oldScore: number | null;
    newScore: number;
    timestamp: number;
}

export interface Remark {
  id?: string; // Firestore document ID
  scorerId: string;
  subjectId: string;
  text: string;
}