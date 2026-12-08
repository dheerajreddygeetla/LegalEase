import { useMemo } from 'react';

const SkeletonLoader = ({ variant = 'card', count = 3 }) => {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);

  const cardSkeleton = () => (
    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50 animate-pulse space-y-4">
      <div className="h-4 w-3/4 bg-slate-700/50 rounded" />
      <div className="h-4 w-1/2 bg-slate-700/50 rounded mt-2" />
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-3 w-full bg-slate-700/50 rounded" />
        ))}
      </div>
      <div className="h-8 w-32 bg-slate-700/50 rounded mt-4" />
    </div>
  );

  const listSkeleton = () => (
    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 animate-pulse space-y-3">
      <div className="h-5 w-1/4 bg-slate-700/50 rounded" />
      <div className="h-4 w-3/4 bg-slate-700/50 rounded" />
      <div className="h-4 w-1/2 bg-slate-700/50 rounded" />
    </div>
  );

  const chatSkeleton = () => (
    <div className="flex justify-start animate-pulse">
      <div className="bg-slate-800/80 rounded-2xl p-5 rounded-tl-sm border border-slate-700/50 max-w-[85%]">
        <div className="h-4 w-3/4 bg-slate-700/50 rounded" />
        <div className="h-4 w-1/2 bg-slate-700/50 rounded mt-2" />
      </div>
    </div>
  );

  const schemeCardSkeleton = () => (
    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50 animate-pulse space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="h-6 w-3/4 bg-slate-700/50 rounded mb-2" />
          <div className="h-4 w-1/2 bg-slate-700/50 rounded" />
        </div>
        <div className="h-8 w-20 bg-slate-700/50 rounded flex-shrink-0" />
      </div>
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-3 w-full bg-slate-700/50 rounded" />
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <div className="h-8 w-24 bg-slate-700/50 rounded flex-1" />
        <div className="h-8 w-24 bg-slate-700/50 rounded flex-1" />
      </div>
    </div>
  );

  const renderSkeleton = () => {
    switch (variant) {
      case 'card':
        return cardSkeleton();
      case 'list':
        return listSkeleton();
      case 'chat':
        return chatSkeleton();
      case 'schemeCard':
        return schemeCardSkeleton();
      default:
        return cardSkeleton();
    }
  };

  return (
    <div className={`space-y-4 ${variant === 'schemeCard' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : ''}`}>
      {items.map((_, index) => (
        <div key={index}>{renderSkeleton()}</div>
      ))}
    </div>
  );
};

export default SkeletonLoader;