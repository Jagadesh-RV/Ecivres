'use client';

import React from 'react';
import { Sun, Cloud, Zap, Clock, ShieldAlert, Heart, Calendar } from 'lucide-react';

interface QuickAction {
  label: string;
  action: string;
  query?: string;
}

interface CustomerDashboard2Props {
  salutation?: string;
  weatherContext?: string;
  continueBooking?: { id: string; serviceName: string; status: string } | null;
  quickActions?: QuickAction[];
  onActionClick?: (action: QuickAction) => void;
}

export const CustomerDashboard2: React.FC<CustomerDashboard2Props> = ({
  salutation = 'Good morning, Alex!',
  weatherContext = 'Hot outside (32°C) — AC maintenance recommended',
  continueBooking,
  quickActions = [
    { label: '⚡ Emergency AC Repair', action: 'SMART_SEARCH', query: 'Emergency AC repair near me' },
    { label: '🚿 Instant Plumbing', action: 'SMART_SEARCH', query: 'Plumbing today' },
  ],
  onActionClick,
}) => {
  return (
    <div className="w-full space-y-6">
      {/* Dynamic Weather & Greeting Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#141416] via-[#1C1D22] to-[#0F1013] border border-[#E14D2A]/30 p-8 text-white shadow-2xl">
        <div className="relative z-10 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
            <span>{weatherContext}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">{salutation}</h1>
          <p className="text-sm text-[#C5C1B8] max-w-lg">
            What service can we help you get done today? Book trusted professionals in under 60 seconds.
          </p>

          {/* Continue Active Booking Bar */}
          {continueBooking && (
            <div className="mt-4 flex items-center justify-between p-4 rounded-2xl bg-[#E14D2A]/15 border border-[#E14D2A]/40 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-role-accent text-white">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="text-xs text-[#FF8A6B] font-medium">Ongoing Booking</div>
                  <div className="text-sm font-bold">{continueBooking.serviceName}</div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                {continueBooking.status}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* AI Quick Actions Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-role-accent" />
            <span>AI Quick Actions</span>
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickActions.map((qa, index) => (
            <button
              key={index}
              onClick={() => onActionClick?.(qa)}
              className="p-5 rounded-2xl bg-[#141416]/80 border border-[#26282E] hover:border-[#E14D2A]/50 hover:bg-[#1C1D22]/60 text-left transition-all group flex items-center justify-between shadow-lg"
            >
              <span className="text-sm font-semibold text-[#E5DFD3] group-hover:text-role-accent">
                {qa.label}
              </span>
              <ShieldAlert className="w-4 h-4 text-muted-foreground group-hover:text-role-accent" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
