
import React, { useState, useEffect, useRef } from 'react';
import * as store from '../store';
import type { Subject, Scorer, Criterion, Score } from '../types';
import { XMarkIcon } from './icons/XMarkIcon';
import { DocumentArrowDownIcon } from './icons/DocumentArrowDownIcon';
import { TrophyIcon } from './icons/TrophyIcon';

declare const html2canvas: any;

interface RankedSubject extends Subject {
  totalScore: number;
  rank: number;
}

const ExportPreview: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [rankedSubjects, setRankedSubjects] = useState<RankedSubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calculateRanks = (subjects: Subject[], criteria: Criterion[], scorers: Scorer[], allScores: Score[]) => {
        if (subjects.length === 0) {
            setRankedSubjects([]);
            return;
        }

        const subjectsWithDetails = subjects.map(subject => {
        let totalAverageScore = 0;
        if (scorers.length > 0 && criteria.length > 0) {
            const totalScoresPerCriterion = criteria.map(crit => {
                const scoresForCriterion = scorers.map(scorer => {
                    const scoreDoc = allScores.find(s => s.scorerId === scorer.id && s.subjectId === subject.id && s.criterionId === crit.id);
                    return scoreDoc?.score;
                }).filter(score => score !== undefined) as number[];

                const averageScore = scoresForCriterion.length > 0 
                    ? scoresForCriterion.reduce((a, b) => a + b, 0) / scoresForCriterion.length 
                    : 0;
                return averageScore;
            });
            totalAverageScore = totalScoresPerCriterion.reduce((sum, score) => sum + score, 0);
        }
        return {
            ...subject,
            totalScore: parseFloat(totalAverageScore.toFixed(2)),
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

    const fetchDataAndCalculate = async () => {
        setDataLoading(true);
        const subjects = await store.getSubjects();
        const criteria = await store.getCriteria();
        const scorers = await store.getScorers();
        const allScores = await store.getAllScores();
        calculateRanks(subjects, criteria, scorers, allScores);
        setDataLoading(false);
    }

    fetchDataAndCalculate();

    const unsub1 = store.onSubjectsChange(fetchDataAndCalculate);
    const unsub2 = store.onCriteriaChange(fetchDataAndCalculate);
    const unsub3 = store.onScorersChange(fetchDataAndCalculate);
    const unsub4 = store.onAllScoresChange(fetchDataAndCalculate);

    return () => {
        unsub1();
        unsub2();
        unsub3();
        unsub4();
    };
  }, []);

  const handleDownload = async () => {
    if (!printRef.current || typeof html2canvas === 'undefined') {
        alert('無法匯出，圖表元件尚未準備好。');
        return;
    }
    setLoading(true);
    try {
        const canvas = await html2canvas(printRef.current, { 
            scale: 3,
            backgroundColor: null, // Use element's background
        });
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        const date = new Date().toISOString().split('T')[0];
        link.download = `TFRYE2026_Scores_${date}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (err) {
        console.error("Failed to export image:", err);
        alert('匯出圖片時發生錯誤。');
    } finally {
        setLoading(false);
    }
  };

  const getRankStyles = (rank: number) => {
    switch (rank) {
        case 1: return { icon: <TrophyIcon className="w-6 h-6 text-yellow-400 inline-block"/>, text: 'text-yellow-400' };
        case 2: return { icon: <TrophyIcon className="w-6 h-6 text-lime-400 inline-block"/>, text: 'text-lime-400' };
        case 3: return { icon: <TrophyIcon className="w-6 h-6 text-orange-400 inline-block"/>, text: 'text-orange-400' };
        default: return { icon: null, text: 'text-gray-300' };
    }
  };

  const getTodayDate = () => {
      const today = new Date();
      return today.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' });
  };
  
  return (
    <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-start z-50 p-4 overflow-y-auto font-sans">
        <div className="w-full max-w-4xl flex justify-end items-center gap-4 py-4 flex-shrink-0">
            <button onClick={handleDownload} disabled={loading || dataLoading} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed">
                <DocumentArrowDownIcon className="w-5 h-5" />
                {loading ? '產生中...' : '下載圖片'}
            </button>
            <button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors">
                <XMarkIcon className="w-6 h-6" />
            </button>
        </div>

        <div ref={printRef} className="bg-gray-800 text-white p-12 w-full max-w-4xl aspect-a4 shadow-2xl flex flex-col">
            <header className="text-center mb-10">
                <TrophyIcon className="w-20 h-20 mx-auto mb-4 text-amber-400" />
                <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-transparent bg-clip-text">TFRYE2026中文演講比賽</h1>
                <h2 className="text-2xl text-gray-300 mt-2">總分表</h2>
            </header>
            
            <main className="flex-grow">
                {dataLoading ? (
                    <div className="flex items-center justify-center h-full text-gray-400">正在計算排名...</div>
                ) : (
                    <table className="w-full table-fixed">
                        <thead className="border-b-2 border-amber-400/30">
                            <tr>
                                <th className="p-3 text-center text-sm font-semibold text-amber-400 uppercase tracking-wider w-24">排名</th>
                                <th className="p-3 text-left text-sm font-semibold text-amber-400 uppercase tracking-wider">參賽者</th>
                                <th className="p-3 text-right text-sm font-semibold text-amber-400 uppercase tracking-wider w-40">平均總分</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rankedSubjects.length > 0 ? rankedSubjects.map(subject => {
                                const styles = getRankStyles(subject.rank);
                                return (
                                    <tr key={subject.id} className={`border-b border-gray-700 ${subject.rank <= 3 ? 'bg-gray-700/50' : ''}`}>
                                        <td className={`p-4 text-center text-lg font-bold flex items-center justify-center gap-2 ${styles.text}`}>
                                            {styles.icon}
                                            <span>{subject.rank}</span>
                                        </td>
                                        <td className="p-4 text-lg text-gray-200">{subject.name}</td>
                                        <td className={`p-4 text-right font-mono text-lg font-semibold ${styles.text}`}>{subject.totalScore}</td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={3} className="text-center p-8 text-gray-500">尚無評分資料</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </main>

            <footer className="mt-auto pt-8 text-center border-t border-gray-700/50">
                <p className="text-sm text-gray-500">匯出日期：{getTodayDate()}</p>
                <p className="text-xs text-gray-600 mt-1">技術提供：炫冉影像</p>
            </footer>
        </div>
    </div>
  );
};

export default ExportPreview;