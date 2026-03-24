/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, query, where, onSnapshot, orderBy, Timestamp } from 'firebase/firestore';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isSameDay, isWithinInterval } from 'date-fns';
import { 
  LayoutDashboard, 
  CalendarDays, 
  CalendarRange, 
  NotebookPen, 
  History, 
  Plus, 
  CheckCircle2, 
  Circle, 
  Trash2,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Target,
  AlertCircle,
  Sparkles,
  ArrowRight,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Components
import TodoSection from './components/TodoSection';
import NoteSection from './components/NoteSection';
import ReviewSection from './components/ReviewSection';
import DashboardView from './components/DashboardView';

type View = 'dashboard' | 'daily' | 'weekly' | 'monthly' | 'notes' | 'reviews';

export default function App() {
  const [user] = useState<any>({
    uid: 'guest-user',
    displayName: '访客用户',
    email: 'guest@example.com',
    photoURL: 'https://ui-avatars.com/api/?name=Guest&background=0D8ABC&color=fff'
  });
  const [showWelcome, setShowWelcome] = useState(false);
  const [currentView, setCurrentView] = useState<View>('dashboard');

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
    if (!hasSeenWelcome) {
      setShowWelcome(true);
    }
  }, []);

  const closeWelcome = () => {
    localStorage.setItem('hasSeenWelcome', 'true');
    setShowWelcome(false);
  };

  const navItems = [
    { id: 'dashboard', label: '完整看板', icon: LayoutDashboard },
    { id: 'daily', label: '每日待办', icon: CalendarDays },
    { id: 'weekly', label: '本周计划', icon: CalendarRange },
    { id: 'monthly', label: '本月计划', icon: BookOpen },
    { id: 'notes', label: '随手记', icon: NotebookPen },
    { id: 'reviews', label: '复盘板块', icon: History },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col md:flex-row">
      {/* Welcome Modal */}
      <AnimatePresence>
        {showWelcome && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl max-w-lg w-full overflow-hidden relative"
            >
              <button 
                onClick={closeWelcome}
                className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-10">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-100 mb-8">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>

                <h2 className="text-3xl font-bold text-gray-900 mb-4 tracking-tight">
                  欢迎使用计划与复盘
                </h2>
                
                <p className="text-gray-600 text-lg leading-relaxed mb-8">
                  这是一个专注于个人成长与效率的工具。您可以轻松管理每日、每周和每月的计划，记录灵感，并进行深度复盘。
                </p>

                <div className="space-y-4 mb-10">
                  <div className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center mt-1">
                      <div className="w-2 h-2 rounded-full bg-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">无需登录</h4>
                      <p className="text-sm text-gray-500">您的数据将保存在本地，随时随地开启高效生活。</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center mt-1">
                      <div className="w-2 h-2 rounded-full bg-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">全方位管理</h4>
                      <p className="text-sm text-gray-500">从琐碎待办到长期目标，一个看板统统搞定。</p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={closeWelcome}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 group"
                >
                  立即开始
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-white border-r border-gray-100 flex flex-col p-6 sticky top-0 h-auto md:h-screen z-10">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
            <Target className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">计划与复盘</span>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as View)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-medium transition-all group",
                currentView === item.id 
                  ? "bg-blue-50 text-blue-600 shadow-sm" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-transform group-hover:scale-110",
                currentView === item.id ? "text-blue-600" : "text-gray-400"
              )} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-gray-50">
          <div className="flex items-center gap-3 px-2 mb-2">
            <img 
              src={user.photoURL} 
              alt={user.displayName} 
              className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{user.displayName}</p>
              <p className="text-xs text-gray-500 truncate">无需登录即可使用</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-10 max-w-5xl mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className={cn(currentView === 'dashboard' ? "max-w-none" : "max-w-5xl mx-auto")}
          >
            {currentView === 'dashboard' && <DashboardView user={user} />}
            {currentView === 'daily' && <TodoSection type="daily" user={user} />}
            {currentView === 'weekly' && <TodoSection type="weekly" user={user} />}
            {currentView === 'monthly' && <TodoSection type="monthly" user={user} />}
            {currentView === 'notes' && <NoteSection user={user} />}
            {currentView === 'reviews' && <ReviewSection user={user} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
