import React from 'react';

interface ProviderVerificationStatusWidgetProps {
  hasAadhaar: boolean;
  hasPan: boolean;
  hasGst: boolean;
  status: string;
}

export const ProviderVerificationStatusWidget: React.FC<ProviderVerificationStatusWidgetProps> = ({
  hasAadhaar,
  hasPan,
  hasGst,
  status,
}) => {
  return (
    <div className="p-6 bg-card border border-border rounded-xl space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Indian Compliance Verification</h3>
        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${status === 'VERIFIED' ? 'bg-emerald-100 text-[var(--status-success)]' : 'bg-amber-100 text-[var(--status-warning)]'}`}>
          {status}
        </span>
      </div>
      <div className="space-y-2 text-sm text-text-secondary">
        <div className="flex justify-between"><span>Aadhaar Identification:</span><span className="font-medium">{hasAadhaar ? 'Verified' : 'Pending'}</span></div>
        <div className="flex justify-between"><span>PAN Card:</span><span className="font-medium">{hasPan ? 'Verified' : 'Pending'}</span></div>
        <div className="flex justify-between"><span>GSTIN Tax Filing:</span><span className="font-medium">{hasGst ? 'Verified' : 'Pending'}</span></div>
      </div>
    </div>
  );
};
