import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  Layers,
  Plus,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Badge, Button, Card, ClassStatusBadge, PageHeader } from '../../components/ui';
import { formatDateOnlyIST, formatDateTimeIST, formatRelativeTime } from '../../lib/utils';

export const AdminOverview: React.FC = () => {
  const { user } = useAuth();
  const { db, getAccessibleBatchesForUser, getVisibleLiveClasses, getVisibleMaterials, getVisiblePracticeSets } = useData();

  const isSuperAdmin = user?.role === 'super_admin';
  const batches = getAccessibleBatchesForUser(user);
  const classes = getVisibleLiveClasses(user);
  const materials = getVisibleMaterials(user);
  const dpps = getVisiblePracticeSets(user).filter((s) => s.category === 'dpp');
  const students = db.users.filter((u) => u.role === 'student');
  const liveNowCount = classes.filter((c) => c.adminStatus === 'live').length;
  const upcomingClasses = classes
    .filter((c) => c.adminStatus === 'scheduled')
    .sort((a, b) => a.scheduledStartAt.localeCompare(b.scheduledStartAt));

  return (
    <div className="space-y-6">
      <PageHeader
        title={isSuperAdmin ? 'Institute Overview' : 'Faculty Workspace'}
        description={
          isSuperAdmin
            ? `Manage batches, faculty, YouTube live classes, MCQs, DPPs, PDFs, and announcements for ${db.settings.name}.`
            : 'Showing only the batches, subjects, chapters, and classes explicitly assigned to your faculty account.'
        }
        actions={
          <>
            <Link to="/admin/live-classes?new=1">
              <Button variant="primary" size="sm">
                <Plus className="h-4 w-4" />
                Create live class
              </Button>
            </Link>
            {isSuperAdmin && (
              <Link to="/admin/batches">
                <Button variant="outline" size="sm">
                  Manage batches
                </Button>
              </Link>
            )}
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Total students</span>
            <Users className="h-4 w-4 text-[#3156D9]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554] tabular-nums">{students.length}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Across {batches.length} active batches</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Live right now</span>
            <Radio className="h-4 w-4 text-[#DC2626]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#DC2626] tabular-nums">{liveNowCount}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{upcomingClasses.length} upcoming scheduled</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Published DPPs</span>
            <ClipboardCheck className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554] tabular-nums">
            {dpps.filter((d) => d.isPublished).length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{db.attempts.length} student attempts logged</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Active batches</span>
            <Layers className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554] tabular-nums">{batches.length}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{materials.length} PDF materials stored</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upcoming & Live Classes */}
        <Card className="p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172554]">Live & upcoming schedule</h2>
            <Link to="/admin/live-classes" className="text-xs font-semibold text-[#3156D9] hover:underline">
              Open manager
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[#E2E8F0]">
            {classes.slice(0, 5).map((cls) => {
              const batch = db.batches.find((b) => b.id === cls.batchId);
              return (
                <div key={cls.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ClassStatusBadge status={cls.adminStatus} />
                      <Badge tone="neutral">{batch?.code}</Badge>
                      {!cls.isPublished && <Badge tone="amber">Unpublished</Badge>}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-[#172554]">{cls.title}</p>
                    <p className="text-xs text-[#64748B]">{formatDateTimeIST(cls.scheduledStartAt)} IST</p>
                  </div>
                  <Link to={`/student/classes/${cls.id}`}>
                    <Button size="sm" variant="outline">
                      Preview
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right Side: Recent PDFs + Audit Log */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#172554]">Recent study materials</h2>
              <Link to="/admin/materials" className="text-xs font-semibold text-[#3156D9] hover:underline">
                Manage
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {materials.slice(0, 4).map((mat) => (
                <div key={mat.id} className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#172554]">{mat.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {db.batches.find((b) => b.id === mat.batchId)?.code} · {formatDateOnlyIST(mat.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {isSuperAdmin && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#172554]">
                  <ShieldCheck className="h-4 w-4 text-[#3156D9]" />
                  Recent admin activity
                </h2>
                <span className="text-[11px] text-[#64748B]">Audit log</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {db.auditLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="border-l-2 border-[#3156D9] pl-3">
                    <p className="text-xs font-semibold text-[#172554]">{log.summary}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {log.actorName} · {formatRelativeTime(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {isSuperAdmin && db.inquiries.length > 0 && (
            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#172554]">Public demo inquiries ({db.inquiries.length})</h2>
              <div className="mt-3 space-y-2">
                {db.inquiries.slice(0, 3).map((inq) => (
                  <div key={inq.id} className="rounded-lg border border-[#E2E8F0] p-2.5 text-xs">
                    <p className="font-bold text-[#172554]">{inq.fullName} · {inq.phone}</p>
                    <p className="mt-0.5 text-[#64748B]">{inq.message}</p>
                  </div>
                ))}
              </div>
              <Link to="/" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#3156D9] hover:underline">
                View inquiry form <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
