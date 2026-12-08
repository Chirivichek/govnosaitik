interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  accent?: string;
}

export function SectionHeading({ eyebrow, title, accent }: SectionHeadingProps) {
  return (
    <div className="mb-12">
      <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-neon-cyan uppercase">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-bold text-white sm:text-4xl">
        {title} {accent ? <span className="text-neon-fuchsia">{accent}</span> : null}
      </h2>
    </div>
  );
}
