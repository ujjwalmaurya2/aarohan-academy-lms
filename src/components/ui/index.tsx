import React, { useEffect } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  Landmark,
  Newspaper,
  Scale,
  Brain,
  X,
  GraduationCap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AdminClassStatus, Subject, YouTubeVerificationStatus } from '../../types/lms';

export const BrandLogo: React.FC<{
  name?: string;
  subtitle?: string;
  inverted?: boolean;
  compact?: boolean;
}> = ({ name = 'Aarohan Academy', subtitle, inverted = false, compact = false }) => (
  <span className="inline-flex items-center gap-2.5 select-none">
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
        inverted
          ? 'border-white/20 bg-white text-[#172554]'
          : 'border-[#3156D9] bg-[#3156D9] text-white'
      )}
    >
      <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
    </span>
    {!compact && (
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'text-[15px] font-bold tracking-tight',
            inverted ? 'text-white' : 'text-[#172554]'
          )}
        >
          {name}
        </span>
        {subtitle && (
          <span
            className={cn(
              'text-[11px] font-medium',
              inverted ? 'text-white/70' : 'text-[#64748B]'
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    )}
  </span>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'navy';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={cn(
      'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3156D9] disabled:opacity-50',
      size === 'sm' && 'h-8 px-3 text-xs',
      size === 'md' && 'h-10 px-4 text-sm',
      size === 'lg' && 'h-11 px-5 text-sm',
      variant === 'primary' && 'bg-[#3156D9] text-white hover:bg-[#2544B3]',
      variant === 'navy' && 'bg-[#172554] text-white hover:bg-[#0F172A]',
      variant === 'secondary' && 'bg-[#EEF2FF] text-[#3156D9] hover:bg-[#E0E7FF]',
      variant === 'outline' && 'border border-[#E2E8F0] bg-white text-[#172554] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]',
      variant === 'ghost' && 'bg-transparent text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]',
      variant === 'danger' && 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
      className
    )}
    {...props}
  />
);

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]', className)}
    {...props}
  />
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'blue' | 'navy' | 'green' | 'amber' | 'violet' | 'red';
  className?: string;
}> = ({ children, tone = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
      tone === 'neutral' && 'bg-[#F1F5F9] text-[#475569]',
      tone === 'blue' && 'bg-[#EEF2FF] text-[#3156D9]',
      tone === 'navy' && 'bg-[#172554] text-white',
      tone === 'green' && 'bg-[#DCFCE7] text-[#166534]',
      tone === 'amber' && 'bg-[#FEF3C7] text-[#92400E]',
      tone === 'violet' && 'bg-[#F3E8FF] text-[#6B21A8]',
      tone === 'red' && 'bg-[#FEE2E2] text-[#991B1B]',
      className
    )}
  >
    {children}
  </span>
);

export const ClassStatusBadge: React.FC<{ status: AdminClassStatus }> = ({ status }) => {
  switch (status) {
    case 'live':
      return (
        <Badge tone="red">
          <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
          Live now
        </Badge>
      );
    case 'scheduled':
      return <Badge tone="blue">Scheduled</Badge>;
    case 'completed':
      return <Badge tone="green">Completed</Badge>;
    case 'draft':
      return <Badge tone="neutral">Draft</Badge>;
    case 'cancelled':
      return <Badge tone="amber">Cancelled</Badge>;
    case 'unavailable':
      return <Badge tone="red">Unavailable</Badge>;
  }
};

export const VerificationBadge: React.FC<{ status: YouTubeVerificationStatus }> = ({ status }) => {
  switch (status) {
    case 'verified_live':
      return <Badge tone="green">YT Verified Live</Badge>;
    case 'verified_upcoming':
      return <Badge tone="blue">YT Verified Upcoming</Badge>;
    case 'verified_recorded':
      return <Badge tone="violet">YT Verified Video</Badge>;
    case 'verified_unavailable':
      return <Badge tone="red">YT Unavailable</Badge>;
    default:
      return <Badge tone="neutral">Unverified (No API)</Badge>;
  }
};

export const SubjectIcon: React.FC<{ iconKey: Subject['iconKey']; className?: string }> = ({
  iconKey,
  className,
}) => {
  const props = { className: cn('h-5 w-5', className) };
  switch (iconKey) {
    case 'landmark':
      return <Landmark {...props} />;
    case 'scale':
      return <Scale {...props} />;
    case 'calculator':
      return <Calculator {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'flask':
      return <FlaskConical {...props} />;
    case 'brain':
      return <Brain {...props} />;
    case 'newspaper':
      return <Newspaper {...props} />;
    default:
      return <BookOpen {...props} />;
  }
};

export const FieldLabel: React.FC<
  React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }
> = ({ className, children, required, ...props }) => (
  <label
    className={cn('mb-1.5 block text-xs font-semibold text-[#172554]', className)}
    {...props}
  >
    {children}
    {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
  </label>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className,
  ...props
}) => (
  <input
    className={cn(
      'h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3156D9] focus:outline-none focus:ring-2 focus:ring-[#3156D9]/20 disabled:bg-[#F8FAFC]',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className,
  ...props
}) => (
  <select
    className={cn(
      'h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#3156D9] focus:outline-none focus:ring-2 focus:ring-[#3156D9]/20 disabled:bg-[#F8FAFC]',
      className
    )}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className,
  ...props
}) => (
  <textarea
    className={cn(
      'w-full rounded-lg border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3156D9] focus:outline-none focus:ring-2 focus:ring-[#3156D9]/20',
      className
    )}
    {...props}
  />
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
    {icon && (
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3156D9]">
        {icon}
      </div>
    )}
    <h3 className="text-sm font-bold text-[#172554]">{title}</h3>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-[#64748B]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}> = ({ title, description, actions, meta }) => (
  <div className="mb-6 flex flex-col gap-3 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {meta && <div className="mb-1.5 flex flex-wrap items-center gap-2">{meta}</div>}
      <h1 className="text-2xl font-bold tracking-tight text-[#172554]">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-sm text-[#64748B]">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, description, size = 'md', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={cn(
          'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-2xl',
          size === 'md' && 'max-w-lg',
          size === 'lg' && 'max-w-2xl',
          size === 'xl' && 'max-w-4xl'
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#172554]">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172554]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirm', danger = true }) => (
  <Modal open={open} onClose={onClose} title={title} size="md">
    <div className="flex items-start gap-3">
      {danger && (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#DC2626]">
          <AlertTriangle className="h-5 w-5" />
        </div>
      )}
      <p className="text-sm leading-relaxed text-[#475569]">{description}</p>
    </div>
    <div className="mt-6 flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
      <Button variant="outline" onClick={onClose}>
        Cancel
      </Button>
      <Button
        variant={danger ? 'danger' : 'primary'}
        onClick={() => {
          onConfirm();
          onClose();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded-lg bg-[#E2E8F0]', className)} />
);
