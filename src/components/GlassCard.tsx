import type { CSSProperties, ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

export function GlassCard({ children, className = '', style, id }: GlassCardProps) {
  return (
    <div
      id={id}
      style={style}
      className={`relative rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl transition-all duration-300 hover:border-neon-violet/60 hover:bg-white/[0.06] hover:shadow-[0_0_44px_-12px_rgba(139,92,246,0.55)] ${className}`}
    >
      {children}
    </div>
  );
}
