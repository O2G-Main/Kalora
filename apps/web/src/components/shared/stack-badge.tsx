type StackBadgeProps = {
  children: string;
};

export function StackBadge({ children }: StackBadgeProps) {
  return (
    <span className="rounded-full border border-foreground/10 bg-foreground/5 px-3 py-1 text-xs font-medium text-foreground/70">
      {children}
    </span>
  );
}
