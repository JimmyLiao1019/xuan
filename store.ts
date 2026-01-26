import { db } from './firebase';
import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  orderBy,
  limit,
  setDoc,
  QuerySnapshot,
  DocumentData,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import type { Scorer, Subject, Criterion, Score, ScoreHistory, Remark } from './types';

export const criterionCategories: Record<string, { weight?: number; groups?: string[] }> = {
  '主要評分項目': {},
  '加分項目': {},
};

// Helper to extract data from snapshot
const extractData = <T>(snapshot: QuerySnapshot<DocumentData, DocumentData>): T[] => {
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
};

// --- Scorers ---
export const getScorers = async (): Promise<Scorer[]> => {
    const q = query(collection(db, 'scorers'), orderBy('order'));
    const allScorers = extractData<Scorer>(await getDocs(q));
    return allScorers.filter(s => s.isActive);
};

export const getAllScorers = async (): Promise<Scorer[]> => {
    const q = query(collection(db, 'scorers'), orderBy('order'));
    return extractData<Scorer>(await getDocs(q));
};

export const getScorerById = async (id: string): Promise<Scorer | undefined> => {
    const docRef = doc(db, 'scorers', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Scorer : undefined;
};

export const addScorer = async (name: string): Promise<void> => {
    const scorersRef = collection(db, 'scorers');
    const q = query(scorersRef, orderBy('order', 'desc'), limit(1));
    const lastScorerSnap = await getDocs(q);
    const maxOrder = lastScorerSnap.empty ? 0 : lastScorerSnap.docs[0].data().order;
    await addDoc(collection(db, 'scorers'), { name, password: 'tfrye2026', isActive: true, order: maxOrder + 1 });
};

export const updateScorer = async (id: string, name: string): Promise<void> => {
    await updateDoc(doc(db, 'scorers', id), { name });
};

export const updateScorerPassword = async (scorerId: string, newPassword: string): Promise<void> => {
    await updateDoc(doc(db, 'scorers', scorerId), { password: newPassword });
};

export const setScorerStatus = async (id: string, isActive: boolean): Promise<void> => {
    await updateDoc(doc(db, 'scorers', id), { isActive });
};

export const updateScorersOrder = async (orderedScorers: Scorer[]): Promise<void> => {
    const batch = writeBatch(db);
    orderedScorers.forEach((scorer, index) => {
        batch.update(doc(db, 'scorers', scorer.id), { order: index });
    });
    await batch.commit();
};

export const deleteScorer = async (id: string): Promise<void> => {
    const batch = writeBatch(db);
    // Delete scorer doc
    batch.delete(doc(db, 'scorers', id));
    
    // Find and delete related data
    const collectionsToDelete = ['scores', 'remarks', 'scoreHistory', 'submitted'];
    for (const coll of collectionsToDelete) {
        const q = query(collection(db, coll), where('scorerId', '==', id));
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
    }
    await batch.commit();
};

// --- Subjects ---
export const getSubjects = async (): Promise<Subject[]> => {
    const q = query(collection(db, 'subjects'), orderBy('order'));
    const allSubjects = extractData<Subject>(await getDocs(q));
    return allSubjects.filter(s => s.isActive);
};

export const getAllSubjects = async (): Promise<Subject[]> => {
    const q = query(collection(db, 'subjects'), orderBy('order'));
    return extractData<Subject>(await getDocs(q));
};

export const addSubject = async (name: string): Promise<void> => {
    const subjectsRef = collection(db, 'subjects');
    const q = query(subjectsRef, orderBy('order', 'desc'), limit(1));
    const lastSubjectSnap = await getDocs(q);
    const maxOrder = lastSubjectSnap.empty ? 0 : lastSubjectSnap.docs[0].data().order;
    await addDoc(subjectsRef, { name, isActive: true, order: maxOrder + 1 });
};

export const updateSubject = async (id: string, name: string): Promise<void> => {
    await updateDoc(doc(db, 'subjects', id), { name });
};

export const setSubjectStatus = async (id:string, isActive: boolean): Promise<void> => {
    await updateDoc(doc(db, 'subjects', id), { isActive });
};

export const updateSubjectsOrder = async (orderedSubjects: Subject[]): Promise<void> => {
    const batch = writeBatch(db);
    orderedSubjects.forEach((subject, index) => {
        batch.update(doc(db, 'subjects', subject.id), { order: index });
    });
    await batch.commit();
};

export const deleteSubject = async (id: string): Promise<void> => {
    const batch = writeBatch(db);
    // Delete subject doc
    batch.delete(doc(db, 'subjects', id));

    // Find and delete related data
    const collectionsToDelete = ['scores', 'remarks', 'submitted'];
     for (const coll of collectionsToDelete) {
        const q = query(collection(db, coll), where('subjectId', '==', id));
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
    }
    // Note: scoreHistory is kept as it's based on name, not ID.
    await batch.commit();
};

// --- Criteria ---
export const getCriteria = async (): Promise<Criterion[]> => {
    const q = query(collection(db, 'criteria'), where('isActive', '==', true));
    return extractData<Criterion>(await getDocs(q));
};

export const getAllCriteria = async (): Promise<Criterion[]> => {
    const q = query(collection(db, 'criteria'));
    return extractData<Criterion>(await getDocs(q));
};

export const addCriterion = async (name: string, maxScore: number, category: string, group?: string): Promise<void> => {
    const newCriterion: Omit<Criterion, 'id'> = {
        name, maxScore, isActive: true, category,
        ...(group && { group })
    };
    await addDoc(collection(db, 'criteria'), newCriterion);
};

export const updateCriterion = async (id: string, name: string, maxScore: number): Promise<void> => {
    await updateDoc(doc(db, 'criteria', id), { name, maxScore });
};

export const setCriterionStatus = async (id: string, isActive: boolean): Promise<void> => {
    await updateDoc(doc(db, 'criteria', id), { isActive });
};

// --- Scores ---
const getScoreDocRef = async (scorerId: string, subjectId: string, criterionId: string) => {
    const q = query(collection(db, 'scores'), 
        where('scorerId', '==', scorerId),
        where('subjectId', '==', subjectId),
        where('criterionId', '==', criterionId),
        limit(1));
    const snapshot = await getDocs(q);
    return snapshot.empty ? null : snapshot.docs[0];
};

export const getScoresByScorer = async (scorerId: string): Promise<Score[]> => {
    const q = query(collection(db, 'scores'), where('scorerId', '==', scorerId));
    return extractData<Score>(await getDocs(q));
};

export const getAllScores = async (): Promise<Score[]> => {
    return extractData<Score>(await getDocs(collection(db, 'scores')));
}

export const updateScore = async (scorerId: string, subjectId: string, criterionId: string, score: number): Promise<void> => {
    const scoreDoc = await getScoreDocRef(scorerId, subjectId, criterionId);
    
    let oldScore: number | null = null;

    if (scoreDoc) {
        oldScore = scoreDoc.data().score;
        if (oldScore === score) return;
        await updateDoc(scoreDoc.ref, { score });
    } else {
        await addDoc(collection(db, 'scores'), { scorerId, subjectId, criterionId, score });
    }

    // Add to history
    const subject = await getDoc(doc(db, 'subjects', subjectId)).then(d => d.data());
    const criterion = await getDoc(doc(db, 'criteria', criterionId)).then(d => d.data());

    const historyEntry: Omit<ScoreHistory, 'id'> = {
        scorerId,
        subjectName: subject?.name || 'N/A',
        criterionName: criterion?.name || 'N/A',
        oldScore,
        newScore: score,
        timestamp: Date.now()
    };
    await addDoc(collection(db, 'scoreHistory'), historyEntry);
};

// --- Remarks ---
const getRemarkDocRef = async (scorerId: string, subjectId: string) => {
     const q = query(collection(db, 'remarks'), 
        where('scorerId', '==', scorerId),
        where('subjectId', '==', subjectId),
        limit(1));
    const snapshot = await getDocs(q);
    return snapshot.empty ? null : snapshot.docs[0];
};

export const getRemarksByScorer = async (scorerId: string): Promise<Remark[]> => {
    const q = query(collection(db, 'remarks'), where('scorerId', '==', scorerId));
    return extractData<Remark>(await getDocs(q));
};

export const getAllRemarks = async (): Promise<Remark[]> => {
    return extractData<Remark>(await getDocs(collection(db, 'remarks')));
};

export const updateRemark = async (scorerId: string, subjectId: string, text: string): Promise<void> => {
    const remarkDoc = await getRemarkDocRef(scorerId, subjectId);
    if (text.trim() === '') {
        if (remarkDoc) await deleteDoc(remarkDoc.ref);
    } else {
        if (remarkDoc) {
            await updateDoc(remarkDoc.ref, { text });
        } else {
            await addDoc(collection(db, 'remarks'), { scorerId, subjectId, text });
        }
    }
};

// --- Submitted Status ---
export const getSubmittedStatusByScorer = async (scorerId: string): Promise<Record<string, boolean>> => {
    const status: Record<string, boolean> = {};
    const q = query(collection(db, 'submitted'), where('scorerId', '==', scorerId));
    const snapshot = await getDocs(q);
    snapshot.forEach(doc => {
        const data = doc.data();
        status[data.subjectId] = data.status;
    });
    return status;
};

export const setSubmittedStatus = async (scorerId: string, subjectId: string, status: boolean): Promise<void> => {
    // Use a composite key for the document ID to ensure uniqueness and easy lookups
    const docId = `${scorerId}_${subjectId}`;
    await setDoc(doc(db, 'submitted', docId), { scorerId, subjectId, status });
};

// --- History ---
export const getScoreHistoryByScorer = async (scorerId: string): Promise<ScoreHistory[]> => {
    const q = query(collection(db, 'scoreHistory'), where('scorerId', '==', scorerId));
    const history = extractData<ScoreHistory>(await getDocs(q));
    history.sort((a, b) => b.timestamp - a.timestamp);
    return history;
};

// --- System ---
export const resetAllScores = async (): Promise<void> => {
    // WARNING: Deleting entire collections from the client is not recommended for large datasets.
    // A Cloud Function is the preferred way. This is a client-side implementation for this app's scale.
    const batch = writeBatch(db);

    // 1. Update all existing scores to 0 instead of deleting them.
    const scoresSnapshot = await getDocs(collection(db, 'scores'));
    scoresSnapshot.docs.forEach(doc => {
        batch.update(doc.ref, { score: 0 });
    });

    // 2. Delete related data for a clean reset.
    const collectionsToWipe = ['remarks', 'scoreHistory', 'submitted'];
    for (const coll of collectionsToWipe) {
        const snapshot = await getDocs(collection(db, coll));
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
    }
    
    await batch.commit();
};


// --- Real-time Listeners ---

export const onSubjectsChange = (callback: (subjects: Subject[]) => void): Unsubscribe => {
    const q = query(collection(db, 'subjects'), orderBy('order'));
    return onSnapshot(q, (snapshot) => {
        const allSubjects = extractData<Subject>(snapshot);
        callback(allSubjects.filter(s => s.isActive));
    });
};

export const onAllSubjectsChange = (callback: (subjects: Subject[]) => void): Unsubscribe => {
    const q = query(collection(db, 'subjects'), orderBy('order'));
    return onSnapshot(q, (snapshot) => callback(extractData<Subject>(snapshot)));
};

export const onScorersChange = (callback: (scorers: Scorer[]) => void): Unsubscribe => {
    const q = query(collection(db, 'scorers'), orderBy('order'));
    return onSnapshot(q, (snapshot) => {
        const allScorers = extractData<Scorer>(snapshot);
        callback(allScorers.filter(s => s.isActive));
    });
};

export const onAllScorersChange = (callback: (scorers: Scorer[]) => void): Unsubscribe => {
    const q = query(collection(db, 'scorers'), orderBy('order'));
    return onSnapshot(q, (snapshot) => callback(extractData<Scorer>(snapshot)));
};

export const onCriteriaChange = (callback: (criteria: Criterion[]) => void): Unsubscribe => {
    const q = query(collection(db, 'criteria'), where('isActive', '==', true));
    return onSnapshot(q, (snapshot) => callback(extractData<Criterion>(snapshot)));
};

export const onAllCriteriaChange = (callback: (criteria: Criterion[]) => void): Unsubscribe => {
    const q = query(collection(db, 'criteria'));
    return onSnapshot(q, (snapshot) => callback(extractData<Criterion>(snapshot)));
};

export const onAllScoresChange = (callback: (scores: Score[]) => void): Unsubscribe => {
    const q = query(collection(db, 'scores'));
    return onSnapshot(q, (snapshot) => callback(extractData<Score>(snapshot)));
};

export const onScoresByScorerChange = (scorerId: string, callback: (scores: Score[]) => void): Unsubscribe => {
    const q = query(collection(db, 'scores'), where('scorerId', '==', scorerId));
    return onSnapshot(q, (snapshot) => callback(extractData<Score>(snapshot)));
};

export const onRemarksByScorerChange = (scorerId: string, callback: (remarks: Remark[]) => void): Unsubscribe => {
    const q = query(collection(db, 'remarks'), where('scorerId', '==', scorerId));
    return onSnapshot(q, (snapshot) => callback(extractData<Remark>(snapshot)));
};

export const onSubmittedStatusByScorerChange = (scorerId: string, callback: (status: Record<string, boolean>) => void): Unsubscribe => {
    const q = query(collection(db, 'submitted'), where('scorerId', '==', scorerId));
    return onSnapshot(q, (snapshot) => {
        const status: Record<string, boolean> = {};
        snapshot.forEach(doc => {
            const data = doc.data();
            status[data.subjectId] = data.status;
        });
        callback(status);
    });
};

export const onScoreHistoryByScorerChange = (scorerId: string, callback: (history: ScoreHistory[]) => void): Unsubscribe => {
    const q = query(collection(db, 'scoreHistory'), where('scorerId', '==', scorerId));
    return onSnapshot(q, (snapshot) => {
        const history = extractData<ScoreHistory>(snapshot);
        history.sort((a, b) => b.timestamp - a.timestamp);
        callback(history);
    });
};