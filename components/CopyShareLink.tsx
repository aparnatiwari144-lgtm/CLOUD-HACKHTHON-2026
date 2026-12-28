"use client";

import { useState } from "react";

interface CopyShareLinkProps {
  path: string;
}

/** Copies the full shareable URL for a saved scenario to the clipboard. */
export function CopyShareLink({ path }: CopyShareLinkProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {copied ? "✓ Link copied" : "Copy share link"}
    </button>
  );
}
