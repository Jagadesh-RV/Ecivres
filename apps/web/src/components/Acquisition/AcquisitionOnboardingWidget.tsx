'use client';

import React from 'react';

interface AcquisitionWidgetProps {
  scorePercent: number;
  utmCampaign?: string;
}

export const AcquisitionOnboardingWidget: React.FC<AcquisitionWidgetProps> = ({ scorePercent, utmCampaign }) => {
  return (
    <div className="p-4 rounded-xl bg-[#141416] border border-[#26282E] text-white shadow-lg">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-role-accent">Account Activation Progress</h3>
        <span className="text-xs font-mono text-emerald-400">{scorePercent}% Complete</span>
      </div>
      <div className="w-full bg-[#1F2127] rounded-full h-2 mb-3">
        <div className="bg-gradient-to-r from-[#E14D2A] to-emerald-400 h-2 rounded-full transition-all duration-300" style={{ width: `${scorePercent}%` }} />
      </div>
      {utmCampaign && (
        <p className="text-xs text-muted-foreground">
          Campaign: <span className="text-[#E5DFD3] font-medium">{utmCampaign}</span>
        </p>
      )}
    </div>
  );
};
