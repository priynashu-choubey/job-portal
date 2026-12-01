"use client";

import { useEffect, useRef, useState } from "react";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className="px-3.5 py-2.5 border border-[var(--border)] bg-transparent hover:bg-[var(--elevated)] text-[var(--text-secondary)] hover:text-[var(--text)] rounded-[8px] text-[14px] font-medium transition-colors motion-reduce:transition-none cursor-pointer"
    >
      {copied ? "Copied Official Link" : "Copy Official Link"}
    </button>
  );
}
