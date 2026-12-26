import { ArrowUpRight, FileText } from "lucide-react";
import { kernelBus } from "../../kernel/kernelBus";
import type { CitationRef } from "./types";

interface CitationBadgeProps {
  citation: CitationRef;
}

export function CitationBadge({ citation }: CitationBadgeProps) {
  return (
    <button
      type="button"
      onClick={() =>
        kernelBus.emit("kore:open-app", {
          appId: citation.appId,
          params: { refId: citation.refId },
        })
      }
      title={citation.excerpt ?? `Open ${citation.label}`}
      className="kore-hover-surface inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium whitespace-nowrap cursor-pointer"
      style={{
        background: "var(--kore-accent-soft)",
        color: "var(--kore-accent)",
      }}
    >
      <FileText size={10} />
      <span className="max-w-[160px] truncate">{citation.label}</span>
      <ArrowUpRight size={10} />
    </button>
  );
}
