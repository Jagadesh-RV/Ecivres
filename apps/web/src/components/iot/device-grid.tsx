import React from 'react';

export interface SmartDeviceItem {
  id: string;
  name: string;
  type: string;
  isOnline: boolean;
  batteryPercentage?: number;
  lastSeen: string;
}

interface DeviceGridProps {
  devices: SmartDeviceItem[];
}

export function DeviceGrid({ devices }: DeviceGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      {devices.map((device) => (
        <div key={device.id} className="bg-card dark:bg-[#141416] border border-border dark:border-[#26282E] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-foreground dark:text-white">{device.name}</h4>
            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${device.isOnline ? 'bg-emerald-100 text-[var(--status-success)] dark:bg-emerald-950 dark:text-emerald-200' : 'bg-secondary text-text-secondary dark:bg-[#1F2127] dark:text-muted-foreground'}`}>
              {device.isOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground dark:text-muted-foreground">Type: {device.type}</p>
          {device.batteryPercentage !== undefined && (
            <div className="w-full bg-secondary dark:bg-[#1F2127] rounded-full h-2">
              <div
                className={`h-2 rounded-full ${device.batteryPercentage < 20 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${device.batteryPercentage}%` }}
              />
            </div>
          )}
          <p className="text-xs text-muted-foreground">Last Seen: {device.lastSeen}</p>
        </div>
      ))}
    </div>
  );
}
