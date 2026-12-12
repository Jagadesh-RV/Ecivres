import React from 'react';

export function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6 p-6">
      <div className="h-8 w-1/3 bg-[#EAE4D7] rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-[#EFECE4] border border-[#E5DFD3] rounded-2xl p-4 space-y-3">
            <div className="h-4 w-1/2 bg-[#DDD6C8] rounded" />
            <div className="h-8 w-1/4 bg-[#DDD6C8] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
