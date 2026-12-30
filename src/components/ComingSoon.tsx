export function ComingSoon({ title, milestone, children }: { title: string; milestone: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 p-6 md:p-8">
      <h1 className="display text-[35px] leading-[43px]">{title}</h1>
      <div className="max-w-xl rounded-[14px] border border-dashed border-dash p-6 text-muted">
        <p className="eyebrow mb-2">{milestone}</p>
        <p>{children}</p>
      </div>
    </div>
  );
}
