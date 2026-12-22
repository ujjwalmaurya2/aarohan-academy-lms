import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, PlayCircle, Radio } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  Badge,
  Button,
  Card,
  ClassStatusBadge,
  EmptyState,
  PageHeader,
  VerificationBadge,
} from '../../components/ui';
import { formatDateTimeIST } from '../../lib/utils';

export const StudentLiveClassesPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisibleLiveClasses } = useData();
  const [tab, setTab] = useState<'all' | 'live' | 'scheduled' | 'completed'>('all');

  const classes = getVisibleLiveClasses(user);
  const filtered = classes.filter((c) => (tab === 'all' ? true : c.adminStatus === tab));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live classes & recordings"
        description="Attend scheduled YouTube-hosted live classes and replay completed recordings assigned strictly to your batch."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${classes.length})` },
          { key: 'live', label: `Live now (${classes.filter((c) => c.adminStatus === 'live').length})` },
          { key: 'scheduled', label: `Upcoming (${classes.filter((c) => c.adminStatus === 'scheduled').length})` },
          { key: 'completed', label: `Recorded (${classes.filter((c) => c.adminStatus === 'completed').length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
              tab === item.key
                ? 'border-[#3156D9] bg-[#3156D9] text-white'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Radio className="h-5 w-5" />}
          title="No classes in this view"
          description="Try switching tabs to view upcoming scheduled classes or completed recordings."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((cls) => {
            const subject = db.subjects.find((s) => s.id === cls.subjectId);
            const chapter = db.chapters.find((ch) => ch.id === cls.chapterId);
            const faculty = db.users.find((u) => u.id === cls.facultyId);
            return (
              <Card key={cls.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ClassStatusBadge status={cls.adminStatus} />
                    <VerificationBadge status={cls.verifiedStreamStatus} />
                  </div>
                  <Badge tone="neutral">{subject?.name}</Badge>
                </div>
                <h2 className="mt-3 text-base font-bold text-[#172554]">{cls.title}</h2>
                <p className="mt-1 text-xs text-[#64748B]">{chapter?.title}</p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[#475569]">{cls.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
                  <div className="text-[11px] text-[#64748B]">
                    <p className="flex items-center gap-1 font-medium text-[#334155]">
                      <Calendar className="h-3.5 w-3.5 text-[#3156D9]" />
                      {formatDateTimeIST(cls.scheduledStartAt)} IST
                    </p>
                    <p className="mt-0.5">{faculty?.fullName}</p>
                  </div>
                  <Link to={`/student/classes/${cls.id}`}>
                    <Button size="sm" variant={cls.adminStatus === 'live' ? 'danger' : 'primary'}>
                      <PlayCircle className="h-4 w-4" />
                      {cls.adminStatus === 'live' ? 'Join live' : cls.adminStatus === 'completed' ? 'Watch recording' : 'Open class'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
