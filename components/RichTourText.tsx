import React from "react";

export function formatInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold text-[#133B4A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

type Block =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: { text: string; subItems: string[] }[] };

export default function RichTourText({
  content,
  className = "",
}: {
  content?: string | null;
  className?: string;
}) {
  if (!content) return null;

  const lines = content.split(/\r?\n/);
  const blocks: Block[] = [];
  let currentList: { text: string; subItems: string[] }[] | null = null;

  const flushList = () => {
    if (currentList && currentList.length > 0) {
      blocks.push({ type: "list", items: currentList });
    }
    currentList = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Indented sub-bullet (2+ spaces before "-" or "*")
    const subMatch = rawLine.match(/^\s{2,}[-*•]\s+(.*)$/);
    if (subMatch && currentList && currentList.length > 0) {
      currentList[currentList.length - 1].subItems.push(subMatch[1]);
      continue;
    }

    // Top-level bullet ("- ", "* ", or "• ")
    const bulletMatch = rawLine.match(/^\s*[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (!currentList) currentList = [];
      currentList.push({ text: bulletMatch[1], subItems: [] });
      continue;
    }

    // Regular text / bold heading line
    flushList();
    blocks.push({ type: "paragraph", text: trimmed });
  }

  flushList();

  return (
    <div className={`space-y-3 text-slate-700 leading-relaxed ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.type === "paragraph") {
          const isStandaloneBoldHeading =
            block.text.startsWith("**") &&
            block.text.endsWith("**") &&
            block.text.indexOf("**", 2) === block.text.length - 2;

          if (isStandaloneBoldHeading) {
            return (
              <h4
                key={bIdx}
                className="text-lg sm:text-xl font-extrabold text-[#133B4A] pt-2"
              >
                {block.text.slice(2, -2)}
              </h4>
            );
          }

          return <p key={bIdx}>{formatInlineBold(block.text)}</p>;
        }

        return (
          <ul
            key={bIdx}
            className="list-disc pl-5 space-y-2 marker:text-[#133B4A]"
          >
            {block.items.map((item, iIdx) => (
              <li key={iIdx} className="pl-1">
                <span>{formatInlineBold(item.text)}</span>
                {item.subItems.length > 0 && (
                  <ul className="list-[circle] pl-5 mt-2 space-y-1.5 marker:text-slate-500">
                    {item.subItems.map((sub, sIdx) => (
                      <li key={sIdx} className="pl-1">
                        {formatInlineBold(sub)}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}
