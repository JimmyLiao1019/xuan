import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Subject } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ArchiveBoxArrowDownIcon } from './icons/ArchiveBoxArrowDownIcon';
import { ArrowUturnUpIcon } from './icons/ArrowUturnUpIcon';
import { PencilSquareIcon } from './icons/PencilSquareIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XMarkIcon } from './icons/XMarkIcon';

const SubjectsManagement: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [editingSubject, setEditingSubject] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = store.onAllSubjectsChange(allSubjects => {
        setSubjects(allSubjects);
        setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubjectName.trim()) {
      await store.addSubject(newSubjectName.trim());
      setNewSubjectName('');
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (window.confirm('確定要永久刪除這個評分對象嗎？所有相關分數將被移除。')) {
      await store.deleteSubject(id);
    }
  };

  const handleSetStatus = async (id: string, isActive: boolean) => {
    await store.setSubjectStatus(id, isActive);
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

    const activeSubjects = subjects.filter(s => s.isActive);
    const draggedItem = activeSubjects.find(s => s.id === draggedItemId);
    if (!draggedItem || draggedItemId === targetId) return;

    const items = activeSubjects.filter(s => s.id !== draggedItemId);
    const targetIndex = items.findIndex(s => s.id === targetId);

    items.splice(targetIndex, 0, draggedItem);
    
    const updatedOrderSubjects = items.map((subject, index) => ({ ...subject, order: index }));

    await store.updateSubjectsOrder(updatedOrderSubjects);
  };
  
  const handleEditClick = (subject: Subject) => {
    setEditingSubject({ id: subject.id, name: subject.name });
  };

  const handleCancelEdit = () => {
    setEditingSubject(null);
  };

  const handleSaveEdit = async () => {
    if (editingSubject && editingSubject.name.trim()) {
      await store.updateSubject(editingSubject.id, editingSubject.name.trim());
      setEditingSubject(null);
    }
  };

  if (isLoading) {
    return <div>載入評分對象...</div>;
  }

  const activeSubjects = subjects.filter(s => s.isActive);
  const inactiveSubjects = subjects.filter(s => !s.isActive);

  return (
    <div>
      <h3 className="text-2xl font-bold text-white mb-6">管理評分對象</h3>
      <form onSubmit={handleAddSubject} className="flex gap-2 mb-6">
        <input
          type="text"
          value={newSubjectName}
          onChange={(e) => setNewSubjectName(e.target.value)}
          placeholder="新增評分對象名稱"
          className="flex-grow bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button type="submit" className="flex items-center justify-center bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
          <PlusIcon className="h-5 w-5" />
        </button>
      </form>

      <h4 className="text-lg font-semibold text-amber-400 mt-8 mb-4 border-b border-gray-700 pb-2">啟用中</h4>
      <ul className="space-y-3">
        {activeSubjects.map((subject, index) => (
          editingSubject?.id === subject.id ? (
            <li key={subject.id} className="flex items-center justify-between bg-gray-700 p-3 rounded-lg">
              <input
                type="text"
                value={editingSubject.name}
                onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })}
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
              key={subject.id}
              draggable={!editingSubject}
              onDragStart={(e) => handleDragStart(e, subject.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, subject.id)}
              onDragEnd={() => setDraggedId(null)}
              className={`flex items-center justify-between bg-gray-700/50 p-3 rounded-lg ${!editingSubject ? 'cursor-grab active:cursor-grabbing' : ''} transition-opacity ${draggedId === subject.id ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center">
                <span className="text-gray-400 w-6 text-center mr-2">{index + 1}.</span>
                <span className="text-gray-200">{subject.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleEditClick(subject)} className="text-gray-400 hover:text-amber-400 transition-colors p-1" title="編輯">
                  <PencilSquareIcon className="h-5 w-5" />
                </button>
                <button onClick={() => handleSetStatus(subject.id, false)} className="text-gray-400 hover:text-yellow-400 transition-colors p-1" title="打入冷宮">
                  <ArchiveBoxArrowDownIcon className="h-5 w-5" />
                </button>
                <button onClick={() => handleDeleteSubject(subject.id)} className="text-gray-400 hover:text-red-400 transition-colors p-1" title="永久刪除">
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </li>
          )
        ))}
      </ul>

      {inactiveSubjects.length > 0 && (
        <>
          <h4 className="text-lg font-semibold text-yellow-500 mt-8 mb-4 border-b border-gray-700 pb-2">冷宮</h4>
          <ul className="space-y-3">
            {inactiveSubjects.map(subject => (
               editingSubject?.id === subject.id ? (
                <li key={subject.id} className="flex items-center justify-between bg-gray-800 p-3 rounded-lg opacity-80">
                  <input
                    type="text"
                    value={editingSubject.name}
                    onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })}
                    className="flex-grow bg-gray-600 text-white px-3 py-1 rounded-md border border-gray-500"
                    autoFocus
                  />
                  <div className="flex items-center gap-2 ml-2">
                    <button onClick={handleSaveEdit} className="text-green-400 hover:text-green-300 p-1" title="儲存"><CheckIcon className="h-6 w-6" /></button>
                    <button onClick={handleCancelEdit} className="text-gray-400 hover:text-white p-1" title="取消"><XMarkIcon className="h-6 w-6" /></button>
                  </div>
                </li>
              ) : (
                <li key={subject.id} className="flex items-center justify-between bg-gray-800/60 p-3 rounded-lg opacity-60">
                  <span className="text-gray-400 italic">{subject.name}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEditClick(subject)} className="text-gray-400 hover:text-amber-400 transition-colors p-1" title="編輯">
                      <PencilSquareIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleSetStatus(subject.id, true)} className="text-gray-400 hover:text-green-400 transition-colors p-1" title="還原">
                      <ArrowUturnUpIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleDeleteSubject(subject.id)} className="text-gray-400 hover:text-red-400 transition-colors p-1" title="永久刪除">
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

export default SubjectsManagement;