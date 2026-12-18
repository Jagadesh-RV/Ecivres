import React from 'react';

interface DocumentPreviewViewerProps {
  documentType: string;
  extractedText: string;
  confidence: number;
}

export const DocumentPreviewViewer: React.FC<DocumentPreviewViewerProps> = ({
  documentType,
  extractedText,
  confidence,
}) => {
  return (
    <div className="p-4 bg-[#141416] text-white rounded-xl space-y-3 font-mono">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>OCR Intelligence Extractor ({documentType})</span>
        <span className="text-emerald-400">Confidence: {(confidence * 100).toFixed(0)}%</span>
      </div>
      <div className="p-3 bg-[#1F2127] rounded-lg text-xs overflow-x-auto text-[#E5DFD3]">
        {extractedText || 'No extracted metadata parsed yet...'}
      </div>
    </div>
  );
};
