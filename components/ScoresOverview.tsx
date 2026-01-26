import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Subject, Scorer, Criterion, Score } from '../types';
import { ChartBarIcon } from './icons/ChartBarIcon';
import { TableCellsIcon } from './icons/TableCellsIcon';
import { DocumentArrowDownIcon } from './icons/DocumentArrowDownIcon';
import SubjectReport from './SubjectReport';

interface SubjectScoreDetails {
  id: string;
  name: string;
  scoresByScorer: Record<string, number | string>;
  averageScore: number;
  rank: number;
}

const ScoresOverview: React.FC = () => {
  const [scoreDetails, setScoreDetails] = useState<SubjectScoreDetails[]>([]);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [isLoading, setIsLoading] = useState(true);
  const [reportSubject, setReportSubject] = useState<SubjectScoreDetails | null>(null);
  const [scorerNames, setScorerNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const calculateScores = (subjects: Subject[], scorers: Scorer[], criteria: Criterion[], allScores: Score[]) => {
      if (subjects.length === 0 || scorers.length === 0) {
        setScoreDetails([]);
        return;
      }

      const details = subjects.map(subject => {
        const scoresByScorer: Record<string, number | string> = {};
        let totalScoreSum = 0;
        let scoredByCount = 0;

        scorers.forEach(scorer => {
          const scorerTotal = criteria.reduce((acc, crit) => {
            const scoreDoc = allScores.find(s => s.scorerId === scorer.id && s.subjectId === subject.id && s.criterionId === crit.id);
            return acc + (scoreDoc?.score || 0);
          }, 0);
          scoresByScorer[scorer.id] = scorerTotal > 0 ? scorerTotal : '-';
          if (scorerTotal > 0) {
            totalScoreSum += scorerTotal;
            scoredByCount++;
          }
        });
        
        const averageScore = scoredByCount > 0 ? parseFloat((totalScoreSum / scoredByCount).toFixed(2)) : 0;

        return {
          id: subject.id,
          name: subject.name,
          scoresByScorer,
          averageScore,
          rank: 0,
        };
      });

      const sortedDetails = [...details].sort((a, b) => b.averageScore - a.averageScore);

      const finalDetails = sortedDetails.map((detail, index, arr) => ({
        ...detail,
        rank: index > 0 && detail.averageScore === arr[index - 1].averageScore ? arr[index - 1].rank : index + 1,
      }));
      
      setScoreDetails(finalDetails);
    };

    const fetchDataAndCalculate = async () => {
      const subjects = await store.getSubjects();
      const scorers = await store.getScorers();
      const criteria = await store.getCriteria();
      const allScores = await store.getAllScores();
      setCriteria(criteria);
      calculateScores(subjects, scorers, criteria, allScores);
      setIsLoading(false);
    }

    fetchDataAndCalculate();

    const unsub1 = store.onSubjectsChange(fetchDataAndCalculate);
    const unsub2 = store.onScorersChange(fetchDataAndCalculate);
    const unsub3 = store.onCriteriaChange(fetchDataAndCalculate);
    const unsub4 = store.onAllScoresChange(fetchDataAndCalculate);
    
    return () => {
        unsub1();
        unsub2();
        unsub3();
        unsub4();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = store.onAllScorersChange(allScorers => {
        const nameMap = allScorers.reduce((acc, s) => ({...acc, [s.id]: s.name}), {});
        setScorerNames(nameMap);
    });
    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return <div>載入分數總覽...</div>
  }

  const renderChartView = () => {
    const maxPossibleScore = criteria.reduce((sum, crit) => sum + crit.maxScore, 0);
    if (maxPossibleScore === 0) return <p className="text-gray-500 text-center py-8">沒有評分項目，無法計算最高分。</p>;

    const barColors = [
        'from-amber-500 to-orange-500', 
        'from-emerald-400 to-teal-500', 
        'from-lime-400 to-green-500',
        'from-yellow-400 to-amber-500',
        'from-orange-500 to-red-500',
    ];

    return (
      <div className="space-y-5 animate-fade-in">
        {scoreDetails.map((detail, index) => (
          <div key={detail.id} className="space-y-1.5">
            <div className="flex justify-between items-baseline">
              <span className="text-sm sm:text-base font-medium text-white truncate">{detail.rank}. {detail.name}</span>
              <span className="text-sm sm:text-base font-bold text-yellow-400 font-mono">{detail.averageScore}</span>
            </div>
            <div className="w-full bg-gray-700/50 rounded-full h-3 group">
              <div
                className={`bg-gradient-to-r h-3 rounded-full transition-all duration-500 ease-out ${barColors[index % barColors.length]}`}
                style={{ width: `${(detail.averageScore / maxPossibleScore) * 100}%` }}
              ></div>
            </div>
          </div>
        ))}
        <div className="text-right text-xs text-gray-500 pt-2 border-t border-gray-700/50">
          滿分: {maxPossibleScore}
        </div>
      </div>
    );
  };

  const renderTableView = () => {
    const scorers = scoreDetails.length > 0 ? Object.keys(scoreDetails[0].scoresByScorer) : [];
    
    return (
        <div className="overflow-x-auto animate-fade-in">
        <table className="min-w-full divide-y divide-gray-700 border-separate border-spacing-0">
            <thead className="bg-gray-700">
            <tr>
                <th scope="col" className="py-3.5 px-4 text-left text-sm font-semibold text-white sticky left-0 bg-gray-700 z-10 w-16">排名</th>
                <th scope="col" className="py-3.5 px-4 text-left text-sm font-semibold text-white sticky left-16 bg-gray-700 z-10">評分對象</th>
                {scorers.map(scorerId => (
                <th key={scorerId} scope="col" className="py-3.5 px-4 text-center text-sm font-semibold text-white">{scorerNames[scorerId] || '...'}</th>
                ))}
                <th scope="col" className="py-3.5 px-4 text-center text-sm font-semibold text-white">平均總分</th>
                <th scope="col" className="py-3.5 px-4 text-center text-sm font-semibold text-white">操作</th>
            </tr>
            </thead>
            <tbody className="divide-y divide-gray-700 bg-gray-800">
            {scoreDetails.map(detail => (
                <tr key={detail.id}>
                  <td className="whitespace-nowrap py-4 px-4 text-sm font-bold text-center text-amber-400 w-16 sticky left-0 bg-gray-800">{detail.rank}</td>
                  <td className="whitespace-nowrap py-4 px-4 text-sm font-medium text-white sticky left-16 bg-gray-800">{detail.name}</td>
                  {scorers.map(scorerId => (
                      <td key={scorerId} className="whitespace-nowrap py-4 px-4 text-sm text-center text-gray-300">{detail.scoresByScorer[scorerId]}</td>
                  ))}
                  <td className="whitespace-nowrap py-4 px-4 text-sm font-bold text-center text-yellow-400">{detail.averageScore}</td>
                  <td className="whitespace-nowrap py-4 px-4 text-sm text-center">
                    <button
                        onClick={() => setReportSubject(detail)}
                        className="flex items-center gap-1.5 mx-auto text-amber-500 hover:text-amber-400 disabled:text-gray-500 transition-colors"
                        title="匯出詳細報告"
                    >
                        <DocumentArrowDownIcon className="h-5 w-5" />
                        <span className="text-xs font-semibold">報告</span>
                    </button>
                  </td>
                </tr>
            ))}
            </tbody>
        </table>
        </div>
    );
  };
    

  if (scoreDetails.length === 0 && !isLoading) {
    return (
      <div>
        <h3 className="text-2xl font-bold text-white mb-6">分數總覽</h3>
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">尚無評分資料或未設定評分對象/人員。</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold text-white">分數總覽</h3>
        <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg border border-gray-700">
          <button
            onClick={() => setViewMode('chart')}
            title="圖表模式"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-md text-sm font-medium transition-colors duration-200 flex items-center gap-2 ${viewMode === 'chart' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'}`}
          >
            <ChartBarIcon className="h-5 w-5" />
            <span className="hidden sm:inline">圖表</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            title="表格模式"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-md text-sm font-medium transition-colors duration-200 flex items-center gap-2 ${viewMode === 'table' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'}`}
          >
            <TableCellsIcon className="h-5 w-5" />
            <span className="hidden sm:inline">表格</span>
          </button>
        </div>
      </div>
      {viewMode === 'chart' ? renderChartView() : renderTableView()}
      {reportSubject && <SubjectReport subjectDetails={reportSubject} onClose={() => setReportSubject(null)} />}
    </div>
  );
};

export default ScoresOverview;