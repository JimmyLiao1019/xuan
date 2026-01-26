import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Scorer } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ArchiveBoxArrowDownIcon } from './icons/ArchiveBoxArrowDownIcon';
import { ArrowUturnUpIcon } from './icons/ArrowUturnUpIcon';
import { PencilSquareIcon } from './icons/PencilSquareIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XMarkIcon } from './icons/XMarkIcon';


const ScorersManagement: React.FC = () => {
  const [scorers, setScorers] = useState<Scorer[]>([]);
  const [newScorerName, setNewScorerName] = useState('');
  const [editingScorer, setEditingScorer] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = store.onAllScorersChange(allScorers => {
        setScorers(allScorers);
        setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddScorer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newScorerName.trim()) {
      await store.addScorer(newScorerName.trim());
      setNewScorerName('');
    }
  };

  const handleDeleteScorer = async (id: string) => {
    if (window.confirm('確定要永久刪除這位評分人員嗎？所有相關分數將被移除。')) {
      await store.deleteScorer(id);
    }
  };
  
  const handleSetStatus = async (id: string, isActive: boolean) => {
    await store.setScorerStatus(id, isActive);
  };
  
  const handleEditClick = (scorer: Scorer) => {
    setEditingScorer({ id: scorer.id, name: scorer.name });
  };

  const handleCancelEdit = () => {
    setEditingScorer(null);
  };

  const handleSaveEdit = async () => {
    if (editingScorer && editingScorer.name.trim()) {
      await store.updateScorer(editingScorer.id, editingScorer.name.trim());
      setEditingScorer(null);
    }
  };
  
  const handleDragStart = (e: React.DragEvent<HTMLLIElement>, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLIElement>) => {
    e.preventDefault();
  };
  
  const handleDrop = async (e: React.DragEvent<HTMLLIElement>, targetId: string) => {
    e.preventDefault();
    const draggedItemId = e.dataTransfer.getData('text/plain');
    setDraggedId(null);

    const activeScorers = scorers.filter(s => s.isActive);
    const draggedItem = activeScorers.find(s => s.id === draggedItemId);
    if (!draggedItem || draggedItemId === targetId) return;

    const items = activeScorers.filter(s => s.id !== draggedItemId);
    const targetIndex = items.findIndex(s => s.id === targetId);

    items.splice(targetIndex, 0, draggedItem);
    
    await store.updateScorersOrder(items);
  };


  if (isLoading) {
    return <div>載入評分人員...</div>;
  }

  const activeScorers = scorers.filter(s => s.isActive);
  const inactiveScorers = scorers.filter(s => !s.isActive);

  return (
    <div>
      <h3 className="text-2xl font-bold text-white mb-6">管理評分人員</h3>
      <form onSubmit={handleAddScorer} className="flex gap-2 mb-6">
        <input
          type="text"
          value={newScorerName}
          onChange={(e) => setNewScorerName(e.target.value)}
          placeholder="新增評分人員名稱"
          className="flex-grow bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button type="submit" className="flex items-center justify-center bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
          <PlusIcon className="h-5 w-5" />
        </button>
      </form>

      <h4 className="text-lg font-semibold text-amber-400 mt-8 mb-4 border-b border-gray-700 pb-2">啟用中</h4>
      <ul className="space-y-3">
        {activeScorers.map((scorer, index) => (
            editingScorer?.id === scorer.id ? (
            <li key={scorer.id} className="flex items-center justify-between bg-gray-700 p-3 rounded-lg">
                <input
                    type="text"
                    value={editingScorer.name}
                    onChange={(e) => setEditingScorer({ ...editingScorer, name: e.target.value })}
                    className="flex-grow bg-gray-600 text-white px-3 py-1 rounded-md border border-gray-500"
                    autoFocus
                />
                <div className="flex items-center gap-2 ml-2">
                    <button onClick={handleSaveEdit} className="text-green-400 hover:text-green-300 p-1" title="儲存"><CheckIcon className="h-6 w-6" /></button>
                    <button onClick={handleCancelEdit} className="text-gray-400 hover:text-white p-1" title="取消"><XMarkIcon className="h-6 w-6" /></button>
                </div>
            </li>
            ) : (
             <li 
                key={scorer.id}
                draggable={!editingScorer}
                onDragStart={(e) => handleDragStart(e, scorer.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, scorer.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`flex items-center justify-between bg-gray-700/50 p-3 rounded-lg ${!editingScorer ? 'cursor-grab active:cursor-grabbing' : ''} transition-opacity ${draggedId === scorer.id ? 'opacity-50' : ''}`}>
                <div className="flex items-center">
                    <span className="text-gray-400 w-6 text-center mr-2">{index + 1}.</span>
                    <div>
                        <span className="text-gray-200">{scorer.name}</span>
                        <span className="text-xs text-gray-400 ml-4 font-mono">密碼: {scorer.password || 'tfrye2026'}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => handleEditClick(scorer)} className="text-gray-400 hover:text-amber-400 transition-colors p-1" title="編輯">
                        <PencilSquareIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleSetStatus(scorer.id, false)} className="text-gray-400 hover:text-yellow-400 transition-colors p-1" title="打入冷宮">
                        <ArchiveBoxArrowDownIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleDeleteScorer(scorer.id)} className="text-gray-400 hover:text-red-400 transition-colors p-1" title="永久刪除">
                        <TrashIcon className="h-5 w-5" />
                    </button>
                </div>
            </li>
            )
        ))}
      </ul>

      {inactiveScorers.length > 0 && (
        <>
          <h4 className="text-lg font-semibold text-yellow-500 mt-8 mb-4 border-b border-gray-700 pb-2">冷宮</h4>
          <ul className="space-y-3">
            {inactiveScorers.map(scorer => (
                editingScorer?.id === scorer.id ? (
                 <li key={scorer.id} className="flex items-center justify-between bg-gray-800 p-3 rounded-lg opacity-80">
                    <input
                        type="text"
                        value={editingScorer.name}
                        onChange={(e) => setEditingScorer({ ...editingScorer, name: e.target.value })}
                        className="flex-grow bg-gray-600 text-white px-3 py-1 rounded-md border border-gray-500"
                        autoFocus
                    />
                    <div className="flex items-center gap-2 ml-2">
                        <button onClick={handleSaveEdit} className="text-green-400 hover:text-green-300 p-1" title="儲存"><CheckIcon className="h-6 w-6" /></button>
                        <button onClick={handleCancelEdit} className="text-gray-400 hover:text-white p-1" title="取消"><XMarkIcon className="h-6 w-6" /></button>
                    </div>
                </li>
                ) : (
                <li key={scorer.id} className="flex items-center justify-between bg-gray-800/60 p-3 rounded-lg opacity-60">
                    <span className="text-gray-400 italic">{scorer.name}</span>
                    <div className="flex items-center gap-2">
                        <button onClick={() => handleEditClick(scorer)} className="text-gray-400 hover:text-amber-400 transition-colors p-1" title="編輯">
                            <PencilSquareIcon className="h-5 w-5" />
                        </button>
                        <button onClick={() => handleSetStatus(scorer.id, true)} className="text-gray-400 hover:text-green-400 transition-colors p-1" title="還原">
                            <ArrowUturnUpIcon className="h-5 w-5" />
                        </button>
                        <button onClick={() => handleDeleteScorer(scorer.id)} className="text-gray-400 hover:text-red-400 transition-colors p-1" title="永久刪除">
                            <TrashIcon className="h-5 w-5" />
                        </button>
                    </div>
                </li>
                )
            ))}
          </ul>
        </>
      )}

    </div>
  );
};

export default ScorersManagement;