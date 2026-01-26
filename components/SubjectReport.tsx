import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as store from '../store';
import type { Subject, Scorer, Criterion, Score, Remark } from '../types';
import { XMarkIcon } from './icons/XMarkIcon';
import { DocumentArrowDownIcon } from './icons/DocumentArrowDownIcon';
import { TrophyIcon } from './icons/TrophyIcon';

declare const html2canvas: any;
declare const jspdf: any;

interface SubjectScoreDetails {
  id: string;
  name: string;
  averageScore: number;
  rank: number;
}

interface SubjectReportProps {
  subjectDetails: SubjectScoreDetails;
  onClose: () => void;
}

const SubjectReport: React.FC<SubjectReportProps> = ({ subjectDetails, onClose }) => {
  const [scorers, setScorers] = useState<Scorer[]>([]);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [subjectScores, setSubjectScores] = useState<Score[]>([]);
  const [subjectRemarks, setSubjectRemarks] = useState<Remark[]>([]);
  
  const [dataLoading, setDataLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadData() {
      setDataLoading(true);
      const [allScorers, allCriteria, allScores, allRemarks] = await Promise.all([
          store.getScorers(),
          store.getCriteria(),
          store.getAllScores(),
          store.getAllRemarks(),
      ]);
      
      setScorers(allScorers);
      setCriteria(allCriteria);
      setSubjectScores(allScores.filter(s => s.subjectId === subjectDetails.id));
      setSubjectRemarks(allRemarks.filter(r => r.subjectId === subjectDetails.id));

      setDataLoading(false);
    }
    loadData();
  }, [subjectDetails.id]);

  const processedData = useMemo(() => {
    if (dataLoading || scorers.length === 0 || criteria.length === 0) return null;

    const criteriaRows = criteria.map(crit => {
        const scoresByScorer = scorers.map(scorer => {
            const score = subjectScores.find(s => s.scorerId === scorer.id && s.criterionId === crit.id)?.score;
            return score ?? '-';
        });

        const validScores = scoresByScorer.filter(s => s !== '-') as number[];
        const average = validScores.length > 0 ? parseFloat((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2)) : 0;

        return {
            criterionName: crit.name,
            scores: scoresByScorer,
            average,
        };
    });

    const totalRow = {
        scores: scorers.map(scorer => {
            const total = subjectScores
                .filter(s => s.scorerId === scorer.id)
                .reduce((sum, s) => sum + s.score, 0);
            return total > 0 ? total : '-';
        }),
    };

    const remarksList = scorers.map(scorer => {
        const remark = subjectRemarks.find(r => r.scorerId === scorer.id);
        return {
            scorerName: scorer.name,
            text: remark?.text || '',
        };
    }).filter(r => r.text);

    return { criteriaRows, totalRow, remarksList };
  }, [dataLoading, scorers, criteria, subjectScores, subjectRemarks]);

  const handleDownload = async () => {
    if (!reportRef.current || typeof html2canvas === 'undefined' || typeof jspdf === 'undefined') {
      alert('無法匯出，PDF 元件尚未準備好。');
      return;
    }
    setExporting(true);
    try {
      const { jsPDF } = jspdf;
      const canvas = await html2canvas(reportRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('l', 'mm', 'a4'); // 'l' for landscape
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
      
      pdf.save(`評分報告-${subjectDetails.name}.pdf`);

    } catch (err) {
      console.error("Failed to export PDF:", err);
      alert('匯出 PDF 時發生錯誤。');
    } finally {
      setExporting(false);
    }
  };


  return (
    <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-start z-50 p-4 overflow-y-auto font-sans">
      <div className="w-full max-w-6xl flex justify-end items-center gap-4 py-4 flex-shrink-0">
        <button onClick={handleDownload} disabled={exporting || dataLoading} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed">
          <DocumentArrowDownIcon className="w-5 h-5" />
          {exporting ? '產生中...' : '下載 PDF'}
        </button>
        <button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors">
          <XMarkIcon className="w-6 h-6" />
        </button>
      </div>

      <div ref={reportRef} className="bg-slate-50 text-slate-700 p-12 w-full max-w-6xl aspect-[297/210] shadow-2xl flex flex-col font-sans">
        {dataLoading || !processedData ? (
          <div className="flex-grow flex items-center justify-center text-slate-500">正在產生報告...</div>
        ) : (
          <>
            <header className="text-center mb-8">
              <h1 className="text-3xl font-bold text-slate-900">TFRYE 2026 中文演講比賽</h1>
              <h2 className="text-xl text-slate-500 mt-1">個人詳細報告</h2>
            </header>
            
            <section className="mb-6 pb-4 border-b border-slate-200">
                <div className="flex justify-between items-baseline">
                    <p className="text-2xl font-bold text-slate-800">{subjectDetails.name}</p>
                    <div>
                        <span className="text-slate-600">排名: </span>
                        <span className="text-xl font-bold text-indigo-600">{subjectDetails.rank}</span>
                        <span className="text-slate-600 ml-6">平均總分: </span>
                        <span className="text-xl font-bold text-indigo-600">{subjectDetails.averageScore}</span>
                    </div>
                </div>
            </section>
            
            <main className="flex-grow">
              <h3 className="text-lg font-semibold mb-3 text-slate-800">分數細目</h3>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-200 text-slate-600 uppercase">
                    <th className="p-2 text-left font-semibold border border-slate-300">評分項目</th>
                    {scorers.map(scorer => (
                        <th key={scorer.id} className="p-2 text-center font-semibold border border-slate-300">{scorer.name}</th>
                    ))}
                    <th className="p-2 text-center font-semibold border border-slate-300 bg-slate-300 text-slate-700">單項平均</th>
                  </tr>
                </thead>
                <tbody>
                  {processedData.criteriaRows.map(row => (
                      <tr key={row.criterionName} className="even:bg-white">
                          <td className="p-2 text-left border border-slate-300 font-medium text-slate-800">{row.criterionName}</td>
                          {row.scores.map((score, i) => (
                              <td key={i} className="p-2 text-center border border-slate-300 font-mono">{score}</td>
                          ))}
                          <td className="p-2 text-center border border-slate-300 bg-slate-100 font-semibold">{row.average}</td>
                      </tr>
                  ))}
                </tbody>
                <tfoot>
                    <tr className="bg-slate-200 font-bold">
                        <td className="p-2 text-left border border-slate-300 text-slate-700">總分</td>
                        {processedData.totalRow.scores.map((total, i) => (
                            <td key={i} className="p-2 text-center border border-slate-300 font-mono">{total}</td>
                        ))}
                        <td className="p-2 text-center border border-slate-300 bg-indigo-100 text-indigo-800 text-base">{subjectDetails.averageScore}</td>
                    </tr>
                </tfoot>
              </table>

              {processedData.remarksList.length > 0 && (
                <div className="mt-8">
                    <h3 className="text-lg font-semibold mb-3 text-slate-800">評語備註</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {processedData.remarksList.map(remark => (
                            <div key={remark.scorerName} className="p-3 bg-slate-100 border border-slate-200 rounded-md">
                                <p className="font-semibold text-slate-700">{remark.scorerName}:</p>
                                <p className="text-slate-600 whitespace-pre-wrap mt-1">{remark.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
              )}
            </main>

            <footer className="mt-auto pt-6 text-center text-xs text-slate-400">
              <p>報告生成日期：{new Date().toLocaleDateString('zh-TW')}</p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
};

export default SubjectReport;