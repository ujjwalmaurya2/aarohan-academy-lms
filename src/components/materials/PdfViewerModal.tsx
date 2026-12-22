import React from 'react';
import { CheckCircle2, Download, FileText, Lock, ShieldCheck } from 'lucide-react';
import type { StudyMaterial } from '../../types/lms';
import { formatDateOnlyIST, formatFileSize } from '../../lib/utils';
import { Badge, Button, Modal } from '../ui';
import { useToast } from '../../context/ToastContext';

interface PdfViewerModalProps {
  material: StudyMaterial | null;
  onClose: () => void;
  isCompleted?: boolean;
  onToggleComplete?: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  material,
  onClose,
  isCompleted,
  onToggleComplete,
}) => {
  const { showToast } = useToast();

  if (!material) return null;

  const handleDownloadDemo = () => {
    const content = [
      `${material.title}`,
      `File: ${material.fileName}`,
      `Type: ${material.materialType}`,
      `Published: ${formatDateOnlyIST(material.createdAt)}`,
      '',
      '--- DEMO DOCUMENT PREVIEW (Aarohan Academy / iWAAT) ---',
      material.description,
      '',
      ...material.previewSummary,
      '',
      'In production, signed short-lived URLs from private Supabase Storage serve the real PDF binary after authorization checks.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${material.fileName.replace(/\.pdf$/i, '')}-demo-preview.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Demo handout downloaded', 'success', 'In production this serves an authorized private PDF via signed URL.');
  };

  return (
    <Modal
      open={Boolean(material)}
      onClose={onClose}
      title={material.title}
      description={`${material.fileName} · ${formatFileSize(material.fileSizeBytes)} · Updated ${formatDateOnlyIST(material.updatedAt)}`}
      size="lg"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">Demo preview mode</Badge>
          {material.allowDownload ? (
            <Badge tone="green">
              <Download className="h-3 w-3" /> Download allowed
            </Badge>
          ) : (
            <Badge tone="amber">
              <Lock className="h-3 w-3" /> View only
            </Badge>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[#64748B]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
          Batch authorization verified
        </span>
      </div>

      {/* Document sheet preview */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3156D9]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#172554]">Aarohan Academy Study Handout</p>
              <p className="text-[11px] text-[#64748B]">Demo document sheet (not a live Supabase Storage file)</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#64748B] tabular-nums">Page 1 / 1</span>
        </div>

        <h3 className="text-lg font-bold text-[#172554]">{material.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">{material.description}</p>

        <div className="mt-5 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-xs font-bold text-[#172554]">Included summary highlights</p>
          <ul className="space-y-2 text-sm leading-relaxed text-[#334155]">
            {material.previewSummary.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3156D9]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 rounded-lg border border-[#FEF3C7] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
          Storage adapter notice: Connect Supabase Storage credentials in <code>.env</code> to serve authenticated binary PDFs via short-lived signed URLs.
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
        <div className="flex items-center gap-2">
          {onToggleComplete && (
            <Button variant={isCompleted ? 'secondary' : 'outline'} size="sm" onClick={onToggleComplete}>
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? 'Marked completed' : 'Mark as completed'}
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {material.allowDownload && (
            <Button variant="primary" size="sm" onClick={handleDownloadDemo}>
              <Download className="h-4 w-4" />
              Download demo preview
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
