
import React from 'react';
import type { Subject } from '../types';
import { XMarkIcon } from './icons/XMarkIcon';

interface RankedSubject extends Subject {
  totalScore: number;
  rank: number;
  scoresByCriterion: Record<string, { score: number; maxScore: number }>;
}

interface PieChartModalProps {
  subject: RankedSubject;
  onClose: () => void;
}

const PieChartModal: React.FC<PieChartModalProps> = ({ subject, onClose }) => {
  const colors = [
    '#f59e0b', // amber-500
    '#fb923c', // orange-400
    '#34d399', // emerald-400
    '#a3e635', // lime-400
    '#fde047', // yellow-300
    '#fdba74', // orange-300
  ];

  const criteriaEntries: [string, { score: number, maxScore: number }][] = Object.entries(subject.scoresByCriterion);
  const totalScore = subject.totalScore > 0 ? subject.totalScore : 1; // Avoid division by zero

  let gradientString = 'conic-gradient(';
  let currentPercentage = 0;

  criteriaEntries.forEach(([_, data], index) => {
    const percentage = (data.score / totalScore) * 100;
    const color = colors[index % colors.length];
    gradientString += `${color} ${currentPercentage}% ${currentPercentage + percentage}%`;
    currentPercentage += percentage;
    if (index < criteriaEntries.length - 1) {
      gradientString += ', ';
    }
  });
  gradientString += ')';

  return (
    <div 
      className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md m-4 p-6 transform transition-all duration-300 scale-95 animate-zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-2xl font-bold text-amber-400">{subject.name}</h3>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        
        <p className="text-center text-gray-400 mb-6">
          總平均分數: <span className="font-bold text-orange-400 text-xl">{subject.totalScore}</span>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex justify-center">
            <div
              className="w-40 h-40 rounded-full"
              style={{ background: gradientString }}
            ></div>
          </div>
          <div>
            <ul className="space-y-2">
              {criteriaEntries.map(([name, data], index) => {
                const percentage = (data.score / totalScore * 100).toFixed(1);
                return (
                  <li key={name} className="flex items-center">
                    <span className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: colors[index % colors.length] }}></span>
                    <div className="flex-1 text-sm text-gray-300">
                      <div className="flex justify-between">
                        <span>{name}</span>
                        <span className="font-mono">{data.score}分</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes zoom-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        .animate-zoom-in { animation: zoom-in 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default PieChartModal;
