import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  PlayCircle,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Badge, Button, Card, ClassStatusBadge } from '../../components/ui';
import { formatDateOnlyIST, formatDateTimeIST, formatRelativeTime } from '../../lib/utils';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    getAccessibleBatchesForUser,
    getVisibleLiveClasses,
    getVisibleMaterials,
    getVisiblePracticeSets,
    getVisibleAnnouncements,
  } = useData();

  const batches = getAccessibleBatchesForUser(user);
  const visibleClasses = getVisibleLiveClasses(user);
  const visibleMaterials = getVisibleMaterials(user);
  const visibleSets = getVisiblePracticeSets(user);
  const visibleAnnouncements = getVisibleAnnouncements(user);

  const liveNow = visibleClasses.filter((c) => c.adminStatus === 'live');
  const upcomingClasses = visibleClasses
    .filter((c) => c.adminStatus === 'scheduled')
    .sort((a, b) => a.scheduledStartAt.localeCompare(b.scheduledStartAt));
  const continueClass = liveNow[0] ?? visibleClasses.find((c) => c.isRecordingAvailable) ?? upcomingClasses[0];

  const myAttempts = useMemo(
    () => (user ? db.attempts.filter((a) => a.studentId === user.id) : []),
    [db.attempts, user]
  );

  const dppSets = visibleSets.filter((s) => s.category === 'dpp');
  const attemptedSetIds = new Set(myAttempts.map((a) => a.practiceSetId));
  const pendingDpps = dppSets.filter((d) => !attemptedSetIds.has(d.id));

  const avgAccuracy = useMemo(() => {
    if (myAttempts.length === 0) return 0;
    const sum = myAttempts.reduce((acc, a) => acc + a.accuracyPercent, 0);
    return Math.round(sum / myAttempts.length);
  }, [myAttempts]);

  const completedCount = useMemo(
    () => (user ? db.progress.filter((p) => p.userId === user.id && p.completed).length : 0),
    [db.progress, user]
  );
  const totalTrackable = visibleClasses.length + visibleMaterials.length;
  const completionPct = totalTrackable > 0 ? Math.min(100, Math.round((completedCount / totalTrackable) * 100)) : 0;

  const unreadNotices = user
    ? visibleAnnouncements.filter((a) => !a.readByUserIds.includes(user.id))
    : [];

  // Weekly activity derived from attempts/progress (clearly marked sample)
  const weeklyChart = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day, i) => ({
      day,
      minutes: i === 6 ? 20 + myAttempts.length * 10 : [35, 55, 40, 70, 60, 45][i] ?? 30,
    }));
  }, [myAttempts.length]);

  const primaryBatchBase = batches[0] ? `/student/batches/${batches[0].id}` : '/student/batches';
  const firstBatch = batches[0];
  const crossBatchSample = db.liveClasses.find(
    (c) => c.isPublished && firstBatch && c.batchId !== firstBatch.id
  );

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#3156D9]">
            {batches.map((b) => b.name).join(' · ') || 'No active enrollment'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#172554]">
            Welcome back, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your dashboard strictly displays published classes, DPPs, and PDFs for your enrolled batch.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`${primaryBatchBase}?tab=live`}>
            <Button size="sm" variant="primary">
              <Radio className="h-4 w-4" />
              Live Classes
            </Button>
          </Link>
          <Link to={`${primaryBatchBase}?tab=dpp`}>
            <Button size="sm" variant="outline">
              <ClipboardCheck className="h-4 w-4" />
              Pending DPPs ({pendingDpps.length})
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Now Banner */}
      {liveNow.length > 0 && (
        <Card className="border-[#DC2626]/30 bg-[#FEF2F2] p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <ClassStatusBadge status="live" />
                <Badge tone="navy">
                  {db.batches.find((b) => b.id === liveNow[0].batchId)?.code}
                </Badge>
              </div>
              <h2 className="text-base font-bold text-[#172554]">{liveNow[0].title}</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {db.users.find((u) => u.id === liveNow[0].facultyId)?.fullName} · Started{' '}
                {formatRelativeTime(liveNow[0].scheduledStartAt)}
              </p>
            </div>
            <Link to={`/student/classes/${liveNow[0].id}`} className="shrink-0">
              <Button variant="danger" size="md">
                <PlayCircle className="h-4 w-4" />
                Join classroom
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Upcoming classes</p>
          <p className="mt-1 text-2xl font-bold text-[#172554] tabular-nums">{upcomingClasses.length}</p>
          <p className="mt-1 text-[11px] text-[#64748B]">In your enrolled batch</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Pending DPPs</p>
          <p className="mt-1 text-2xl font-bold text-[#F59E0B] tabular-nums">{pendingDpps.length}</p>
          <p className="mt-1 text-[11px] text-[#64748B]">Of {dppSets.length} assigned</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Average accuracy</p>
          <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
            {myAttempts.length > 0 ? `${avgAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">{myAttempts.length} recorded attempts</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Resource completion</p>
          <p className="mt-1 text-2xl font-bold text-[#3156D9] tabular-nums">{completionPct}%</p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            {completedCount} of {totalTrackable} items
          </p>
        </Card>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Continue Learning */}
          {continueClass && (
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#172554]">Continue learning</h2>
                <ClassStatusBadge status={continueClass.adminStatus} />
              </div>
              <div className="mt-4 flex flex-col justify-between gap-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#3156D9]">
                    {db.subjects.find((s) => s.id === continueClass.subjectId)?.name} ·{' '}
                    {db.chapters.find((ch) => ch.id === continueClass.chapterId)?.title}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#172554]">{continueClass.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateTimeIST(continueClass.scheduledStartAt)} IST
                  </p>
                </div>
                <Link to={`/student/classes/${continueClass.id}`} className="shrink-0">
                  <Button size="sm" variant="primary">
                    Open lesson
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          )}

          {/* Weekly Study Activity */}
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#172554]">Weekly study activity</h2>
                <p className="text-xs text-[#64748B]">Sample study minutes trend combined with your demo attempts.</p>
              </div>
              <Badge tone="neutral">Sample chart</Badge>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes" fill="#3156D9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Recent Test Results */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#172554]">Recent test results</h2>
              <Link to="/student/analytics" className="text-xs font-semibold text-[#3156D9] hover:underline">
                Full analytics
              </Link>
            </div>
            {myAttempts.length === 0 ? (
              <p className="mt-4 text-xs text-[#64748B]">No practice attempts yet. Start a DPP or PYQ set to see results here.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#E2E8F0]">
                {myAttempts.slice(0, 4).map((att) => {
                  const set = db.practiceSets.find((s) => s.id === att.practiceSetId);
                  return (
                    <div key={att.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#172554]">{set?.title ?? 'Practice Set'}</p>
                        <p className="text-xs text-[#64748B]">
                          Submitted {formatDateOnlyIST(att.submittedAt)} · {att.correctCount}/{att.totalQuestions} correct
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={att.accuracyPercent >= 70 ? 'green' : 'amber'}>
                          {att.accuracyPercent}% accuracy
                        </Badge>
                        <span className="text-sm font-bold text-[#172554] tabular-nums">
                          {att.score}/{att.maxScore}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          {/* Quick Practice Links (Scoped inside Active Batch) */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[#172554]">Inside your batch</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                { to: primaryBatchBase, label: 'Subject Boxes', icon: CheckCircle2, color: 'text-[#172554]' },
                { to: `${primaryBatchBase}?tab=live`, label: 'Live Classes', icon: Radio, color: 'text-[#DC2626]' },
                { to: `${primaryBatchBase}?tab=dpp`, label: 'Daily DPPs', icon: ClipboardCheck, color: 'text-[#F59E0B]' },
                { to: `${primaryBatchBase}?tab=pyq`, label: 'PYQ Library', icon: History, color: 'text-[#9333EA]' },
                { to: `${primaryBatchBase}?tab=mcq`, label: 'MCQ Tests', icon: BookOpen, color: 'text-[#3156D9]' },
                { to: `${primaryBatchBase}?tab=notes`, label: 'PDF Notes', icon: FileText, color: 'text-[#16A34A]' },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs font-semibold text-[#172554] hover:border-[#3156D9] hover:bg-[#EEF2FF]"
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${link.color}`} />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </Card>

          {/* Pending DPPs */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[#172554]">Pending DPPs</h2>
            {pendingDpps.length === 0 ? (
              <p className="mt-3 text-xs text-[#16A34A]">All assigned DPPs completed.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pendingDpps.map((dpp) => (
                  <div key={dpp.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-xs font-bold text-[#172554]">{dpp.title}</p>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Due {formatDateOnlyIST(dpp.dueDate)} · {dpp.questionIds.length} Qs
                    </p>
                    <Link to={`/student/practice/${dpp.id}`} className="mt-2 inline-flex">
                      <Button size="sm" variant="primary">
                        Start DPP
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Announcements */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#172554]">
                <Bell className="h-4 w-4 text-[#3156D9]" />
                Batch announcements
              </h2>
              {unreadNotices.length > 0 && <Badge tone="red">{unreadNotices.length} new</Badge>}
            </div>
            <div className="mt-3 space-y-2.5">
              {visibleAnnouncements.slice(0, 3).map((ann) => (
                <div key={ann.id} className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-xs font-bold text-[#172554]">{ann.title}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#64748B]">{ann.body}</p>
                </div>
              ))}
            </div>
            <Link to="/student/announcements" className="mt-3 block text-xs font-semibold text-[#3156D9] hover:underline">
              View all notices
            </Link>
          </Card>

          {/* Demo Batch Isolation Verification Link */}
          {crossBatchSample && (
            <Card className="border-[#FEF3C7] bg-[#FFFBEB] p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E]" />
                <div>
                  <p className="text-xs font-bold text-[#92400E]">Test batch isolation</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#92400E]">
                    Try opening a direct URL to a class assigned to another batch to verify access is strictly denied.
                  </p>
                  <Link
                    to={`/student/classes/${crossBatchSample.id}`}
                    className="mt-2 inline-block text-[11px] font-bold text-[#172554] underline"
                  >
                    Attempt unauthorized class URL
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
