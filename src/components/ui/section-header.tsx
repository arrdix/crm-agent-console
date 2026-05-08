import type { ReactNode } from "react";
import { InfoHint } from "@/components/ui/info-hint";

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  subtitleAsHint?: boolean;
  action?: ReactNode;
};

export function SectionHeader({ title, subtitle, subtitleAsHint = false, action }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-1.5">
          <h2 className="text-[14px] font-semibold text-[var(--text)]">{title}</h2>
          {subtitle && subtitleAsHint ? <InfoHint content={subtitle} label={`${title} details`} /> : null}
        </div>
        {subtitle && !subtitleAsHint ? <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
