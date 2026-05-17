"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, UploadCloud } from "lucide-react";

import { ApiError, uploadContract } from "@/lib/api";
import { cn } from "@/lib/utils";

const ACCEPTED = ".pdf,.docx,.doc,.txt";
const MAX_BYTES = 10 * 1024 * 1024;

export function Upload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  const submit = useCallback(
    async (file: File) => {
      if (file.size > MAX_BYTES) {
        setError("File exceeds 10 MB. Please upload a smaller contract.");
        return;
      }
      setError(null);
      setFilename(file.name);
      setBusy(true);
      try {
        const { job_id } = await uploadContract(file);
        router.push(`/analysis/${job_id}`);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? `Upload failed (${err.status}): ${err.message}`
            : "Upload failed — is the backend reachable?";
        setError(message);
        setBusy(false);
      }
    },
    [router],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void submit(file);
    },
    [submit],
  );

  return (
    <div className="w-full max-w-2xl">
      <label
        htmlFor="file"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-8 py-16 transition-all",
          dragging
            ? "border-accent bg-accent/5"
            : "border-ink-700 bg-ink-900/40 hover:border-accent-500/70 hover:bg-ink-900/60",
        )}
      >
        <input
          ref={inputRef}
          id="file"
          type="file"
          accept={ACCEPTED}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void submit(file);
          }}
          disabled={busy}
        />
        {busy ? (
          <>
            <Loader2 className="mb-4 h-12 w-12 animate-spin text-accent" />
            <p className="text-sm font-medium text-ink-100">Uploading {filename}…</p>
            <p className="mt-1 text-xs text-ink-400">
              Spinning up the agent pipeline. This takes a few seconds.
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="mb-4 h-12 w-12 text-ink-400 transition-colors group-hover:text-accent" />
            <p className="text-base font-medium text-ink-100">
              Drop a contract here, or <span className="text-accent">browse</span>
            </p>
            <p className="mt-1 text-xs text-ink-400">PDF, DOCX, or TXT · up to 10 MB</p>
          </>
        )}
      </label>

      {error && (
        <div className="mt-4 rounded-md border border-severity-critical/40 bg-severity-critical/10 px-4 py-3 text-sm text-severity-critical">
          {error}
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-md border border-ink-800 bg-ink-900/40 px-4 py-3 text-xs text-ink-400">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
        <p>
          Your document is processed in-memory and discarded after analysis. LexGuard is a
          decision-support tool — not a substitute for a qualified attorney.
        </p>
      </div>
    </div>
  );
}
