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
      className="px-3.5 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] rounded-sm hover:border-[#174A7E] hover:text-[#174A7E] text-[13px] font-heading font-medium transition-colors motion-reduce:transition-none cursor-pointer"
    >
      {copied ? "Copied Official URL" : "Copy Official URL"}
    </button>
  );
}
