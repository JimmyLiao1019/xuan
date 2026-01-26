
import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Subject, Score, Scorer, Criterion } from '../types';
import { UserIcon } from './icons/UserIcon';
import PieChartModal from './PieChartModal';
import { MicrophoneIcon } from './icons/MicrophoneIcon';

interface RankedSubject extends Subject {
  totalScore: number;
  rank: number;
  scoresByCriterion: Record<string, { score: number; maxScore: number }>;
}

const Overview: React.FC = () => {
  const [rankedSubjects, setRankedSubjects] = useState<RankedSubject[]>([]);
  const [modalSubject, setModalSubject] = useState<RankedSubject | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // This function calculates ranks based on the latest data from state
    const calculateRanks = (subjects: Subject[], criteria: Criterion[], scorers: Scorer[], allScores: Score[]) => {
      if (subjects.length === 0 || criteria.length === 0 || scorers.length === 0) {
        setRankedSubjects([]);
        return;
      }
        
      const subjectsWithDetails = subjects.map(subject => {
        const scoresByCriterion: Record<string, { score: number, maxScore: number }> = {};
        let totalAverageScore = 0;

        criteria.forEach(crit => {
            const scoresForCriterion = scorers.map(scorer => {
                const scoreDoc = allScores.find(s => s.scorerId === scorer.id && s.subjectId === subject.id && s.criterionId === crit.id);
                return scoreDoc?.score;
            }).filter(score => score !== undefined) as number[];
            
            const averageScore = scoresForCriterion.length > 0 
                ? scoresForCriterion.reduce((a, b) => a + b, 0) / scoresForCriterion.length 
                : 0;

            scoresByCriterion[crit.name] = { score: parseFloat(averageScore.toFixed(2)), maxScore: crit.maxScore };
        });

        totalAverageScore = Object.values(scoresByCriterion).reduce((sum, crit) => sum + crit.score, 0);
        
        return {
            ...subject,
            totalScore: parseFloat(totalAverageScore.toFixed(2)),
            scoresByCriterion,
        };
      });

      const sortedSubjects = [...subjectsWithDetails].sort((a, b) => b.totalScore - a.totalScore);
      
      const finalRankedSubjects = sortedSubjects.reduce<RankedSubject[]>((acc, subject, index) => {
        const rank = index > 0 && subject.totalScore === acc[index - 1].totalScore ? acc[index - 1].rank : index + 1;
        acc.push({ ...subject, rank });
        return acc;
      }, []);
      
      setRankedSubjects(finalRankedSubjects);
    };

    // Set up listeners
    const unsubscribers = [
      store.onSubjectsChange(subjects => {
        // Since we need all data to calculate, we'll store it and recalculate
        // For simplicity, this example assumes other listeners will also fire.
        // A more robust solution might involve a "data loaded" state.
        setIsLoading(false); // At least we have subjects
      }),
      store.onCriteriaChange(() => {}), // Just to trigger recalculation
      store.onScorersChange(() => {}),
      store.onAllScoresChange(() => {})
    ];

    // Main data fetching and calculation logic
    const fetchDataAndCalculate = async () => {
        const subjects = await store.getSubjects();
        const criteria = await store.getCriteria();
        const scorers = await store.getScorers();
        const allScores = await store.getAllScores();
        calculateRanks(subjects, criteria, scorers, allScores);
        setIsLoading(false);
    }
    
    // To avoid complex state management for initial load, let's keep a combined approach
    // Fetch initial data, then let listeners handle updates.
    fetchDataAndCalculate();
    
    // A simple way to react to ANY change is to refetch all.
    // A more optimized way would be to update state for each listener and recalculate.
    const allDataUnsub = onSnapshot(collection(db, 'subjects'), fetchDataAndCalculate);
    const unsub2 = onSnapshot(collection(db, 'criteria'), fetchDataAndCalculate);
    const unsub3 = onSnapshot(collection(db, 'scorers'), fetchDataAndCalculate);
    const unsub4 = onSnapshot(collection(db, 'scores'), fetchDataAndCalculate);


    return () => {
        unsubscribers.forEach(unsub => unsub());
        allDataUnsub();
        unsub2();
        unsub3();
        unsub4();
    };
  }, []);

  const getRankStyles = (rank: number) => {
    switch (rank) {
      case 1: return { trophy: 'text-yellow-400', shadow: 'shadow-yellow-400/20', text: 'text-yellow-400', border: 'border-yellow-400/50', bg: 'bg-yellow-400/10' };
      case 2: return { trophy: 'text-lime-400', shadow: 'shadow-lime-400/20', text: 'text-lime-400', border: 'border-lime-400/50', bg: 'bg-lime-400/10' };
      case 3: return { trophy: 'text-orange-500', shadow: 'shadow-orange-500/20', text: 'text-orange-500', border: 'border-orange-500/50', bg: 'bg-orange-500/10' };
      default: return { trophy: 'text-gray-500', shadow: '', text: 'text-gray-400', border: 'border-gray-700/50', bg: 'bg-gray-800/60' };
    }
  };

  if (isLoading) {
    return (
        <div className="text-center py-20 text-gray-400">
            正在從資料庫載入即時排名...
        </div>
    );
  }

  const topThree = rankedSubjects.slice(0, 3);
  const others = rankedSubjects.slice(3);

  return (
    <>
      <div className="bg-gradient-to-br from-amber-900/80 via-gray-900 to-emerald-900/80 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-2xl border border-gray-700">
        <div className="flex justify-center items-center gap-4 mb-8">
          <MicrophoneIcon className="w-10 h-10 text-amber-400" />
          <h2 className="text-3xl font-bold text-center text-amber-400">即時排名總覽</h2>
        </div>

        {rankedSubjects.length > 0 ? (
          <>
            {/* Top 3 Podium */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {topThree.map((subject) => {
                const styles = getRankStyles(subject.rank);
                return (
                  <div key={subject.id} onClick={() => setModalSubject(subject)} className={`p-4 rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-amber-400/30 cursor-pointer text-center border ${styles.border} ${styles.bg} ${styles.shadow}`}>
                    <UserIcon className={`w-12 h-12 mx-auto mb-3 ${styles.trophy}`}/>
                    <p className={`text-2xl font-bold mb-1 ${styles.text}`}>第 {subject.rank} 名</p>
                    <p className="text-xl font-semibold text-white truncate mb-2">{subject.name}</p>
                    <p className={`text-3xl font-bold ${styles.text}`}>{subject.totalScore}</p>
                    <p className="text-xs text-gray-400">平均總分</p>
                  </div>
                );
              })}
            </div>

            {/* Rest of the list */}
            <div className="space-y-3">
              {others.map((subject) => {
                const styles = getRankStyles(subject.rank);
                return (
                  <div key={subject.id} onClick={() => setModalSubject(subject)} className={`flex items-center p-3 rounded-xl shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-amber-400/20 cursor-pointer ${styles.bg}`}>
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full bg-gray-900/50 mr-4 font-bold ${styles.text}`}>
                      <span className="text-xl">{subject.rank}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-lg font-semibold text-white">{subject.name}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-bold ${styles.text}`}>{subject.totalScore}</p>
                      <p className="text-xs text-gray-400">平均總分</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">目前沒有評分資料。</p>
          </div>
        )}
      </div>
      {modalSubject && <PieChartModal subject={modalSubject} onClose={() => setModalSubject(null)} />}
    </>
  );
};

// Overview requires a temporary workaround to avoid complex state sync on initial load
// We need to import some firebase internals for this simple fix
import { collection } from "firebase/firestore";
import { onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

export default Overview;
