import React from 'react';
import { User } from 'firebase/auth';
import TodoSection from './TodoSection';
import { LayoutDashboard } from 'lucide-react';

interface DashboardViewProps {
  user: User;
}

export default function DashboardView({ user }: DashboardViewProps) {
  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <LayoutDashboard className="w-8 h-8 text-blue-600" />
          完整看板
        </h2>
        <p className="text-gray-500 mt-1">同时查看您的每日、每周和每月计划。</p>
      </header>

      <div className="space-y-10">
        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <TodoSection type="daily" user={user} isCompact />
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <TodoSection type="weekly" user={user} isCompact />
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <TodoSection type="monthly" user={user} isCompact />
        </div>
      </div>
    </div>
  );
}
