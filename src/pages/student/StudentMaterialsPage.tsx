import React, { useState } from 'react';
import { Bookmark, CheckCircle2, FileText, Lock, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select } from '../../components/ui';
import { PdfViewerModal } from '../../components/materials/PdfViewerModal';
import { formatDateOnlyIST, formatFileSize } from '../../lib/utils';
import type { StudyMaterial } from '../../types/lms';

export const StudentMaterialsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisibleMaterials, toggleResourceProgress } = useData();
  const [query, setQuery] = useState('');
  const [subjectId, setSubjectId] = useState('All');
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);

  const materials = getVisibleMaterials(user);
  const subjects = Array.from(new Set(materials.map((m) => m.subjectId)));

  const filtered = materials.filter((m) => {
    if (subjectId !== 'All' && m.subjectId !== subjectId) return false;
    const q = query.trim().toLowerCase();
    return (
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.fileName.toLowerCase().includes(q)
    );
  });

  const getProgress = (matId: string) =>
    user
      ? db.progress.find((p) => p.userId === user.id && p.resourceType === 'material' && p.resourceId === matId)
      : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="PDF notes & study materials"
        description="View chapter notes, worksheets, and reference sheets assigned exclusively to your enrolled batch."
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <Input
            placeholder="Search PDFs or filenames…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="sm:w-56"
          aria-label="Filter by subject"
        >
          <option value="All">All subjects</option>
          {subjects.map((sid) => {
            const sub = db.subjects.find((s) => s.id === sid);
            return (
              <option key={sid} value={sid}>
                {sub?.name ?? sid}
              </option>
            );
          })}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No study materials found"
          description="Try clearing your search or check back when faculty publish notes for your batch."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((mat) => {
            const subject = db.subjects.find((s) => s.id === mat.subjectId);
            const chapter = db.chapters.find((c) => c.id === mat.chapterId);
            const prog = getProgress(mat.id);
            return (
              <Card key={mat.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {prog?.completed && <Badge tone="green">Completed</Badge>}
                    {!mat.allowDownload && (
                      <Badge tone="amber">
                        <Lock className="h-3 w-3" /> View only
                      </Badge>
                    )}
                    <button
                      type="button"
                      aria-label={prog?.bookmarked ? 'Remove bookmark' : 'Bookmark material'}
                      onClick={() => {
                        if (!user) return;
                        toggleResourceProgress(user.id, 'material', mat.id, { bookmarked: !prog?.bookmarked });
                      }}
                      className={`rounded-lg p-1.5 ${
                        prog?.bookmarked
                          ? 'bg-[#EEF2FF] text-[#3156D9]'
                          : 'text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#172554]'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={prog?.bookmarked ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
                <h2 className="mt-3 text-sm font-bold text-[#172554]">{mat.title}</h2>
                <p className="mt-0.5 text-[11px] font-medium text-[#3156D9]">
                  {subject?.name} {chapter ? `· ${chapter.title}` : ''}
                </p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[#475569]">{mat.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                  <span className="text-[11px] text-[#64748B]">
                    {formatFileSize(mat.fileSizeBytes)} · {formatDateOnlyIST(mat.createdAt)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (!user) return;
                        toggleResourceProgress(user.id, 'material', mat.id, { completed: !prog?.completed });
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {prog?.completed ? 'Done' : 'Mark read'}
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => setActivePdf(mat)}>
                      Open viewer
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <PdfViewerModal
        material={activePdf}
        onClose={() => setActivePdf(null)}
        isCompleted={Boolean(activePdf && getProgress(activePdf.id)?.completed)}
        onToggleComplete={() => {
          if (!user || !activePdf) return;
          toggleResourceProgress(user.id, 'material', activePdf.id, {
            completed: !getProgress(activePdf.id)?.completed,
          });
        }}
      />
    </div>
  );
};
