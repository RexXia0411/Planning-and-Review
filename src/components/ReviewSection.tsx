import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { User } from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  setDoc,
  doc, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  isSameDay, 
  addDays, 
  subDays, 
  addWeeks, 
  subWeeks,
  parseISO
} from 'date-fns';
import { 
  History, 
  ChevronLeft, 
  ChevronRight, 
  Save, 
  CheckCircle, 
  BookOpen, 
  Lightbulb, 
  AlertCircle,
  TrendingUp,
  HelpCircle,
  Calendar,
  List
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface DailyReview {
  id: string;
  uid: string;
  date: string;
  whatDone: string;
  whatLearned: string;
  problems: string;
  createdAt: any;
}

interface WeeklyReview {
  id: string;
  uid: string;
  weekStart: string;
  growthPoints: string;
  confusions: string;
  createdAt: any;
}

interface ReviewSectionProps {
  user: User;
}

export default function ReviewSection({ user }: ReviewSectionProps) {
  const [reviewType, setReviewType] = useState<'daily' | 'weekly'>('daily');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dailyReview, setDailyReview] = useState<DailyReview | null>(null);
  const [weeklyReview, setWeeklyReview] = useState<WeeklyReview | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);

  // Form states
  const [dailyForm, setDailyForm] = useState({ whatDone: '', whatLearned: '', problems: '' });
  const [weeklyForm, setWeeklyForm] = useState({ growthPoints: '', confusions: '' });

  useEffect(() => {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const weekStartStr = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');

    if (reviewType === 'daily') {
      const q = query(
        collection(db, 'dailyReviews'),
        where('uid', '==', user.uid),
        where('date', '==', dateStr)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const data = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as DailyReview;
          setDailyReview(data);
          setDailyForm({ whatDone: data.whatDone, whatLearned: data.whatLearned, problems: data.problems });
        } else {
          setDailyReview(null);
          setDailyForm({ whatDone: '', whatLearned: '', problems: '' });
        }
      });
      return () => unsubscribe();
    } else {
      const q = query(
        collection(db, 'weeklyReviews'),
        where('uid', '==', user.uid),
        where('weekStart', '==', weekStartStr)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const data = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as WeeklyReview;
          setWeeklyReview(data);
          setWeeklyForm({ growthPoints: data.growthPoints, confusions: data.confusions });
        } else {
          setWeeklyReview(null);
          setWeeklyForm({ growthPoints: '', confusions: '' });
        }
      });
      return () => unsubscribe();
    }
  }, [reviewType, currentDate, user.uid]);

  useEffect(() => {
    if (showHistory) {
      const q = query(
        collection(db, reviewType === 'daily' ? 'dailyReviews' : 'weeklyReviews'),
        where('uid', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      getDocs(q).then(snapshot => {
        setHistoryList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }
  }, [showHistory, reviewType, user.uid]);

  const handleSaveDaily = async () => {
    setIsSaving(true);
    setSaveStatus('saving');
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const reviewId = dailyReview?.id || `${user.uid}_${dateStr}`;

    try {
      await setDoc(doc(db, 'dailyReviews', reviewId), {
        uid: user.uid,
        date: dateStr,
        ...dailyForm,
        createdAt: dailyReview?.createdAt || serverTimestamp()
      }, { merge: true });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error('Error saving daily review:', error);
      setSaveStatus('idle');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveWeekly = async () => {
    setIsSaving(true);
    setSaveStatus('saving');
    const weekStartStr = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const reviewId = weeklyReview?.id || `${user.uid}_${weekStartStr}`;

    try {
      await setDoc(doc(db, 'weeklyReviews', reviewId), {
        uid: user.uid,
        weekStart: weekStartStr,
        ...weeklyForm,
        createdAt: weeklyReview?.createdAt || serverTimestamp()
      }, { merge: true });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error('Error saving weekly review:', error);
      setSaveStatus('idle');
    } finally {
      setIsSaving(false);
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    if (reviewType === 'daily') {
      setCurrentDate(prev => direction === 'prev' ? subDays(prev, 1) : addDays(prev, 1));
    } else {
      setCurrentDate(prev => direction === 'prev' ? subWeeks(prev, 1) : addWeeks(prev, 1));
    }
  };

  const selectFromHistory = (item: any) => {
    if (reviewType === 'daily') {
      setCurrentDate(parseISO(item.date));
    } else {
      setCurrentDate(parseISO(item.weekStart));
    }
    setShowHistory(false);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <History className="w-8 h-8 text-blue-600" />
            复盘板块
          </h2>
          <p className="text-gray-500 mt-1">回顾您的进步，规划未来的成长。</p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={cn(
              "p-3 rounded-2xl border transition-all flex items-center gap-2 font-medium",
              showHistory ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100" : "bg-white text-gray-600 border-gray-100 hover:bg-gray-50"
            )}
          >
            <List className="w-5 h-5" />
            历史记录
          </button>
          <div className="flex bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
            <button
              onClick={() => setReviewType('daily')}
              className={cn(
                "px-6 py-2 rounded-xl font-semibold transition-all",
                reviewType === 'daily' ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-gray-500 hover:text-gray-900"
              )}
            >
              每日
            </button>
            <button
              onClick={() => setReviewType('weekly')}
              className={cn(
                "px-6 py-2 rounded-xl font-semibold transition-all",
                reviewType === 'weekly' ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-gray-500 hover:text-gray-900"
              )}
            >
              每周
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {showHistory ? (
          <motion.div
            key="history"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {historyList.map((item) => (
              <button
                key={item.id}
                onClick={() => selectFromHistory(item)}
                className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Calendar className="w-4 h-4" />
                    <span className="font-bold">
                      {reviewType === 'daily' ? item.date : `周始: ${item.weekStart}`}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-sm text-gray-500 line-clamp-2">
                  {reviewType === 'daily' ? item.whatDone : item.growthPoints}
                </p>
              </button>
            ))}
            {historyList.length === 0 && (
              <div className="col-span-full text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                <p className="text-gray-500">暂无历史记录</p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
              <button onClick={() => navigateDate('prev')} className="p-2 hover:bg-gray-50 rounded-xl transition-colors">
                <ChevronLeft className="w-6 h-6 text-gray-400" />
              </button>
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-blue-500" />
                <span className="text-lg font-bold text-gray-800">
                  {reviewType === 'daily' 
                    ? format(currentDate, 'yyyy年MM月dd日 EEEE')
                    : `${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'MM月dd日')} - ${format(endOfWeek(currentDate, { weekStartsOn: 1 }), 'MM月dd日')}`}
                </span>
              </div>
              <button onClick={() => navigateDate('next')} className="p-2 hover:bg-gray-50 rounded-xl transition-colors">
                <ChevronRight className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {reviewType === 'daily' ? (
                <div className="space-y-6">
                  <ReviewCard 
                    icon={BookOpen} 
                    title="今天做了什么？" 
                    value={dailyForm.whatDone} 
                    onChange={(v: string) => setDailyForm(f => ({ ...f, whatDone: v }))}
                    placeholder="列出您的成就..."
                    color="blue"
                  />
                  <ReviewCard 
                    icon={Lightbulb} 
                    title="今天学到了什么？" 
                    value={dailyForm.whatLearned} 
                    onChange={(v: string) => setDailyForm(f => ({ ...f, whatLearned: v }))}
                    placeholder="新的见解、技能或感悟..."
                    color="amber"
                  />
                  <ReviewCard 
                    icon={AlertCircle} 
                    title="遇到了什么问题？" 
                    value={dailyForm.problems} 
                    onChange={(v: string) => setDailyForm(f => ({ ...f, problems: v }))}
                    placeholder="挑战、阻碍或错误..."
                    color="red"
                  />
                  <div className="flex justify-end">
                    <SaveButton status={saveStatus} onClick={handleSaveDaily} disabled={isSaving} />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <ReviewCard 
                    icon={TrendingUp} 
                    title="本周的成长点" 
                    value={weeklyForm.growthPoints} 
                    onChange={(v: string) => setWeeklyForm(f => ({ ...f, growthPoints: v }))}
                    placeholder="这周您在哪些方面有所进步？"
                    color="green"
                  />
                  <ReviewCard 
                    icon={HelpCircle} 
                    title="困惑与疑问" 
                    value={weeklyForm.confusions} 
                    onChange={(v: string) => setWeeklyForm(f => ({ ...f, confusions: v }))}
                    placeholder="还有什么不清楚或困扰您的？"
                    color="purple"
                  />
                  <div className="flex justify-end">
                    <SaveButton status={saveStatus} onClick={handleSaveWeekly} disabled={isSaving} />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReviewCard({ icon: Icon, title, value, onChange, placeholder, color }: any) {
  const colors: any = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-4">
        <div className={cn("p-3 rounded-2xl", colors[color])}>
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">{title}</h3>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full bg-gray-50/50 border-none rounded-2xl p-6 text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500/20 transition-all resize-none leading-relaxed text-lg"
      />
    </motion.div>
  );
}

function SaveButton({ status, onClick, disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "px-10 py-4 rounded-2xl font-bold text-lg transition-all flex items-center gap-3 shadow-xl",
        status === 'saved' ? "bg-green-500 text-white" : "bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 active:scale-95 shadow-blue-200"
      )}
    >
      {status === 'saving' ? (
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
      ) : status === 'saved' ? (
        <CheckCircle className="w-6 h-6" />
      ) : (
        <Save className="w-6 h-6" />
      )}
      {status === 'saving' ? '保存中...' : status === 'saved' ? '已保存!' : '保存复盘'}
    </button>
  );
}
