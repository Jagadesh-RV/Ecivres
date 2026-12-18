import React, { useState } from 'react';

export const WhatsAppPreferenceToggle: React.FC = () => {
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="p-4 bg-card border border-border rounded-xl flex items-center justify-between">
      <div>
        <h4 className="font-semibold text-foreground">WhatsApp Booking Alerts</h4>
        <p className="text-xs text-muted-foreground">Receive real-time booking status & provider arrival alerts via WhatsApp.</p>
      </div>
      <button
        onClick={() => setEnabled(!enabled)}
        className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
          enabled ? 'bg-emerald-600 text-white' : 'bg-divider text-text-secondary'
        }`}
      >
        {enabled ? 'Enabled' : 'Disabled'}
      </button>
    </div>
  );
};
