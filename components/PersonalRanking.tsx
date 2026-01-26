
import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Subject, Criterion, Score } from '../types';

interface PersonalRankingProps {
  loggedInScorerId: string;
}

interface RankedSubject {
  id: string;
  name: string;
  totalScore: number;
  rank: number;
}

const PersonalRanking: React.FC<PersonalRankingProps> = ({ loggedInScorerId }) => {
  const [rankedSubjects, setRankedSubjects] = useState<RankedSubject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const calculateRanks = (subjects: Subject[], criteria: Criterion[], scores: Score[]) => {
      if (subjects.length === 0 || !loggedInScorerId) {
        setRankedSubjects([]);
        return;
      }

      const subjectsWithScores = subjects.map(subject => {
        const totalScore = criteria.reduce((acc, crit) => {
          const scoreDoc = scores.find(s => s.subjectId === subject.id && s.criterionId === crit.id);
          return acc + (scoreDoc?.score || 0);
        }, 0);
        return { ...subject, totalScore };
      });

      const sortedSubjects = [...subjectsWithScores].sort((a, b) => b.totalScore - a.totalScore);

      const finalRankedSubjects = sortedSubjects.reduce<RankedSubject[]>((acc, subject, index) => {
        const rank = index > 0 && subject.totalScore === acc[index - 1].totalScore ? acc[index - 1].rank : index + 1;
        acc.push({ ...subject, rank });
        return acc;
      }, []);

      setRankedSubjects(finalRankedSubjects);
      setIsLoading(false);
    };

    const fetchDataAndCalculate = async () => {
        const subjects = await store.getSubjects();
        const criteria = await store.getCriteria();
        const scores = await store.getScoresByScorer(loggedInScorerId);
        calculateRanks(subjects, criteria, scores);
    }
    
    fetchDataAndCalculate(); // Initial fetch
    
    const unsub1 = store.onSubjectsChange(fetchDataAndCalculate);
    const unsub2 = store.onCriteriaChange(fetchDataAndCalculate);
    const unsub3 = store.onScoresByScorerChange(loggedInScorerId, () => fetchDataAndCalculate());

    return () => {
        unsub1();
        unsub2();
        unsub3();
    };
  }, [loggedInScorerId]);

  return (
    <div className="bg-gray-800/50 p-6 rounded-2xl shadow-2xl border border-gray-700 mt-8">
      <h3 className="text-xl font-bold text-white mb-4">個人評分排名</h3>
      {isLoading ? (
        <p className="text-gray-500 text-center py-4">載入排名中...</p>
      ) : rankedSubjects.length > 0 ? (
        <ul className="space-y-3 max-h-[40vh] overflow-y-auto">
          {rankedSubjects.map(subject => (
            <li key={subject.id} className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg">
              <div className="flex items-center min-w-0">
                <span className="text-lg font-bold text-amber-400 w-8 text-center flex-shrink-0">{subject.rank}</span>
                <span className="text-gray-200 ml-3 truncate" title={subject.name}>{subject.name}</span>
              </div>
              <span className="font-mono text-lg text-orange-400 flex-shrink-0 ml-2">{subject.totalScore} 分</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-gray-500 text-center py-4">尚無評分資料可進行排名。</p>
      )}
    </div>
  );
};

export default PersonalRanking;