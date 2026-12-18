'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  Users,
  Package,
  Award,
  DollarSign,
  Calendar,
  Sparkles,
  AlertTriangle,
  Plus,
  Shield,
  Clock,
  PieChart,
} from 'lucide-react';

export interface BusinessSuiteData {
  dailyEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  occupancyRate: number;
  revenueForecastNextMonth: number;
  cancellationRate: number;
  aiInsights: string[];
}

interface ProviderBusinessSuiteProps {
  analytics?: BusinessSuiteData;
}

export const ProviderBusinessSuite: React.FC<ProviderBusinessSuiteProps> = ({
  analytics = {
    dailyEarnings: 450,
    weeklyEarnings: 2850,
    monthlyEarnings: 11400,
    occupancyRate: 78,
    revenueForecastNextMonth: 13110,
    cancellationRate: 4.2,
    aiInsights: [
      'Your peak demand occurs around 14:00. Consider opening extra slots.',
      'Great job! Your cancellation rate is low (4.2%).',
    ],
  },
}) => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'staff' | 'inventory' | 'portfolio'>('analytics');

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex items-center justify-between p-6 rounded-3xl bg-[#141416] border border-[#26282E] shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-role-accent">
            <Sparkles className="w-4 h-4 text-role-accent" />
            <span>EcivreS Business Suite</span>
          </div>
          <h2 className="text-2xl font-bold text-white">Enterprise Operations Center</h2>
        </div>

        <div className="flex gap-2 bg-[#141416] p-1.5 rounded-2xl border border-[#26282E]">
          {(['analytics', 'staff', 'inventory', 'portfolio'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                activeTab === tab
                  ? 'bg-[#141416] text-white shadow-md'
                  : 'text-muted-foreground hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#141416] border border-[#26282E] space-y-2">
              <span className="text-xs text-muted-foreground font-medium">Daily Earnings</span>
              <div className="text-2xl font-extrabold text-white">${analytics.dailyEarnings}</div>
              <div className="text-[11px] text-emerald-400 font-semibold">↑ +12% vs yesterday</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#141416] border border-[#26282E] space-y-2">
              <span className="text-xs text-muted-foreground font-medium">Weekly Earnings</span>
              <div className="text-2xl font-extrabold text-white">${analytics.weeklyEarnings}</div>
              <div className="text-[11px] text-emerald-400 font-semibold">↑ +8% vs last week</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#141416] border border-[#26282E] space-y-2">
              <span className="text-xs text-muted-foreground font-medium">Monthly Revenue</span>
              <div className="text-2xl font-extrabold text-white">${analytics.monthlyEarnings}</div>
              <div className="text-[11px] text-muted-foreground">Projected: ${analytics.revenueForecastNextMonth}</div>
            </div>
            <div className="p-5 rounded-2xl bg-[#141416] border border-[#26282E] space-y-2">
              <span className="text-xs text-muted-foreground font-medium">Occupancy Rate</span>
              <div className="text-2xl font-extrabold text-role-accent">{analytics.occupancyRate}%</div>
              <div className="text-[11px] text-muted-foreground">Cancellation: {analytics.cancellationRate}%</div>
            </div>
          </div>

          {/* AI Insights Card */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-[#E14D2A] via-[#1C1D22] to-[#E14D2A] border border-[#E14D2A]/30 space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span>AI Business Insights</span>
            </h3>
            <div className="space-y-2">
              {analytics.aiInsights.map((insight, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#E14D2A]/10 border border-[#E14D2A]/50 text-xs text-[#FF8A6B] font-medium"
                >
                  💡 {insight}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Staff Tab */}
      {activeTab === 'staff' && (
        <div className="p-6 rounded-3xl bg-[#141416] border border-[#26282E] space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Team Members & Schedules</h3>
            <button className="px-4 py-2 rounded-xl bg-[#141416] text-white text-xs font-bold">
              + Add Employee
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Manage employee schedules, shift assignments, and permissions.</p>
        </div>
      )}

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="p-6 rounded-3xl bg-[#141416] border border-[#26282E] space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Equipment & Inventory Control</h3>
            <button className="px-4 py-2 rounded-xl bg-[#141416] text-white text-xs font-bold">
              + Log Supply Item
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Track stock levels, minimum reorder thresholds, and tax write-offs.</p>
        </div>
      )}

      {/* Portfolio Tab */}
      {activeTab === 'portfolio' && (
        <div className="p-6 rounded-3xl bg-[#141416] border border-[#26282E] space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Before/After Gallery & Badges</h3>
            <button className="px-4 py-2 rounded-xl bg-[#141416] text-white text-xs font-bold">
              + Upload Work Showcase
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Showcase high-resolution before/after transformations and verified trade licenses.</p>
        </div>
      )}
    </div>
  );
};
