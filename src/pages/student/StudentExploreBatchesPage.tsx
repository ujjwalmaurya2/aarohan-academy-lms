import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  SubjectIcon,
  Textarea,
} from '../../components/ui';
import { BatchBanner } from '../../components/ui/BatchBanner';
import type { Batch } from '../../types/lms';

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const StudentExploreBatchesPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getEnrolledBatchIds, enrollStudent, submitInquiry } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [inquiryNote, setInquiryNote] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');

  const enrolledIds = new Set(user ? getEnrolledBatchIds(user.id) : []);

  const publishedBatches = useMemo(
    () => db.batches.filter((b) => b.isPublished && !b.isArchived),
    [db.batches]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(publishedBatches.map((b) => b.examCategory)))],
    [publishedBatches]
  );

  const filtered = publishedBatches.filter((batch) => {
    const matchesCat = category === 'All' || batch.examCategory === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      batch.name.toLowerCase().includes(q) ||
      batch.examCategory.toLowerCase().includes(q) ||
      batch.code.toLowerCase().includes(q) ||
      batch.description.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleDemoUnlock = (batch: Batch) => {
    if (!user) return;
    enrollStudent(batch.id, user.id, user);
    showToast(
      `Unlocked ${batch.code} in Demo Mode`,
      'success',
      'No real payment was charged. This batch is now available inside My Batches.'
    );
    setSelectedBatch(null);
    navigate(`/student/batches/${batch.id}`);
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch || !user) return;
    if (!inquiryPhone.trim()) {
      showToast('Enter your phone number to submit inquiry', 'error');
      return;
    }
    submitInquiry({
      fullName: user.fullName,
      email: user.email,
      phone: inquiryPhone.trim(),
      targetBatchId: selectedBatch.id,
      message:
        inquiryNote.trim() || `Demo enrollment inquiry for ${selectedBatch.name} (${selectedBatch.feeLabel}).`,
      source: 'course_detail',
    });
    showToast('Inquiry submitted (Demo Mode)', 'success', 'Stored locally for the institute admin panel.');
    setInquiryPhone('');
    setInquiryNote('');
    setSelectedBatch(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explore batches"
        description="Browse all available coaching batches across UPSC, SSC, Banking, and UGC NET / JRF with transparent demo pricing. Batches you enroll in appear inside My Batches."
        meta={
          <Badge tone="amber">
            <Shield className="h-3 w-3" /> Demo pricing — no real payments charged
          </Badge>
        }
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? 'border-[#3156D9] bg-[#3156D9] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#172554]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <Input
            placeholder="Search UPSC, SSC, NET JRF…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Batch Store Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No matching batches found"
          description="Try clearing your search query or switching the exam category filter."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((batch) => {
            const isEnrolled = enrolledIds.has(batch.id) || user?.role === 'super_admin';
            const subjects = db.batchSubjects
              .filter((bs) => bs.batchId === batch.id)
              .map((bs) => db.subjects.find((s) => s.id === bs.subjectId))
              .filter(Boolean);
            const classesCount = db.liveClasses.filter((c) => c.batchId === batch.id && c.isPublished).length;
            const matsCount = db.materials.filter((m) => m.batchId === batch.id && m.isPublished).length;
            const discountPct =
              batch.priceInr && batch.originalPriceInr && batch.originalPriceInr > batch.priceInr
                ? Math.round(((batch.originalPriceInr - batch.priceInr) / batch.originalPriceInr) * 100)
                : 0;

            return (
              <Card key={batch.id} className="group flex flex-col overflow-hidden">
                <BatchBanner
                  batchId={batch.id}
                  examCategory={batch.examCategory}
                  accentColor={batch.accentColor}
                  code={batch.code}
                  aspectClassName="aspect-[16/8.2]"
                />
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                        style={{ backgroundColor: batch.accentColor }}
                      >
                        {batch.code}
                      </span>
                      <Badge tone="neutral">{batch.examCategory}</Badge>
                    </div>
                    {isEnrolled ? (
                      <Badge tone="green">
                        <CheckCircle2 className="h-3 w-3" /> Enrolled
                      </Badge>
                    ) : (
                      discountPct > 0 && <Badge tone="amber">{discountPct}% OFF (Demo)</Badge>
                    )}
                  </div>

                  <h2 className="mt-3.5 text-lg font-bold text-[#172554]">{batch.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                    <Calendar className="h-3.5 w-3.5 text-[#3156D9]" />
                    {batch.scheduleSummary}
                  </p>
                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#475569]">
                    {batch.description}
                  </p>

                  {/* Subject Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {subjects.map((sub) =>
                      sub ? (
                        <Badge key={sub.id} tone="blue">
                          <SubjectIcon iconKey={sub.iconKey} className="h-3 w-3" />
                          {sub.name}
                        </Badge>
                      ) : null
                    )}
                  </div>

                  {/* Pricing & Meta Row */}
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-[#172554] tabular-nums">
                          {batch.priceInr ? formatInr(batch.priceInr) : batch.feeLabel}
                        </span>
                        {batch.originalPriceInr && (
                          <span className="text-xs font-medium text-[#94A3B8] line-through tabular-nums">
                            {formatInr(batch.originalPriceInr)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {batch.validityLabel ?? `Session ${batch.session}`} · {classesCount} classes · {matsCount} PDFs
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedBatch(batch)}>
                        View details
                      </Button>
                      {isEnrolled ? (
                        <Link to={`/student/batches/${batch.id}`}>
                          <Button size="sm" variant="primary">
                            Open in My Batches
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      ) : (
                        <Button size="sm" variant="navy" onClick={() => setSelectedBatch(batch)}>
                          Enroll (Demo)
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Batch Detail & Honest Demo Enrollment Modal */}
      <Modal
        open={Boolean(selectedBatch)}
        onClose={() => setSelectedBatch(null)}
        title={selectedBatch?.name ?? 'Batch details'}
        description={
          selectedBatch
            ? `${selectedBatch.examCategory} · ${selectedBatch.scheduleSummary}`
            : undefined
        }
        size="lg"
      >
        {selectedBatch && (
          <div className="space-y-5">
            <BatchBanner
              batchId={selectedBatch.id}
              examCategory={selectedBatch.examCategory}
              accentColor={selectedBatch.accentColor}
              code={selectedBatch.code}
              aspectClassName="aspect-[16/6.5]"
              className="rounded-xl border border-[#E2E8F0]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-[11px] font-semibold text-[#64748B]">Course fee (Demo pricing)</p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-[#172554] tabular-nums">
                    {selectedBatch.priceInr ? formatInr(selectedBatch.priceInr) : selectedBatch.feeLabel}
                  </span>
                  {selectedBatch.originalPriceInr && (
                    <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                      {formatInr(selectedBatch.originalPriceInr)}
                    </span>
                  )}
                </div>
              </div>
              <Badge tone="amber">{selectedBatch.validityLabel ?? selectedBatch.session}</Badge>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#172554]">What is included inside this batch</h3>
              <ul className="mt-2.5 grid gap-2 text-xs text-[#334155] sm:grid-cols-2">
                {selectedBatch.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {enrolledIds.has(selectedBatch.id) || user?.role === 'super_admin' ? (
              <div className="flex items-center justify-between rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-4">
                <p className="text-xs font-semibold text-[#166534]">
                  You already have access to this batch inside My Batches.
                </p>
                <Link to={`/student/batches/${selectedBatch.id}`} onClick={() => setSelectedBatch(null)}>
                  <Button size="sm" variant="primary">
                    Open batch
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#EEF2FF] bg-[#F8FAFC] p-4">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#3156D9]" />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-[#172554]">
                        Try this batch immediately (Demo Mode — no payment charged)
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                        No live payment gateway is connected in this sales demo. Click below to simulate enrollment locally so this batch moves straight into your <strong>My Batches</strong> tab.
                      </p>
                      <Button
                        size="sm"
                        variant="primary"
                        className="mt-3"
                        onClick={() => handleDemoUnlock(selectedBatch)}
                      >
                        Unlock in Demo Mode
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleInquirySubmit} className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-bold text-[#172554]">Or request admission call-back (Inquiry only)</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel required>Phone number</FieldLabel>
                      <Input
                        required
                        placeholder="+91 98765 00000"
                        value={inquiryPhone}
                        onChange={(e) => setInquiryPhone(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Note (optional)</FieldLabel>
                      <Textarea
                        rows={1}
                        placeholder="Ask about installments or demo class…"
                        value={inquiryNote}
                        onChange={(e) => setInquiryNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setSelectedBatch(null)}>
                      Close
                    </Button>
                    <Button type="submit" variant="navy" size="sm">
                      Submit inquiry
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
