import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface BatchBannerProps {
  batchId?: string;
  examCategory?: string;
  accentColor: string;
  code: string;
  aspectClassName?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Colorful, charming, genuinely animated cartoon SVG illustrations
 * matched to each coaching batch's name, exam focus, and solid brand palette.
 * Strictly zero gradients — crisp solid flat-2.5D vector style.
 */

const UpscIllustration: React.FC = () => (
  <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
    {/* Solid Royal Blue Canvas + Soft Sky Shapes */}
    <rect width="400" height="220" fill="#3156D9" />
    <circle cx="52" cy="48" r="34" fill="#3B62EB" />
    <circle cx="350" cy="42" r="42" fill="#2747BA" />
    <rect x="0" y="176" width="400" height="44" fill="#172554" />
    {/* Soft cartoon clouds */}
    <motion.g
      animate={{ x: [0, 8, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="28" y="34" width="54" height="16" rx="8" fill="#60A5FA" />
      <circle cx="48" cy="34" r="10" fill="#60A5FA" />
      <circle cx="64" cy="32" r="8" fill="#60A5FA" />
    </motion.g>
    <motion.g
      animate={{ x: [0, -7, 0] }}
      transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="302" y="28" width="58" height="15" rx="7.5" fill="#93C5FD" />
      <circle cx="322" cy="28" r="9" fill="#93C5FD" />
      <circle cx="338" cy="26" r="11" fill="#93C5FD" />
    </motion.g>

    {/* Stylized Indian Parliament / Classical Heritage Dome */}
    <g transform="translate(115, 58)">
      {/* Flag */}
      <line x1="85" y1="-10" x2="85" y2="16" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <motion.g
        animate={{ rotate: [-4, 5, -4] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '85px', originY: '-6px' }}
      >
        <rect x="86" y="-10" width="22" height="5" fill="#F59E0B" />
        <rect x="86" y="-5" width="22" height="5" fill="#FFFFFF" />
        <rect x="86" y="0" width="22" height="5" fill="#16A34A" />
      </motion.g>
      {/* Dome */}
      <path d="M40,56 A45,42 0 0,1 130,56 Z" fill="#F8FAFC" />
      <rect x="32" y="54" width="106" height="10" rx="3" fill="#F59E0B" />
      {/* Pillars */}
      <rect x="18" y="64" width="134" height="54" rx="4" fill="#FFFFFF" />
      <rect x="30" y="72" width="12" height="46" rx="2" fill="#E2E8F0" />
      <rect x="54" y="72" width="12" height="46" rx="2" fill="#E2E8F0" />
      <rect x="78" y="72" width="14" height="46" rx="2" fill="#172554" />
      <rect x="104" y="72" width="12" height="46" rx="2" fill="#E2E8F0" />
      <rect x="128" y="72" width="12" height="46" rx="2" fill="#E2E8F0" />
      {/* Door arch */}
      <path d="M77,118 L77,94 A8,8 0 0,1 93,94 L93,118 Z" fill="#3156D9" />
      {/* Steps */}
      <rect x="8" y="114" width="154" height="8" rx="2" fill="#CBD5E1" />
    </g>

    {/* Left: Floating Cartoon Stack of Books */}
    <motion.g
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="30" y="138" width="76" height="18" rx="4" fill="#F59E0B" stroke="#172554" strokeWidth="2.5" />
      <rect x="36" y="142" width="60" height="4" rx="2" fill="#FEF3C7" />
      <rect x="36" y="122" width="66" height="17" rx="4" fill="#16A34A" stroke="#172554" strokeWidth="2.5" />
      <rect x="42" y="126" width="50" height="4" rx="2" fill="#DCFCE7" />
      <rect x="44" y="106" width="56" height="17" rx="4" fill="#FFFFFF" stroke="#172554" strokeWidth="2.5" />
      <rect x="50" y="111" width="38" height="3.5" rx="1.5" fill="#3156D9" />
    </motion.g>

    {/* Right: Animated Globe */}
    <motion.g
      animate={{ y: [0, -5, 0], rotate: [-2, 3, -2] }}
      transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      style={{ originX: '332px', originY: '132px' }}
    >
      {/* Stand */}
      <path d="M312,168 L352,168 L344,178 L320,178 Z" fill="#F59E0B" stroke="#172554" strokeWidth="2.5" />
      <rect x="329" y="156" width="6" height="14" fill="#172554" />
      {/* Sphere */}
      <circle cx="332" cy="126" r="28" fill="#60A5FA" stroke="#172554" strokeWidth="2.5" />
      <path d="M314,116 Q326,108 336,118 Q340,130 326,136 Q314,132 314,116 Z" fill="#16A34A" />
      <path d="M342,108 Q352,114 352,126 Q344,130 340,120 Z" fill="#16A34A" />
      <circle cx="322" cy="112" r="4" fill="#BFDBFE" />
    </motion.g>

    {/* Floating Golden Star & Compass Dot */}
    <motion.circle
      cx="96"
      cy="74"
      r="6"
      fill="#F59E0B"
      stroke="#172554"
      strokeWidth="2"
      animate={{ scale: [1, 1.25, 1] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.circle
      cx="296"
      cy="76"
      r="5"
      fill="#DCFCE7"
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    />
    {/* Desk ribbon */}
    <rect x="115" y="188" width="170" height="16" rx="8" fill="#2544B3" />
    <rect x="148" y="193" width="104" height="6" rx="3" fill="#F59E0B" />
  </svg>
);

const SscIllustration: React.FC = () => (
  <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
    {/* Warm Amber Canvas */}
    <rect width="400" height="220" fill="#F59E0B" />
    <circle cx="62" cy="44" r="38" fill="#FBBF24" />
    <circle cx="348" cy="52" r="44" fill="#D97706" />
    <rect x="0" y="176" width="400" height="44" fill="#172554" />

    {/* Floating Playful Triangle Set-Square */}
    <motion.g
      animate={{ y: [0, -7, 0], rotate: [-6, 2, -6] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      style={{ originX: '76px', originY: '122px' }}
    >
      <polygon points="36,162 114,162 36,80" fill="#3156D9" stroke="#172554" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,148 82,148 50,114" fill="#F59E0B" stroke="#172554" strokeWidth="2.5" strokeLinejoin="round" />
    </motion.g>

    {/* Centerpiece Cartoon Calculator */}
    <motion.g
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="146" y="34" width="108" height="142" rx="16" fill="#172554" />
      <rect x="150" y="38" width="100" height="134" rx="13" fill="#FFFFFF" />
      {/* Screen */}
      <rect x="162" y="50" width="76" height="32" rx="7" fill="#DCFCE7" stroke="#172554" strokeWidth="2.5" />
      <text x="230" y="72" textAnchor="end" fill="#166534" fontSize="18" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        100%
      </text>
      {/* Keypad buttons */}
      <rect x="162" y="92" width="21" height="18" rx="5" fill="#3156D9" />
      <rect x="189" y="92" width="21" height="18" rx="5" fill="#E2E8F0" />
      <rect x="216" y="92" width="22" height="18" rx="5" fill="#F59E0B" />
      <rect x="162" y="116" width="21" height="18" rx="5" fill="#E2E8F0" />
      <rect x="189" y="116" width="21" height="18" rx="5" fill="#E2E8F0" />
      <rect x="216" y="116" width="22" height="18" rx="5" fill="#16A34A" />
      <rect x="162" y="140" width="48" height="18" rx="5" fill="#9333EA" />
      <rect x="216" y="140" width="22" height="18" rx="5" fill="#DC2626" />
    </motion.g>

    {/* Right: Animated Speed-Drill Stopwatch */}
    <motion.g
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
    >
      <rect x="308" y="88" width="20" height="8" rx="3" fill="#172554" />
      <circle cx="318" cy="132" r="34" fill="#FFFFFF" stroke="#172554" strokeWidth="3.5" />
      <circle cx="318" cy="132" r="26" fill="#EEF2FF" />
      {/* Rotating hand */}
      <motion.line
        x1="318"
        y1="132"
        x2="318"
        y2="112"
        stroke="#DC2626"
        strokeWidth="3.5"
        strokeLinecap="round"
        animate={{ rotate: 360 }}
        transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
        style={{ originX: '318px', originY: '132px' }}
      />
      <circle cx="318" cy="132" r="4" fill="#172554" />
    </motion.g>

    {/* Floating Math Badges */}
    <motion.g
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    >
      <circle cx="98" cy="58" r="17" fill="#16A34A" stroke="#172554" strokeWidth="2.5" />
      <text x="98" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        π
      </text>
    </motion.g>
    <motion.g
      animate={{ y: [0, 5, 0] }}
      transition={{ duration: 3.3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <circle cx="316" cy="54" r="16" fill="#9333EA" stroke="#172554" strokeWidth="2.5" />
      <text x="316" y="60" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        ÷
      </text>
    </motion.g>
    <rect x="115" y="188" width="170" height="16" rx="8" fill="#2544B3" />
    <rect x="148" y="193" width="104" height="6" rx="3" fill="#F59E0B" />
  </svg>
);

const BankingIllustration: React.FC = () => (
  <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
    {/* Fresh Green Canvas */}
    <rect width="400" height="220" fill="#16A34A" />
    <circle cx="58" cy="48" r="38" fill="#22C55E" />
    <circle cx="348" cy="44" r="42" fill="#15803D" />
    <rect x="0" y="176" width="400" height="44" fill="#172554" />

    {/* Rising Animated Growth Chart */}
    <g transform="translate(262, 74)">
      <rect x="0" y="0" width="104" height="98" rx="12" fill="#FFFFFF" stroke="#172554" strokeWidth="3" />
      <line x1="12" y1="84" x2="94" y2="84" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      <motion.rect
        x="16"
        y="52"
        width="14"
        height="32"
        rx="3"
        fill="#3156D9"
        style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}
        animate={{ scaleY: [0.68, 1, 0.68] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.rect
        x="37"
        y="38"
        width="14"
        height="46"
        rx="3"
        fill="#F59E0B"
        style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}
        animate={{ scaleY: [0.76, 1, 0.76] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
      />
      <motion.rect
        x="58"
        y="24"
        width="14"
        height="60"
        rx="3"
        fill="#16A34A"
        style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}
        animate={{ scaleY: [0.8, 1, 0.8] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      />
      <motion.rect
        x="79"
        y="14"
        width="12"
        height="70"
        rx="3"
        fill="#9333EA"
        style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}
        animate={{ scaleY: [0.82, 1, 0.82] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
      />
    </g>

    {/* Center-Left Cartoon Bank Building */}
    <g transform="translate(88, 52)">
      {/* Roof Triangle */}
      <polygon points="75,0 0,40 150,40" fill="#FFFFFF" stroke="#172554" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="75" cy="24" r="9" fill="#F59E0B" stroke="#172554" strokeWidth="2" />
      {/* Body */}
      <rect x="12" y="40" width="126" height="72" fill="#F8FAFC" stroke="#172554" strokeWidth="3" />
      {/* Columns */}
      <rect x="26" y="48" width="16" height="58" rx="3" fill="#3156D9" />
      <rect x="54" y="48" width="16" height="58" rx="3" fill="#3156D9" />
      <rect x="82" y="48" width="16" height="58" rx="3" fill="#3156D9" />
      <rect x="110" y="48" width="16" height="58" rx="3" fill="#3156D9" />
      {/* Base steps */}
      <rect x="0" y="108" width="150" height="16" rx="4" fill="#CBD5E1" stroke="#172554" strokeWidth="3" />
    </g>

    {/* Floating Bouncing Rupee Coins */}
    <motion.g
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 2.7, repeat: Infinity, ease: 'easeInOut' }}
    >
      <circle cx="54" cy="112" r="22" fill="#F59E0B" stroke="#172554" strokeWidth="3" />
      <circle cx="54" cy="112" r="15" fill="#FBBF24" />
      <text x="54" y="119" textAnchor="middle" fill="#172554" fontSize="20" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        ₹
      </text>
    </motion.g>
    <motion.g
      animate={{ y: [0, -7, 0] }}
      transition={{ duration: 3.3, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
    >
      <circle cx="236" cy="52" r="15" fill="#FBBF24" stroke="#172554" strokeWidth="2.5" />
      <text x="236" y="57" textAnchor="middle" fill="#172554" fontSize="14" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        ₹
      </text>
    </motion.g>

    <rect x="115" y="188" width="170" height="16" rx="8" fill="#166534" />
    <rect x="148" y="193" width="104" height="6" rx="3" fill="#F59E0B" />
  </svg>
);

const NetJrfIllustration: React.FC = () => (
  <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
    {/* Vibrant Violet Canvas */}
    <rect width="400" height="220" fill="#9333EA" />
    <circle cx="64" cy="48" r="38" fill="#A855F7" />
    <circle cx="342" cy="46" r="44" fill="#7E22CE" />
    <rect x="0" y="176" width="400" height="44" fill="#172554" />

    {/* Center: Glowing Pulsing Idea Lightbulb */}
    <motion.g
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.circle
        cx="200"
        cy="66"
        r="34"
        fill="#A855F7"
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <circle cx="200" cy="64" r="24" fill="#F59E0B" stroke="#172554" strokeWidth="3" />
      <rect x="190" y="84" width="20" height="14" rx="4" fill="#FFFFFF" stroke="#172554" strokeWidth="2.5" />
      <path d="M193,66 L200,56 L207,66" fill="none" stroke="#172554" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </motion.g>

    {/* Bobbing Graduation Cap on Research Books */}
    <motion.g
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Stack of Books */}
      <rect x="128" y="142" width="144" height="20" rx="5" fill="#3156D9" stroke="#172554" strokeWidth="3" />
      <rect x="140" y="122" width="120" height="20" rx="5" fill="#16A34A" stroke="#172554" strokeWidth="3" />
      <rect x="150" y="102" width="100" height="20" rx="5" fill="#FFFFFF" stroke="#172554" strokeWidth="3" />
      <rect x="160" y="109" width="60" height="5" rx="2.5" fill="#9333EA" />
    </motion.g>

    {/* Left: Research Checklist Clipboard */}
    <motion.g
      animate={{ rotate: [-3, 2, -3] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      style={{ originX: '72px', originY: '132px' }}
    >
      <rect x="36" y="78" width="70" height="86" rx="10" fill="#FFFFFF" stroke="#172554" strokeWidth="3" />
      <rect x="55" y="70" width="32" height="14" rx="4" fill="#F59E0B" stroke="#172554" strokeWidth="2.5" />
      <rect x="48" y="96" width="12" height="12" rx="3" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
      <rect x="66" y="99" width="28" height="6" rx="3" fill="#CBD5E1" />
      <rect x="48" y="118" width="12" height="12" rx="3" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
      <rect x="66" y="121" width="28" height="6" rx="3" fill="#CBD5E1" />
      <rect x="48" y="140" width="12" height="12" rx="3" fill="#EEF2FF" stroke="#3156D9" strokeWidth="2" />
      <rect x="66" y="143" width="22" height="6" rx="3" fill="#CBD5E1" />
    </motion.g>

    {/* Right: Animated Magnifying Glass */}
    <motion.g
      animate={{ y: [0, -7, 0], rotate: [0, 8, 0] }}
      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      style={{ originX: '326px', originY: '122px' }}
    >
      <rect x="334" y="132" width="12" height="36" rx="6" transform="rotate(-38 334 132)" fill="#F59E0B" stroke="#172554" strokeWidth="3" />
      <circle cx="316" cy="112" r="26" fill="#EEF2FF" stroke="#172554" strokeWidth="4" />
      <circle cx="308" cy="104" r="6" fill="#FFFFFF" />
    </motion.g>

    {/* Floating Star Dots */}
    <motion.circle
      cx="116"
      cy="54"
      r="6"
      fill="#FDE68A"
      animate={{ scale: [1, 1.35, 1] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.circle
      cx="288"
      cy="58"
      r="5"
      fill="#FFFFFF"
      animate={{ scale: [1, 1.4, 1] }}
      transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
    />
    <rect x="115" y="188" width="170" height="16" rx="8" fill="#6B21A8" />
    <rect x="148" y="193" width="104" height="6" rx="3" fill="#F59E0B" />
  </svg>
);

const GenericBatchIllustration: React.FC<{ accentColor: string; code: string }> = ({ accentColor, code }) => (
  <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
    <rect width="400" height="220" fill={accentColor} />
    <circle cx="70" cy="54" r="36" fill="#FFFFFF" opacity="0.14" />
    <circle cx="338" cy="48" r="46" fill="#0F172A" opacity="0.18" />
    <rect x="0" y="176" width="400" height="44" fill="#172554" />
    <motion.g
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="130" y="54" width="140" height="96" rx="16" fill="#FFFFFF" stroke="#172554" strokeWidth="3" />
      <text x="200" y="108" textAnchor="middle" fill="#172554" fontSize="22" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        {code}
      </text>
    </motion.g>
  </svg>
);

export const BatchBanner: React.FC<BatchBannerProps> = ({
  batchId,
  examCategory,
  accentColor,
  code,
  aspectClassName = 'aspect-[16/9]',
  className,
  children,
}) => {
  const key = `${batchId ?? ''} ${examCategory ?? ''}`.toLowerCase();

  let illustration: React.ReactNode;
  if (key.includes('batch-a') || key.includes('upsc') || key.includes('pcs')) {
    illustration = <UpscIllustration />;
  } else if (key.includes('batch-b') || key.includes('ssc') || key.includes('quant')) {
    illustration = <SscIllustration />;
  } else if (key.includes('batch-c') || key.includes('bank') || key.includes('ibps') || key.includes('sbi')) {
    illustration = <BankingIllustration />;
  } else if (key.includes('batch-d') || key.includes('net') || key.includes('jrf') || key.includes('ugc')) {
    illustration = <NetJrfIllustration />;
  } else {
    illustration = <GenericBatchIllustration accentColor={accentColor} code={code} />;
  }

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden border-b border-[#E2E8F0]',
        aspectClassName,
        className
      )}
      style={{ backgroundColor: accentColor }}
    >
      <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]">
        {illustration}
      </div>
      {children}
    </div>
  );
};
