import React, { useMemo } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Badge, Button, Card, EmptyState, PageHeader } from '../../components/ui';
import { formatDateOnlyIST, formatRelativeTime } from '../../lib/utils';

export const StudentAnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisiblePracticeSets } = useData();

  const myAttempts = useMemo(
    () => (user ? db.attempts.filter((a) => a.studentId === user.id) : []),
    [db.attempts, user]
  );
  const dpps = getVisiblePracticeSets(user).filter((s) => s.category === 'dpp');
  const completedDpps = dpps.filter((d) => myAttempts.some((a) => a.practiceSetId === d.id)).length;

  const avgAccuracy =
    myAttempts.length > 0
      ? Math.round(myAttempts.reduce((acc, a) => acc + a.accuracyPercent, 0) / myAttempts.length)
      : 0;
  const avgScore =
    myAttempts.length > 0
      ? (myAttempts.reduce((acc, a) => acc + a.score, 0) / myAttempts.length).toFixed(2)
      : '0';

  const attemptChart = myAttempts.map((a, idx) => {
    const set = db.practiceSets.find((s) => s.id === a.practiceSetId);
    return {
      name: set?.title.split(':')[0] ?? `Test ${idx + 1}`,
      accuracy: a.accuracyPercent,
    };
  });

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { correct: number; total: number }>();
    for (const att of myAttempts) {
      for (const ans of att.answers) {
        const q = db.questions.find((x) => x.id === ans.questionId);
        if (!q) continue;
        const curr = map.get(q.topicTag) ?? { correct: 0, total: 0 };
        curr.total += 1;
        if (ans.isCorrect) curr.correct += 1;
        map.set(q.topicTag, curr);
      }
    }
    return Array.from(map.entries()).map(([topic, stat]) => ({
      topic,
      accuracy: Math.round((stat.correct / stat.total) * 100),
      total: stat.total,
    }));
  }, [myAttempts, db.questions]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance analytics"
        description="Calculated live from your submitted attempts inside this demo session."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Tests attempted</p>
          <p className="mt-1 text-2xl font-bold text-[#172554] tabular-nums">{myAttempts.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Average score</p>
          <p className="mt-1 text-2xl font-bold text-[#3156D9] tabular-nums">{avgScore}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Overall accuracy</p>
          <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">{avgAccuracy}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">DPP completion</p>
          <p className="mt-1 text-2xl font-bold text-[#F59E0B] tabular-nums">
            {completedDpps}/{dpps.length}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-bold text-[#172554]">Accuracy by attempt (%)</h2>
          {attemptChart.length === 0 ? (
            <p className="mt-6 text-xs text-[#64748B]">Complete a test or DPP to generate your accuracy chart.</p>
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attemptChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="accuracy" name="Accuracy %" fill="#16A34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-bold text-[#172554]">Topic-wise strengths & weak areas</h2>
          {topicBreakdown.length === 0 ? (
            <p className="mt-6 text-xs text-[#64748B]">No topic data recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topicBreakdown.map((item) => (
                <div key={item.topic}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#172554]">{item.topic}</span>
                    <span className="font-bold text-[#475569] tabular-nums">
                      {item.accuracy}% ({item.total} Qs)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.accuracy}%`,
                        backgroundColor:
                          item.accuracy >= 70 ? '#16A34A' : item.accuracy >= 45 ? '#F59E0B' : '#DC2626',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export const StudentAnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisibleAnnouncements, markAnnouncementRead, markAllAnnouncementsRead } = useData();
  const items = getVisibleAnnouncements(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements & notifications"
        description="In-app notices scoped to your enrolled batch. External email and browser push providers are not connected in Demo Mode."
        actions={
          user && items.length > 0 ? (
            <Button size="sm" variant="outline" onClick={() => markAllAnnouncementsRead(user.id)}>
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No announcements"
          description="Batch reminders and schedule changes will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((ann) => {
            const isRead = user ? ann.readByUserIds.includes(user.id) : true;
            return (
              <Card
                key={ann.id}
                className={`p-5 ${!isRead ? 'border-l-4 border-l-[#3156D9] bg-[#EEF2FF]/25' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={ann.category === 'live_class' ? 'red' : ann.category === 'dpp' ? 'amber' : 'blue'}>
                      {ann.category.replace('_', ' ')}
                    </Badge>
                    {ann.isPinned && <Badge tone="navy">Pinned</Badge>}
                    {!isRead && <Badge tone="green">Unread</Badge>}
                  </div>
                  <span className="text-xs text-[#64748B]">{formatRelativeTime(ann.createdAt)}</span>
                </div>
                <h2 className="mt-2.5 text-base font-bold text-[#172554]">{ann.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#475569]">{ann.body}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                  <span>
                    Target:{' '}
                    {ann.batchIds.length === 0
                      ? 'All batches'
                      : ann.batchIds
                          .map((bid) => db.batches.find((b) => b.id === bid)?.code)
                          .filter(Boolean)
                          .join(', ')}
                  </span>
                  {!isRead && user && (
                    <Button size="sm" variant="ghost" onClick={() => markAnnouncementRead(ann.id, user.id)}>
                      Mark as read
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StudentProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { getAccessibleBatchesForUser } = useData();
  const batches = getAccessibleBatchesForUser(user);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader title="Student profile" description="Account overview and active enrollment details." />
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#3156D9] text-xl font-bold text-white">
            {user.avatarInitials}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#172554]">{user.fullName}</h2>
            <p className="text-sm text-[#64748B]">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="blue">{user.enrollmentCode ?? 'DEMO-STUDENT'}</Badge>
              <Badge tone="green">Active</Badge>
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-4 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-[#64748B]">Enrolled batches</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {batches.map((b) => (
                <Badge key={b.id} tone="navy">
                  {b.name}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B]">Joined date</p>
            <p className="mt-1 text-sm font-semibold text-[#172554]">{formatDateOnlyIST(user.joinedAt)}</p>
          </div>
        </div>
      </Card>
    </div>
  );
};
