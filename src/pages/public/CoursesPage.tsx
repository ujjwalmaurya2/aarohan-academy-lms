import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Badge, Button, Card, EmptyState, Input, PageHeader, SubjectIcon } from '../../components/ui';
import { BatchBanner } from '../../components/ui/BatchBanner';

export const CoursesPage: React.FC = () => {
  const { db } = useData();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const publishedBatches = useMemo(
    () => db.batches.filter((b) => b.isPublished && !b.isArchived),
    [db.batches]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(publishedBatches.map((b) => b.examCategory)))],
    [publishedBatches]
  );

  const filtered = publishedBatches.filter((batch) => {
    const matchesCat = selectedCategory === 'All' || batch.examCategory === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      batch.name.toLowerCase().includes(q) ||
      batch.description.toLowerCase().includes(q) ||
      batch.code.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Batches & courses"
        description="Explore active demonstration batches. Enrollment is handled via inquiry or demo account switching — no live payments are charged."
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'border-[#3156D9] bg-[#3156D9] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <Input
            placeholder="Search batches…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching batches found"
          description="Try clearing the search query or selecting a different exam category."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((batch) => {
            const subjectLinks = db.batchSubjects
              .filter((bs) => bs.batchId === batch.id)
              .map((bs) => db.subjects.find((s) => s.id === bs.subjectId))
              .filter(Boolean);
            const chaptersCount = db.chapters.filter(
              (ch) => ch.batchId === batch.id && ch.isPublished && !ch.isArchived
            ).length;
            const classesCount = db.liveClasses.filter(
              (c) => c.batchId === batch.id && c.isPublished
            ).length;
            return (
              <Card key={batch.id} className="group flex flex-col overflow-hidden">
                <BatchBanner
                  batchId={batch.id}
                  examCategory={batch.examCategory}
                  accentColor={batch.accentColor}
                  code={batch.code}
                  aspectClassName="aspect-[16/9]"
                />
                <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-md px-2.5 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: batch.accentColor }}
                  >
                    {batch.code}
                  </span>
                  <Badge tone="neutral">{batch.examCategory}</Badge>
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#172554]">{batch.name}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">{batch.description}</p>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5" />
                  {batch.scheduleSummary}
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {subjectLinks.map((sub) =>
                    sub ? (
                      <Badge key={sub.id} tone="blue">
                        <SubjectIcon iconKey={sub.iconKey} className="h-3 w-3" />
                        {sub.name}
                      </Badge>
                    ) : null
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
                  <span>
                    {chaptersCount} published chapters · {classesCount} classes
                  </span>
                  <Link to={`/courses/${batch.id}`}>
                    <Button size="sm" variant="primary">
                      Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
