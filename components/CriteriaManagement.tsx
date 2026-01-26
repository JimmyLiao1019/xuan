
import React, { useState, useEffect } from 'react';
import * as store from '../store';
import { criterionCategories } from '../store';
import type { Criterion } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { ArchiveBoxArrowDownIcon } from './icons/ArchiveBoxArrowDownIcon';
import { PencilSquareIcon } from './icons/PencilSquareIcon';
import { ArrowUturnUpIcon } from './icons/ArrowUturnUpIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XMarkIcon } from './icons/XMarkIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';


const CriteriaManagement: React.FC = () => {
  const [allCriteria, setAllCriteria] = useState<Criterion[]>([]);
  const [newCriterionName, setNewCriterionName] = useState('');
  const [newCriterionMaxScore, setNewCriterionMaxScore] = useState<number | ''>(10);
  const [selectedCategory, setSelectedCategory] = useState(Object.keys(criterionCategories)[0]);
  const [selectedGroup, setSelectedGroup] = useState('');
  
  const [editingCriterion, setEditingCriterion] = useState<{ id: string; name: string; maxScore: number | '' } | null>(null);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({ '主要評分項目': true });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = store.onAllCriteriaChange(criteria => {
        setAllCriteria(criteria);
        setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCriterionName.trim() && Number(newCriterionMaxScore) > 0) {
      const categoryInfo = criterionCategories[selectedCategory];
      const group = categoryInfo.groups && selectedGroup ? selectedGroup : undefined;
      await store.addCriterion(newCriterionName.trim(), Number(newCriterionMaxScore), selectedCategory, group);
      setNewCriterionName('');
      setNewCriterionMaxScore(10);
    }
  };

  const handleSetStatus = async (id: string, isActive: boolean) => {
    await store.setCriterionStatus(id, isActive);
  };
  
  const handleEditClick = (criterion: Criterion) => {
    setEditingCriterion({ id: criterion.id, name: criterion.name, maxScore: criterion.maxScore });
  };

  const handleCancelEdit = () => {
    setEditingCriterion(null);
  };
  
  const handleSaveEdit = async () => {
    if (editingCriterion && editingCriterion.name.trim() && Number(editingCriterion.maxScore) > 0) {
      await store.updateCriterion(editingCriterion.id, editingCriterion.name.trim(), Number(editingCriterion.maxScore));
      setEditingCriterion(null);
    }
  };

  const toggleCategory = (category: string) => {
    setOpenCategories(prev => ({ ...prev, [category]: !prev[category] }));
  };
  
  if (isLoading) {
    return <div>載入評分項目...</div>;
  }

  const renderCriterionItem = (c: Criterion) => (
    editingCriterion?.id === c.id ? (
      <li key={c.id} className="flex flex-col sm:flex-row items-center justify-between bg-gray-700 p-3 rounded-lg gap-2">
        <input type="text" value={editingCriterion.name} onChange={(e) => setEditingCriterion({...editingCriterion, name: e.target.value})} className="flex-grow w-full sm:w-auto bg-gray-600 text-white px-3 py-1 rounded-md border border-gray-500"/>
        <input type="number" value={editingCriterion.maxScore} onChange={(e) => setEditingCriterion({...editingCriterion, maxScore: e.target.value === '' ? '' : Number(e.target.value)})} className="w-24 bg-gray-600 text-white px-3 py-1 rounded-md border border-gray-500"/>
        <div className="flex items-center gap-2">
          <button onClick={handleSaveEdit} className="text-green-400 hover:text-green-300 p-1"><CheckIcon className="h-6 w-6" /></button>
          <button onClick={handleCancelEdit} className="text-gray-400 hover:text-white p-1"><XMarkIcon className="h-6 w-6" /></button>
        </div>
      </li>
    ) : (
      <li key={c.id} className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg">
        <span className="text-gray-200">{c.name}</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">最高 {c.maxScore} 分</span>
          <button onClick={() => handleEditClick(c)} className="text-gray-400 hover:text-yellow-400 transition-colors p-1" title="編輯">
            <PencilSquareIcon className="h-5 w-5" />
          </button>
          <button onClick={() => handleSetStatus(c.id, false)} className="text-gray-400 hover:text-red-400 transition-colors p-1" title="移至冷宮">
            <ArchiveBoxArrowDownIcon className="h-5 w-5" />
          </button>
        </div>
      </li>
    )
  );

  const inactiveCriteria = allCriteria.filter(c => !c.isActive);

  return (
    <div>
      <h3 className="text-2xl font-bold text-white mb-6">管理評分項目</h3>
      <div className="bg-gray-800/60 p-4 rounded-lg border border-gray-700 mb-8">
        <h4 className="text-lg font-semibold text-white mb-4">新增項目</h4>
        <form onSubmit={handleAddCriterion} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2">類別</label>
                    <select value={selectedCategory} onChange={e => {setSelectedCategory(e.target.value); setSelectedGroup('');}} className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500">
                        {Object.keys(criterionCategories).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                {criterionCategories[selectedCategory]?.groups && (
                    <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2">子群組</label>
                        <select value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)} className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500">
                             <option value="">-- 選擇子群組 --</option>
                            {criterionCategories[selectedCategory].groups?.map(group => <option key={group} value={group}>{group}</option>)}
                        </select>
                    </div>
                )}
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                    type="text"
                    value={newCriterionName}
                    onChange={(e) => setNewCriterionName(e.target.value)}
                    placeholder="項目名稱"
                    className="md:col-span-2 bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <input
                    type="number"
                    value={newCriterionMaxScore}
                    onChange={(e) => setNewCriterionMaxScore(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="最高分"
                    min="1"
                    className="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
            </div>
            <button type="submit" className="w-full flex items-center justify-center bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                <PlusIcon className="h-5 w-5 mr-2" />
                新增項目
            </button>
        </form>
      </div>

      <div className="space-y-4">
        {Object.entries(criterionCategories).map(([category, details]) => {
          const categoryCriteria = allCriteria.filter(c => c.isActive && c.category === category);
          if (categoryCriteria.length === 0) return null;
          return (
            <div key={category} className="bg-gray-800/60 rounded-lg border border-gray-700">
              <button onClick={() => toggleCategory(category)} className="w-full flex justify-between items-center p-4 text-left">
                <h4 className="text-xl font-bold text-amber-400">{category}</h4>
                <ChevronDownIcon className={`w-6 h-6 text-gray-400 transition-transform duration-300 ${openCategories[category] ? 'rotate-180' : ''}`} />
              </button>
              {openCategories[category] && (
                <div className="p-4 border-t border-gray-700">
                  {details.groups ? (
                    details.groups.map(group => {
                      const groupCriteria = categoryCriteria.filter(c => c.group === group);
                      if (groupCriteria.length === 0) return null;
                      return (
                        <div key={group} className="mb-4">
                           <h5 className="text-md font-semibold text-white mb-2 ml-1">{group}</h5>
                           <ul className="space-y-3 pl-2">{groupCriteria.map(renderCriterionItem)}</ul>
                        </div>
                      );
                    })
                  ) : (
                    <ul className="space-y-3">{categoryCriteria.map(renderCriterionItem)}</ul>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {inactiveCriteria.length > 0 && (
        <>
          <h4 className="text-lg font-semibold text-yellow-500 mt-8 mb-4 border-b border-gray-700 pb-2">冷宮</h4>
          <ul className="space-y-3">
            {inactiveCriteria.map(c => (
              <li key={c.id} className="flex items-center justify-between bg-gray-800/60 p-3 rounded-lg opacity-60">
                <div>
                    <span className="text-gray-400 italic">{c.name}</span>
                    <span className="text-xs text-gray-500 ml-4">({c.category}{c.group ? ` - ${c.group}` : ''})</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">最高 {c.maxScore} 分</span>
                  <button onClick={() => handleSetStatus(c.id, true)} className="text-gray-400 hover:text-green-400 transition-colors p-1" title="還原">
                    <ArrowUturnUpIcon className="h-5 w-5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default CriteriaManagement;