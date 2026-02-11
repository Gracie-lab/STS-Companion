import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home, BookOpen, PenTool, BarChart3 } from 'lucide-react';

export default function BottomTabBar({ user }) {
  const location = useLocation();

  const studyUrl = user?.current_lesson_id
    ? createPageUrl(`Study?lesson=${user.current_lesson_id}`)
    : createPageUrl("Study");

  const navigationItems = [
    { title: "Dashboard", url: createPageUrl("Dashboard"), icon: Home },
    { title: "Lesson", url: studyUrl, icon: BookOpen },
    { title: "Notes", url: createPageUrl("Notes"), icon: PenTool },
    { title: "Progress", url: createPageUrl("Progress"), icon: BarChart3 },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-lg border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] flex justify-around items-center z-40 lg:hidden">
      {navigationItems.map(item => {
        // For the "Lesson" tab, we need a slightly more complex check for active state
        const isActive = item.title === 'Lesson'
          ? location.pathname.startsWith(createPageUrl("Study"))
          : location.pathname === item.url;

        return (
          <Link
            key={item.title}
            to={item.url}
            className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
              isActive ? 'text-blue-600' : 'text-slate-500 hover:text-blue-500'
            }`}
          >
            <item.icon className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}