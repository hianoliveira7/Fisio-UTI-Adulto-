
import React from 'react';
import { ResourceItem, CardTheme } from '../types';

interface Props {
  item: ResourceItem;
  onClick?: (e: React.MouseEvent) => void;
}

const QuickActionCard: React.FC<Props> = ({ item, onClick }) => {
  const theme = item.theme || 'green';

  const getAccentColor = (t: CardTheme | string) => {
    switch (t) {
      case 'pink': return 'text-rose-500 bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800';
      case 'yellow': return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800';
      case 'green': return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800';
      case 'purple': return 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-800';
      case 'blue': return 'text-sky-600 bg-sky-50 dark:bg-sky-900/20 border-sky-100 dark:border-sky-800';
      default: return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800';
    }
  };

  const accentStyles = getAccentColor(theme);

  return (
    <a 
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className="group relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-brand-500/50 transition-all duration-300 ease-out hover:-translate-y-1 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-5">
        <div className={`w-12 h-12 flex items-center justify-center rounded-xl ${accentStyles} text-xl transition-transform duration-300 group-hover:scale-110 border`}>
          <i className={item.icon}></i>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
          <i className="fas fa-arrow-right text-slate-300 dark:text-slate-600"></i>
        </div>
      </div>
      
      <div>
        <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mb-1.5 leading-tight group-hover:text-brand-600 transition-colors">
          {item.title}
        </h3>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {item.description}
        </p>
      </div>

      <div className="absolute right-0 bottom-0 w-24 h-24 bg-brand-500/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
    </a>
  );
};

export default QuickActionCard;
