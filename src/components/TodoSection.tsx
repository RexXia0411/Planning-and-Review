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
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  isSameDay, 
  isWithinInterval,
  eachDayOfInterval,
  eachWeekOfInterval,
  addDays,
  subDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  parseISO
} from 'date-fns';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  Calendar as CalendarIcon,
  ListTodo,
  Target,
  NotebookPen,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface Todo {
  id: string;
  uid: string;
  text: string;
  completed: boolean;
  date: string;
  createdAt: any;
}

interface Note {
  id: string;
  uid: string;
  content: string;
  createdAt: any;
}

interface DailyReview {
  id: string;
  uid: string;
  date: string;
  createdAt: any;
}

interface WeeklyReview {
  id: string;
  uid: string;
  weekStart: string;
  createdAt: any;
}

interface TodoSectionProps {
  type: 'daily' | 'weekly' | 'monthly';
  user: User;
  isCompact?: boolean;
}

export default function TodoSection({ type, user, isCompact }: TodoSectionProps) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [dailyReviews, setDailyReviews] = useState<DailyReview[]>([]);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    // Todos listener
    const qTodos = query(
      collection(db, 'todos'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeTodos = onSnapshot(qTodos, (snapshot) => {
      setTodos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Todo[]);
    });

    // Notes listener
    const qNotes = query(
      collection(db, 'notes'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeNotes = onSnapshot(qNotes, (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Note[]);
    });

    // Daily Reviews listener
    const qDaily = query(
      collection(db, 'dailyReviews'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeDaily = onSnapshot(qDaily, (snapshot) => {
      setDailyReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DailyReview[]);
    });

    // Weekly Reviews listener
    const qWeekly = query(
      collection(db, 'weeklyReviews'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeWeekly = onSnapshot(qWeekly, (snapshot) => {
      setWeeklyReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WeeklyReview[]);
    });

    return () => {
      unsubscribeTodos();
      unsubscribeNotes();
      unsubscribeDaily();
      unsubscribeWeekly();
    };
  }, [user.uid]);

  const getFilteredData = () => {
    let start: Date, end: Date;

    if (type === 'daily') {
      start = currentDate;
      end = currentDate;
    } else if (type === 'weekly') {
      start = startOfWeek(currentDate, { weekStartsOn: 1 });
      end = endOfWeek(currentDate, { weekStartsOn: 1 });
    } else {
      start = startOfMonth(currentDate);
      end = endOfMonth(currentDate);
    }

    const filteredTodos = todos.filter(todo => {
      const todoDate = parseISO(todo.date);
      return isWithinInterval(todoDate, { start, end }) || isSameDay(todoDate, start) || isSameDay(todoDate, end);
    });

    const filteredNotes = notes.filter(note => {
      if (!note.createdAt) return false;
      const noteDate = note.createdAt.toDate();
      return isWithinInterval(noteDate, { start, end }) || isSameDay(noteDate, start) || isSameDay(noteDate, end);
    });

    const filteredDailyReviews = dailyReviews.filter(review => {
      const reviewDate = parseISO(review.date);
      return isWithinInterval(reviewDate, { start, end }) || isSameDay(reviewDate, start) || isSameDay(reviewDate, end);
    });

    const filteredWeeklyReviews = weeklyReviews.filter(review => {
      const reviewDate = parseISO(review.weekStart);
      return isWithinInterval(reviewDate, { start, end }) || isSameDay(reviewDate, start) || isSameDay(reviewDate, end);
    });

    return { filteredTodos, filteredNotes, filteredDailyReviews, filteredWeeklyReviews };
  };

  const { filteredTodos, filteredNotes, filteredDailyReviews, filteredWeeklyReviews } = getFilteredData();

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim()) return;

    try {
      await addDoc(collection(db, 'todos'), {
        uid: user.uid,
        text: newTodo.trim(),
        completed: false,
        date: format(currentDate, 'yyyy-MM-dd'),
        createdAt: serverTimestamp()
      });
      setNewTodo('');
    } catch (error) {
      console.error('Error adding todo:', error);
    }
  };

  const toggleTodo = async (todo: Todo) => {
    try {
      await updateDoc(doc(db, 'todos', todo.id), {
        completed: !todo.completed
      });
    } catch (error) {
      console.error('Error updating todo:', error);
    }
  };

  const deleteTodo = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'todos', id));
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    if (type === 'daily') {
      setCurrentDate(prev => direction === 'prev' ? subDays(prev, 1) : addDays(prev, 1));
    } else if (type === 'weekly') {
      setCurrentDate(prev => direction === 'prev' ? subWeeks(prev, 1) : addWeeks(prev, 1));
    } else {
      setCurrentDate(prev => direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1));
    }
  };

  const getTitle = () => {
    if (type === 'daily') return format(currentDate, 'yyyy年MM月dd日 EEEE');
    if (type === 'weekly') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'MM月dd日')} - ${format(end, 'MM月dd日')}`;
    }
    return format(currentDate, 'yyyy年MM月');
  };

  return (
    <div className="space-y-8">
      {!isCompact && (
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 capitalize flex items-center gap-3">
              <ListTodo className="w-8 h-8 text-blue-600" />
              {type === 'daily' ? '每日待办' : type === 'weekly' ? '本周计划' : '本月计划'}
            </h2>
            <p className="text-gray-500 mt-1">管理您的任务，保持高效。</p>
          </div>
          
          <div className="flex items-center bg-white rounded-2xl p-1 shadow-sm border border-gray-100">
            <button 
              onClick={() => navigateDate('prev')}
              className="p-2 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="px-4 font-semibold text-gray-700 min-w-[140px] text-center">
              {getTitle()}
            </div>
            <button 
              onClick={() => navigateDate('next')}
              className="p-2 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </header>
      )}

      {isCompact && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-blue-600" />
            {type === 'daily' ? '每日' : type === 'weekly' ? '每周' : '每月'}
          </h3>
          <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
            <button onClick={() => navigateDate('prev')} className="p-1 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
            <span className="min-w-[80px] text-center">{getTitle()}</span>
            <button onClick={() => navigateDate('next')} className="p-1 hover:bg-gray-100 rounded-lg"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <AnimatePresence initial={false}>
          {type === 'daily' ? (
            <div className="space-y-6">
              <form onSubmit={handleAddTodo} className="relative group">
                <input
                  type="text"
                  value={newTodo}
                  onChange={(e) => setNewTodo(e.target.value)}
                  placeholder="添加每日任务..."
                  className="w-full bg-white border border-gray-100 rounded-2xl py-4 pl-6 pr-16 text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-gray-400"
                />
                <button
                  type="submit"
                  disabled={!newTodo.trim()}
                  className="absolute right-2 top-2 bottom-2 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 px-2">
                    <ListTodo className="w-4 h-4" />
                    任务清单
                  </h4>
                  {filteredTodos.length > 0 ? (
                    <div className="space-y-3">
                      {filteredTodos.map((todo) => (
                        <TodoItem key={todo.id} todo={todo} toggleTodo={toggleTodo} deleteTodo={deleteTodo} />
                      ))}
                    </div>
                  ) : (
                    <EmptyState />
                  )}
                </div>

                <div className="space-y-6">
                  {/* Notes for today */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 px-2">
                      <NotebookPen className="w-4 h-4" />
                      今日随手记
                    </h4>
                    <div className="space-y-2">
                      {filteredNotes.length > 0 ? (
                        filteredNotes.map(note => (
                          <div key={note.id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm text-sm text-gray-600 line-clamp-2">
                            {note.content}
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-gray-400 italic px-2">暂无笔记</div>
                      )}
                    </div>
                  </div>

                  {/* Reviews for today */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 px-2">
                      <History className="w-4 h-4" />
                      今日复盘
                    </h4>
                    <div className="space-y-2">
                      {filteredDailyReviews.length > 0 ? (
                        filteredDailyReviews.map(review => (
                          <div key={review.id} className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 shadow-sm text-sm text-blue-700">
                            已完成今日复盘
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-gray-400 italic px-2">尚未复盘</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : type === 'weekly' ? (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-4 overflow-x-auto pb-4">
              {(() => {
                const start = startOfWeek(currentDate, { weekStartsOn: 1 });
                const end = endOfWeek(currentDate, { weekStartsOn: 1 });
                const days = eachDayOfInterval({ start, end });
                
                return days.map((day) => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const dayTodos = filteredTodos.filter(t => t.date === dateStr);
                  const dayNotes = filteredNotes.filter(n => isSameDay(n.createdAt.toDate(), day));
                  const dayDailyReview = filteredDailyReviews.find(r => r.date === dateStr);
                  const dayWeeklyReview = filteredWeeklyReviews.find(r => r.weekStart === dateStr);
                  const isToday = isSameDay(day, new Date());
                  
                  return (
                    <div key={dateStr} className={cn(
                      "flex flex-col min-w-[150px] bg-gray-50/50 rounded-2xl border border-gray-100 p-3 transition-all",
                      isToday && "bg-blue-50/30 border-blue-100 ring-1 ring-blue-100"
                    )}>
                      <div className="flex items-center justify-between mb-3 px-1">
                        <div className="flex flex-col">
                          <span className={cn("text-[10px] font-bold uppercase tracking-wider", isToday ? "text-blue-600" : "text-gray-400")}>
                            {format(day, 'EEEE', { locale: undefined })}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className={cn("text-sm font-bold", isToday ? "text-blue-700" : "text-gray-700")}>
                              {format(day, 'MM/dd')}
                            </span>
                            <div className="flex gap-1">
                              {dayNotes.length > 0 && <NotebookPen className="w-3 h-3 text-amber-500" />}
                              {(dayDailyReview || dayWeeklyReview) && <History className="w-3 h-3 text-emerald-500" />}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => {
                            const text = window.prompt(`在 ${format(day, 'MM月dd日')} 添加任务:`);
                            if (text && text.trim()) {
                              addDoc(collection(db, 'todos'), {
                                uid: user.uid,
                                text: text.trim(),
                                completed: false,
                                date: dateStr,
                                createdAt: serverTimestamp()
                              });
                            }
                          }}
                          className="p-1 hover:bg-blue-100 text-blue-400 hover:text-blue-600 rounded-lg transition-all"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex-1 space-y-2 min-h-[200px]">
                        {dayTodos.length > 0 ? (
                          dayTodos.map((todo) => (
                            <div key={todo.id} className="group relative bg-white p-2 rounded-xl border border-gray-100 shadow-sm text-xs hover:shadow-md transition-all">
                              <button 
                                onClick={() => toggleTodo(todo)}
                                className={cn("w-full text-left transition-all pr-4", todo.completed && "text-gray-400 line-through")}
                              >
                                {todo.text}
                              </button>
                              <button 
                                onClick={() => deleteTodo(todo.id)}
                                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="h-full border-2 border-dashed border-gray-200/50 rounded-xl flex flex-col items-center justify-center bg-gray-50/20">
                            <Plus className="w-5 h-5 text-gray-200 mb-2" />
                            <span className="text-[10px] text-gray-300 font-bold uppercase tracking-widest">待规划</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
              <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50/50">
                {['一', '二', '三', '四', '五', '六', '日'].map(d => (
                  <div key={d} className="py-3 text-center text-xs font-bold text-gray-400">周{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {(() => {
                  const start = startOfMonth(currentDate);
                  const end = endOfMonth(currentDate);
                  const calendarStart = startOfWeek(start, { weekStartsOn: 1 });
                  const calendarEnd = endOfWeek(end, { weekStartsOn: 1 });
                  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
                  
                  return days.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const dayTodos = filteredTodos.filter(t => t.date === dateStr);
                    const dayNotes = filteredNotes.filter(n => isSameDay(n.createdAt.toDate(), day));
                    const dayDailyReview = filteredDailyReviews.find(r => r.date === dateStr);
                    const dayWeeklyReview = filteredWeeklyReviews.find(r => r.weekStart === dateStr);
                    const isCurrentMonth = isWithinInterval(day, { start, end });
                    const isToday = isSameDay(day, new Date());
                    
                    return (
                      <div 
                        key={dateStr} 
                        className={cn(
                          "min-h-[120px] p-2 border-r border-b border-gray-50 transition-all hover:bg-gray-50/30",
                          !isCurrentMonth && "bg-gray-50/20 opacity-40",
                          isToday && "bg-blue-50/20"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <span className={cn(
                              "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full",
                              isToday ? "bg-blue-600 text-white" : "text-gray-500"
                            )}>
                              {format(day, 'd')}
                            </span>
                            <div className="flex gap-0.5">
                              {dayNotes.length > 0 && <div className="w-1 h-1 rounded-full bg-amber-400" />}
                              {(dayDailyReview || dayWeeklyReview) && <div className="w-1 h-1 rounded-full bg-emerald-400" />}
                            </div>
                          </div>
                          {isCurrentMonth && (
                            <button 
                              onClick={() => {
                                const text = window.prompt(`在 ${format(day, 'MM月dd日')} 添加任务:`);
                                if (text && text.trim()) {
                                  addDoc(collection(db, 'todos'), {
                                    uid: user.uid,
                                    text: text.trim(),
                                    completed: false,
                                    date: dateStr,
                                    createdAt: serverTimestamp()
                                  });
                                }
                              }}
                              className="p-1 text-gray-300 hover:text-blue-500 transition-all"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="space-y-1">
                          {dayTodos.length > 0 ? (
                            <>
                              {dayTodos.slice(0, 3).map((todo) => (
                                <div 
                                  key={todo.id} 
                                  onClick={() => toggleTodo(todo)}
                                  className={cn(
                                    "text-[10px] px-1.5 py-0.5 rounded-md truncate cursor-pointer transition-all",
                                    todo.completed ? "bg-gray-100 text-gray-400 line-through" : "bg-blue-50 text-blue-700 border border-blue-100"
                                  )}
                                  title={todo.text}
                                >
                                  {todo.text}
                                </div>
                              ))}
                              {dayTodos.length > 3 && (
                                <div className="text-[9px] text-gray-400 text-center font-medium">
                                  还有 {dayTodos.length - 3} 项...
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="h-12 border border-dashed border-gray-100 rounded-lg" />
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Target className="w-8 h-8 text-gray-300" />
      </div>
      <p className="text-gray-500 font-medium">当前时段没有任务。</p>
      <p className="text-gray-400 text-sm mt-1">在上方添加您的第一个目标吧！</p>
    </div>
  );
}

interface TodoItemProps {
  todo: Todo;
  toggleTodo: (t: Todo) => any;
  deleteTodo: (id: string) => any;
  key?: any;
}

function TodoItem({ todo, toggleTodo, deleteTodo }: TodoItemProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "group flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all",
        todo.completed && "bg-gray-50/50"
      )}
    >
      <button
        onClick={() => toggleTodo(todo)}
        className={cn(
          "flex-shrink-0 transition-colors",
          todo.completed ? "text-green-500" : "text-gray-300 hover:text-blue-500"
        )}
      >
        {todo.completed ? (
          <CheckCircle2 className="w-6 h-6" />
        ) : (
          <Circle className="w-6 h-6" />
        )}
      </button>
      
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-lg text-gray-800 transition-all",
          todo.completed && "text-gray-400 line-through"
        )}>
          {todo.text}
        </p>
      </div>

      <button
        onClick={() => deleteTodo(todo.id)}
        className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
      >
        <Trash2 className="w-5 h-5" />
      </button>
    </motion.div>
  );
}
