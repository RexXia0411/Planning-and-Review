import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { User } from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Plus, 
  Trash2, 
  FolderPlus, 
  NotebookPen, 
  MoreVertical,
  ChevronRight,
  ChevronDown,
  Tag,
  StickyNote,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface Category {
  id: string;
  uid: string;
  name: string;
  createdAt: any;
}

interface Note {
  id: string;
  uid: string;
  categoryId: string;
  content: string;
  createdAt: any;
}

interface NoteSectionProps {
  user: User;
}

export default function NoteSection({ user }: NoteSectionProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const qCat = query(
      collection(db, 'noteCategories'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'asc')
    );

    const unsubscribeCat = onSnapshot(qCat, (snapshot) => {
      const fetchedCats = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];
      setCategories(fetchedCats);
      if (fetchedCats.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(fetchedCats[0].id);
      }
    });

    const qNotes = query(
      collection(db, 'notes'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeNotes = onSnapshot(qNotes, (snapshot) => {
      const fetchedNotes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Note[];
      setNotes(fetchedNotes);
    });

    return () => {
      unsubscribeCat();
      unsubscribeNotes();
    };
  }, [user.uid]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      const docRef = await addDoc(collection(db, 'noteCategories'), {
        uid: user.uid,
        name: newCategoryName.trim(),
        createdAt: serverTimestamp()
      });
      setNewCategoryName('');
      setIsAddingCategory(false);
      setSelectedCategoryId(docRef.id);
    } catch (error) {
      console.error('Error adding category:', error);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim() || !selectedCategoryId) return;

    try {
      await addDoc(collection(db, 'notes'), {
        uid: user.uid,
        categoryId: selectedCategoryId,
        content: newNoteContent.trim(),
        createdAt: serverTimestamp()
      });
      setNewNoteContent('');
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (deletingCategoryId) {
      const timer = setTimeout(() => setDeletingCategoryId(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [deletingCategoryId]);

  const deleteCategory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'noteCategories', id));
      // Delete associated notes
      const categoryNotes = notes.filter(n => n.categoryId === id);
      for (const note of categoryNotes) {
        await deleteDoc(doc(db, 'notes', note.id));
      }
      if (selectedCategoryId === id) {
        setSelectedCategoryId(categories.find(c => c.id !== id)?.id || null);
      }
      setDeletingCategoryId(null);
    } catch (error) {
      console.error('Error deleting category:', error);
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const filteredNotes = notes.filter(note => {
    const matchesCategory = note.categoryId === selectedCategoryId;
    const matchesSearch = note.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <NotebookPen className="w-8 h-8 text-blue-600" />
          随手记
        </h2>
        <p className="text-gray-500 mt-1">捕捉您的想法，并将其整理到类目中。</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Categories Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">类目</h3>
            <button 
              onClick={() => setIsAddingCategory(!isAddingCategory)}
              className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
            >
              <FolderPlus className="w-5 h-5" />
            </button>
          </div>

          <AnimatePresence>
            {isAddingCategory && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddCategory}
                className="px-2"
              >
                <input
                  autoFocus
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="输入新类目名称..."
                  className="w-full bg-white border border-blue-200 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </motion.form>
            )}
          </AnimatePresence>

          <div className="space-y-1">
            {categories.map((cat) => (
              <div key={cat.id} className="group flex items-center gap-1">
                <button
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={cn(
                    "flex-1 flex items-center justify-between px-4 py-3 rounded-2xl font-medium transition-all",
                    selectedCategoryId === cat.id 
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
                      : "text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-100"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Tag className={cn("w-4 h-4", selectedCategoryId === cat.id ? "text-blue-200" : "text-gray-400")} />
                    {cat.name}
                  </div>
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full",
                    selectedCategoryId === cat.id ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
                  )}>
                    {notes.filter(n => n.categoryId === cat.id).length}
                  </span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (deletingCategoryId === cat.id) {
                      deleteCategory(cat.id);
                    } else {
                      setDeletingCategoryId(cat.id);
                    }
                  }}
                  className={cn(
                    "p-2 rounded-xl transition-all",
                    deletingCategoryId === cat.id 
                      ? "bg-red-500 text-white animate-pulse" 
                      : "text-gray-300 hover:text-red-500 hover:bg-red-50"
                  )}
                  title={deletingCategoryId === cat.id ? "再次点击确认删除" : "删除类目"}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Notes Content */}
        <div className="lg:col-span-8 space-y-6">
          {selectedCategoryId ? (
            <>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="在当前类目中搜索..."
                    className="w-full bg-white border border-gray-100 rounded-2xl py-3.5 pl-12 pr-4 text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <form onSubmit={handleAddNote} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <textarea
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="写下您的想法..."
                  rows={3}
                  className="w-full bg-gray-50/50 border-none rounded-2xl p-4 text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500/20 transition-all resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!newNoteContent.trim()}
                    className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    保存笔记
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AnimatePresence initial={false}>
                  {filteredNotes.map((note) => (
                    <motion.div
                      key={note.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="group bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all relative"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          {note.createdAt ? format(note.createdAt.toDate(), 'MM月dd日 HH:mm') : '刚刚'}
                        </span>
                        <button
                          onClick={() => deleteNote(note.id)}
                          className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="删除笔记"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {filteredNotes.length === 0 && (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <StickyNote className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-gray-500 font-medium">这里还没有笔记。</p>
                  <p className="text-gray-400 text-sm mt-1">开始写下您的第一条笔记吧！</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-32 bg-white rounded-3xl border border-dashed border-gray-200">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Tag className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-500 font-medium">选择或创建一个类目开始记录。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
