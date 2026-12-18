'use client';

import React, { useState } from 'react';
import { Box, Eye, Smartphone, Sparkles, Check } from 'lucide-react';

interface ArServicePreviewWidgetProps {
  serviceName?: string;
  arModelUrl?: string;
  onLaunchAr?: () => void;
}

export const ArServicePreviewWidget: React.FC<ArServicePreviewWidgetProps> = ({
  serviceName = 'Custom Living Room Furniture Assembly',
  arModelUrl = 'https://models.ecivres.com/ar/sofa.usdz',
  onLaunchAr,
}) => {
  const [active, setActive] = useState(false);

  const handleLaunch = () => {
    setActive(true);
    onLaunchAr?.();
  };

  return (
    <div className="w-full p-6 rounded-3xl bg-[#141416] border border-[#26282E] text-white space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Box className="w-5 h-5 text-role-accent" />
          <h3 className="text-lg font-bold">Augmented Reality (AR) Preview</h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#E14D2A]/15 text-[#FF8A6B] text-xs font-bold">
          ARKit / ARCore
        </span>
      </div>

      <p className="text-xs text-[#C5C1B8]">
        Simulate how {serviceName} will fit in your space in real time using your smartphone camera before booking!
      </p>

      <div className="p-4 rounded-2xl bg-[#141416] border border-[#26282E] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-[#E14D2A]/15 text-role-accent">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">3D Spatial Model Ready</div>
            <div className="text-[10px] text-muted-foreground">iOS Quick Look USDZ / Android WebXR</div>
          </div>
        </div>

        <button
          onClick={handleLaunch}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141416] hover:bg-role-accent text-white text-xs font-bold transition-all shadow-md"
        >
          <Eye className="w-4 h-4" />
          <span>{active ? 'AR Active' : 'Launch 3D Room View'}</span>
        </button>
      </div>
    </div>
  );
};
