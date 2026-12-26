import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownViewProps {
  content: string;
  compact?: boolean;
  className?: string;
}

export function MarkdownView({
  content,
  compact = false,
  className = "",
}: MarkdownViewProps) {
  return (
    <div
      className={`kore-markdown space-y-2 ${compact ? "text-[12px]" : "text-[13px]"} leading-relaxed break-words ${className}`}
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-[16px] font-semibold tracking-tight pt-1 pb-0.5">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[14px] font-semibold tracking-tight pt-1">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[13px] font-semibold pt-0.5">{children}</h3>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-4 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 space-y-1">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className="border-l-2 pl-3 italic"
              style={{
                borderColor: "var(--kore-accent)",
                color: "var(--kore-text-secondary)",
              }}
            >
              {children}
            </blockquote>
          ),
          code: ({ children, className: codeClass }) => {
            const isBlock = Boolean(codeClass && codeClass.includes("language-"));
            if (isBlock) {
              return (
                <code className="kore-mono block text-[11px] leading-relaxed">
                  {children}
                </code>
              );
            }
            return (
              <code
                className="kore-mono rounded px-1 py-0.5 text-[11px]"
                style={{
                  background: "var(--kore-surface-3)",
                  color: "var(--kore-accent)",
                }}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre
              className="kore-mono overflow-x-auto rounded-lg p-2.5 text-[11px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid var(--kore-border)" }}>
              <table className="w-full border-collapse text-left text-[11px]">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th
              className="px-2.5 py-1.5 font-semibold"
              style={{
                background: "var(--kore-surface-1)",
                borderBottom: "1px solid var(--kore-border)",
              }}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              className="px-2.5 py-1.5"
              style={{ borderBottom: "1px solid var(--kore-border)" }}
            >
              {children}
            </td>
          ),
          hr: () => (
            <hr
              className="my-2 border-0 h-px"
              style={{ background: "var(--kore-border)" }}
            />
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-dotted hover:opacity-80"
              style={{ color: "var(--kore-accent)" }}
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
