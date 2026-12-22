import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_ACCOUNTS } from '../../data/seedData';
import { Badge, BrandLogo, Button, Card, FieldLabel, Input, Select } from '../../components/ui';

export const LoginPage: React.FC = () => {
  const { login, loginAsDemoUser, getHomeRouteForRole } = useAuth();
  const { db } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleHint = searchParams.get('role');

  const [email, setEmail] = useState(
    roleHint === 'super_admin'
      ? 'admin@aarohanacademy.demo'
      : roleHint === 'faculty'
        ? 'ananya@aarohanacademy.demo'
        : 'aarav.batcha@aarohanacademy.demo'
  );
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok || !res.user) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    showToast(`Signed in as ${res.user.fullName}`, 'success', `Role: ${res.user.role.replace('_', ' ')}`);
    navigate(getHomeRouteForRole(res.user.role));
  };

  const handleQuickDemo = (userId: string) => {
    const logged = loginAsDemoUser(userId);
    if (!logged) return;
    showToast(`Entered demo as ${logged.fullName}`, 'info', 'Switch accounts anytime to test batch isolation.');
    navigate(getHomeRouteForRole(logged.role));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#172554]">
            <ArrowLeft className="h-4 w-4" />
            Back to website
          </Link>
          <BrandLogo name={db.settings.name} subtitle="Demo Mode Login" />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 sm:p-8 lg:col-span-5">
            <Badge tone="amber" className="mb-3">
              <Shield className="h-3 w-3" /> Demo Mode active
            </Badge>
            <h1 className="text-2xl font-bold text-[#172554]">Sign in to portal</h1>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Demo password for seeded accounts is <code className="rounded bg-[#F1F5F9] px-1 py-0.5 font-semibold text-[#172554]">demo</code>.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2.5 text-xs font-medium text-[#991B1B]">
                  {error}
                </div>
              )}
              <div>
                <FieldLabel htmlFor="login-email" required>
                  Email address
                </FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="login-password" required>
                    Password
                  </FieldLabel>
                  <Link to="/forgot-password" className="mb-1.5 text-xs font-semibold text-[#3156D9] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" size="lg">
                Sign in
              </Button>
            </form>

            {db.settings.allowStudentSignup && (
              <p className="mt-5 text-center text-xs text-[#64748B]">
                New learner?{' '}
                <Link to="/signup" className="font-semibold text-[#3156D9] hover:underline">
                  Create a demo student account
                </Link>
              </p>
            )}
          </Card>

          <Card className="p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-lg font-bold text-[#172554]">Quick demo role switcher</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Click any seeded persona below to evaluate Super Admin management, Faculty scoping, or strict batch isolation between Batch A, Batch B, and Batch C.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleQuickDemo(acc.id)}
                  className="flex flex-col rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left transition-colors hover:border-[#3156D9] hover:bg-[#EEF2FF]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      tone={
                        acc.role === 'super_admin'
                          ? 'navy'
                          : acc.role === 'faculty'
                            ? 'violet'
                            : 'blue'
                      }
                    >
                      {acc.label}
                    </Badge>
                    <UserCheck className="h-4 w-4 text-[#64748B]" />
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-[#172554]">{acc.name}</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{acc.email}</p>
                  <p className="mt-2 text-xs font-medium text-[#334155]">{acc.batchNote}</p>
                </button>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-white p-3.5 text-xs leading-relaxed text-[#475569]">
              <strong className="text-[#172554]">Security note:</strong> In production, role claims and batch enrollments are enforced by Supabase Auth and PostgreSQL Row Level Security (RLS), never trusted from client state alone.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const { db } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [batchId, setBatchId] = useState(db.batches[0]?.id ?? 'batch-a');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 4) {
      setError('Password must be at least 4 characters in demo mode.');
      return;
    }
    const res = signup({ fullName, email, password, batchId });
    if (!res.ok) {
      setError(res.error ?? 'Could not create account.');
      return;
    }
    showToast('Demo student account created', 'success', 'Stored locally in browser demo mode.');
    navigate('/student');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <BrandLogo name={db.settings.name} subtitle="Demo Student Registration" />
        <h1 className="mt-5 text-xl font-bold text-[#172554]">Create demo student account</h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Creates a local demo profile enrolled in your chosen batch.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2 text-xs text-[#991B1B]">
              {error}
            </div>
          )}
          <div>
            <FieldLabel required>Full name</FieldLabel>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Kavita Nair" />
          </div>
          <div>
            <FieldLabel required>Email</FieldLabel>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kavita@example.demo" />
          </div>
          <div>
            <FieldLabel required>Password</FieldLabel>
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 4 characters" />
          </div>
          <div>
            <FieldLabel required>Assign demo batch</FieldLabel>
            <Select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              {db.batches
                .filter((b) => !b.isArchived)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </Select>
          </div>
          <Button type="submit" className="w-full">
            Create account
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-[#64748B]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#3156D9] hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3156D9] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
        <h1 className="mt-4 text-xl font-bold text-[#172554]">Reset password</h1>
        {submitted ? (
          <div className="mt-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] p-4 text-xs text-[#166534]">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4" />
              Simulated in demo mode
            </div>
            <p className="mt-1.5 leading-relaxed">
              No real email was dispatched because Supabase Auth is not connected. Use password <code>demo</code> on the login screen for seeded accounts.
            </p>
          </div>
        ) : (
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <p className="text-xs text-[#64748B]">
              Enter your account email. When Supabase Auth is configured, a secure reset link will be emailed.
            </p>
            <div>
              <FieldLabel required>Email address</FieldLabel>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@aarohanacademy.demo" />
            </div>
            <Button type="submit" className="w-full">
              Request reset link
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};
