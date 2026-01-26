
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as store from '../store';
import { criterionCategories } from '../store';
import type { Subject, Criterion, Scorer, ScoreHistory } from '../types';
import { ArrowPathIcon } from './icons/ArrowPathIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface ScoringInterfaceProps {
  loggedInScorerId: string;
}

const ScoringInterface: React.FC<ScoringInterfaceProps> = ({ loggedInScorerId }) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [scorer, setScorer] = useState<Scorer | null>(null);
  const [scores, setScores] = useState<Record<string, Record<string, number | ''>>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<ScoreHistory[]>([]);
  const [totalScores, setTotalScores] = useState<Record<string, number>>({});
  
  const [scoredSubjects, setScoredSubjects] = useState<Subject[]>([]);
  const [unscoredSubjects, setUnscoredSubjects] = useState<Subject[]>([]);
  
  const [submittedStatus, setSubmittedStatus] = useState<Record<string, boolean>>({});
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({ '主要評分項目': true, '加分項目': true });
  const [isLoading, setIsLoading] = useState(true);
  
  const debounceTimeout = useRef<number | null>(null);

  useEffect(() => {
    setIsLoading(true);

    const unsubscribers = [
      store.onSubjectsChange(setSubjects),
      store.onCriteriaChange(setCriteria),
      store.onScoresByScorerChange(loggedInScorerId, scorerScores => {
        const scoresMap: Record<string, Record<string, number | ''>> = {};
        subjects.forEach(sub => {
          scoresMap[sub.id] = {};
          criteria.forEach(crit => {
            const score = scorerScores.find(s => s.subjectId === sub.id && s.criterionId === crit.id)?.score;
            scoresMap[sub.id][crit.id] = score === undefined ? '' : score;
          });
        });
        setScores(scoresMap);
      }),
      store.onRemarksByScorerChange(loggedInScorerId, scorerRemarks => {
        const remarksMap: Record<string, string> = {};
        subjects.forEach(sub => {
          remarksMap[sub.id] = scorerRemarks.find(r => r.subjectId === sub.id)?.text || '';
        });
        setRemarks(remarksMap);
      }),
      store.onSubmittedStatusByScorerChange(loggedInScorerId, setSubmittedStatus),
      store.onScoreHistoryByScorerChange(loggedInScorerId, setHistory)
    ];

    // Fetch non-listener data once
    store.getScorerById(loggedInScorerId).then(setScorer);
    
    // A simple way to handle initial loading state
    Promise.all([store.getSubjects(), store.getCriteria()]).then(([s, c]) => {
        if (s.length > 0 && c.length > 0) {
            setIsLoading(false);
        } else {
            // Handle case where there are no subjects/criteria
            setIsLoading(false);
        }
    });

    return () => unsubscribers.forEach(unsub => unsub());
  }, [loggedInScorerId, subjects.length, criteria.length]); // Re-run if subjects/criteria change to repopulate scores/remarks maps

  useEffect(() => {
    const totals: Record<string, number> = {};
    const scored: Subject[] = [];
    const unscored: Subject[] = [];

    subjects.forEach(subject => {
        const subjectScores = scores[subject.id] || {};
        let total = 0;
        for (const score of Object.values(subjectScores)) {
          total += Number(score);
        }
        totals[subject.id] = total;

        if (submittedStatus[subject.id]) {
            scored.push(subject);
        } else {
            unscored.push(subject);
        }
    });

    setTotalScores(totals);
    setScoredSubjects(scored);
    setUnscoredSubjects(unscored);
  }, [scores, subjects, submittedStatus]);

  const handleScoreChange = (subjectId: string, criterionId: string, value: string, maxScore: number) => {
    const newScore = value === '' ? '' : Math.max(0, Math.min(maxScore, Number(value)));
    
    setScores(prevScores => ({
      ...prevScores,
      [subjectId]: {
        ...prevScores[subjectId],
        [criterionId]: newScore
      }
    }));

    if (newScore !== '') {
      // The history will update automatically via its listener
      store.updateScore(loggedInScorerId, subjectId, criterionId, newScore);
    }
  };
  
  const handleRemarkChange = (subjectId: string, text: string) => {
    setRemarks(prev => ({ ...prev, [subjectId]: text }));

    if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = window.setTimeout(() => {
        store.updateRemark(loggedInScorerId, subjectId, text);
    }, 500); // 500ms debounce
  };
  
  const toggleSubject = (subjectId: string) => {
    setOpenSubjects(prev => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

  const toggleCategory = (categoryName: string) => {
    setOpenCategories(prev => ({ ...prev, [categoryName]: !prev[categoryName] }));
  };

  const isFullyScored = (subjectId: string): boolean => {
      const subjectScores = scores[subjectId] || {};
      return criteria.length > 0 && criteria.every(criterion => {
          const score = subjectScores[criterion.id];
          return score !== undefined && score !== '';
      });
  };

  const handleSubmit = (subjectId: string) => {
      if (isFullyScored(subjectId)) {
          store.setSubmittedStatus(loggedInScorerId, subjectId, true);
          setOpenSubjects(prev => ({ ...prev, [subjectId]: false }));
      } else {
          alert('請完成所有項目的評分後再送出。');
      }
  };

  const handleEdit = (subjectId: string) => {
      store.setSubmittedStatus(loggedInScorerId, subjectId, false);
  };
  
  if (isLoading) {
      return <div className="text-center py-12 text-gray-400">正在載入評分介面...</div>;
  }

  const renderSubjectAccordion = (subject: Subject, isSubmitted: boolean) => (
      <div key={subject.id} className="bg-gray-800/80 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
        <button onClick={() => toggleSubject(subject.id)} className="w-full flex justify-between items-center text-lg font-bold text-white bg-gray-700/50 hover:bg-gray-700/80 px-4 py-3 transition-colors">
          <div className="flex items-center gap-4">
            <span>{subject.name}</span>
            <span className="rounded-full bg-amber-900/50 px-3 py-1 text-sm font-mono text-amber-300">
              總分: {totalScores[subject.id] ?? 0}
            </span>
          </div>
          <ChevronDownIcon className={`w-6 h-6 text-gray-400 transition-transform duration-300 ${openSubjects[subject.id] ? 'rotate-180' : ''}`} />
        </button>

        {openSubjects[subject.id] && (
          <div className="p-4 space-y-3">
            {Object.keys(criterionCategories).map(categoryName => {
              const categoryCriteria = criteria.filter(c => c.category === categoryName);
              if(categoryCriteria.length === 0) return null;
              
              return (
                <div key={categoryName} className="bg-gray-900/50 rounded-lg border border-gray-600">
                   <button onClick={() => toggleCategory(categoryName)} className="w-full flex justify-between items-center p-3 text-left">
                     <h5 className="font-semibold text-amber-400">{categoryName}</h5>
                     <ChevronDownIcon className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${openCategories[categoryName] ? 'rotate-180' : ''}`} />
                   </button>
                   {openCategories[categoryName] && (
                      <div className="px-3 pb-4 space-y-4 border-t border-gray-700 pt-4">
                        {categoryCriteria.map(criterion => (
                            <div key={criterion.id}>
                                <div className="flex justify-between items-baseline mb-2">
                                <label className="text-sm font-medium text-gray-300">{criterion.name}</label>
                                <span className="text-xs text-gray-500">最高 {criterion.maxScore} 分</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <input type="range" min="0" max={criterion.maxScore} value={scores[subject.id]?.[criterion.id] ?? ''} onChange={(e) => handleScoreChange(subject.id, criterion.id, e.target.value, criterion.maxScore)} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"/>
                                    <span className="font-mono text-orange-400 text-lg w-10 text-center">{scores[subject.id]?.[criterion.id]}</span>
                                </div>
                            </div>
                        ))}
                      </div>
                   )}
                </div>
              );
            })}

            <div className="bg-gray-900/50 rounded-lg border border-gray-600 p-3">
              <label className="text-sm font-semibold text-amber-400 mb-2 block">備註</label>
              <textarea
                value={remarks[subject.id] || ''}
                onChange={(e) => handleRemarkChange(subject.id, e.target.value)}
                placeholder="請在此輸入備註..."
                className="w-full bg-gray-700/50 text-white p-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                rows={3}
              />
            </div>

            <div className="mt-4 pt-4 border-t border-gray-700">
              {isSubmitted ? (
                  <button
                    onClick={() => handleEdit(subject.id)}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                  >
                    修改分數
                  </button>
              ) : (
                  <button
                    onClick={() => handleSubmit(subject.id)}
                    disabled={!isFullyScored(subject.id)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                  >
                    送出評分
                  </button>
              )}
            </div>

          </div>
        )}
      </div>
  );

  if (subjects.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400 text-lg">目前尚無有效的評分對象，請等待管理員新增。</p>
      </div>
    );
  }

  if (criteria.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400 text-lg">系統尚未設定有效的評分項目，暫時無法進行評分。</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-white">進行評分</h3>
        {scorer && <p className="text-gray-400 mt-1">您好，{scorer.name}！請為以下參賽者評分。</p>}
        <p className="text-sm text-gray-500 mt-2">資料會即時儲存，您可以隨時登入修改。</p>
      </div>

      <section className="mb-10">
        <h4 className="text-xl font-bold text-orange-400 mb-4 border-b-2 border-orange-400/30 pb-2">
            📝 待評分 ({unscoredSubjects.length})
        </h4>
        {unscoredSubjects.length > 0 ? (
            <div className="space-y-4">
                {unscoredSubjects.map(subject => renderSubjectAccordion(subject, false))}
            </div>
        ) : (
            <div className="text-center py-8 bg-gray-800/50 rounded-lg">
                <p className="text-gray-400 text-lg">🎉 恭喜！所有參賽者皆已評分完成！</p>
            </div>
        )}
      </section>

      <section>
        <h4 className="text-xl font-bold text-emerald-400 mb-4 border-b-2 border-emerald-400/30 pb-2">
            ✅ 已完成評分 ({scoredSubjects.length})
        </h4>
        {scoredSubjects.length > 0 ? (
            <div className="space-y-4">
                {scoredSubjects.map(subject => renderSubjectAccordion(subject, true))}
            </div>
        ) : (
            <div className="text-center py-8 bg-gray-800/50 rounded-lg">
                <p className="text-gray-500">尚無評分完成的參賽者。</p>
            </div>
        )}
      </section>

      <div className="mt-10">
        <h4 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><ArrowPathIcon className="h-5 w-5"/> 更改紀錄</h4>
        <div className="max-h-60 overflow-y-auto bg-gray-900/50 p-4 rounded-lg border border-gray-700">
            {history.length > 0 ? (
                <ul className="space-y-3">
                    {history.map(h => (
                        <li key={h.id} className="text-sm text-gray-400">
                           <span className="font-mono text-gray-500 mr-2">{new Date(h.timestamp).toLocaleString('zh-TW', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                           將 <span className="text-amber-400 font-semibold">{h.subjectName}</span> 的「<span className="text-orange-400">{h.criterionName}</span>」
                           從 <span className="text-red-400">{h.oldScore ?? '未評分'}</span> 改為 <span className="text-emerald-400">{h.newScore}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-gray-500 text-center">尚無任何更改紀錄。</p>
            )}
        </div>
      </div>
    </div>
  );
};

export default ScoringInterface;
