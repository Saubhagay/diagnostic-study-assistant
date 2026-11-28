import React from 'react';
import { 
  GraduationCap, 
  BarChart3, 
  CheckSquare, 
  Calendar, 
  FolderOpen, 
  TrendingUp, 
  MessageSquare, 
  LogOut, 
  Clock,
  BookOpen
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, user, onLogout, onOpenChat }) {
  const navTabs = [
    { id: 'gap-report', label: 'Gap Diagnosis', icon: BarChart3, badge: 'Core' },
    { id: 'quiz', label: 'Diagnostic Quiz', icon: CheckSquare },
    { id: 'revision-plan', label: 'Revision Timetable', icon: Calendar },
    { id: 'upload', label: 'Course Materials', icon: FolderOpen },
    { id: 'dashboard', label: 'Progress History', icon: TrendingUp },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand & Course */}
          <div className="flex items-center space-x-3 xl:space-x-6 min-w-0">
            <div 
              className="flex items-center space-x-2.5 cursor-pointer py-1 flex-shrink-0"
              onClick={() => setActiveTab('gap-report')}
            >
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-gray-900 text-base tracking-tight">GapFinder</span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200 hidden sm:inline-block">
                    Diagnostic
                  </span>
                </div>
                <div className="text-xs text-gray-500 hidden md:block truncate max-w-[180px] xl:max-w-none">
                  ENGR 210 • Physics for Engineers
                </div>
              </div>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden md:flex items-center space-x-1 pl-3 xl:pl-5 border-l border-gray-200 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-1">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-1.5 px-2.5 xl:px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 ml-1 hidden lg:inline">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center space-x-2.5 sm:space-x-3 flex-shrink-0">
            {/* Ask Grounded Tutor Button */}
            <button
              onClick={onOpenChat}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-2xs whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>Ask Tutor</span>
            </button>

            {/* Student Profile & Countdown */}
            {user && (
              <div className="flex items-center space-x-2 sm:space-x-3 pl-2 sm:pl-3 border-l border-gray-200">
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-xs font-semibold text-gray-800">{user.full_name}</span>
                  <span className="text-[11px] font-mono text-gray-500 flex items-center justify-end">
                    <Clock className="w-3 h-3 mr-1 text-amber-600" />
                    <span className="text-amber-700 font-semibold">{user.days_to_exam}d to exam</span>
                    <span className="mx-1">•</span>
                    <span>{user.daily_study_hours}h/d</span>
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold flex items-center justify-center font-mono flex-shrink-0">
                  AM
                </div>
                <button
                  onClick={onLogout}
                  title="Sign out"
                  className="p-1.5 text-gray-400 hover:text-rose-600 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-gray-200 text-xs">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center py-1 px-2 font-medium ${
                  isActive ? 'text-blue-600 font-bold' : 'text-gray-500'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
