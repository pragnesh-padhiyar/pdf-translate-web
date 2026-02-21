"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import UploadZone from "@/components/UploadZone";
import JobTracker from "@/components/JobTracker";
import { uploadPDF, getJobStatus, getDownloadURL, healthCheck, JobStatus } from "@/lib/api";

const FEATURES = [
  {
    icon: "🔍",
    iconClass: "feature-icon feature-icon-violet",
    title: "Smart Extraction",
    desc: "Auto-detects digital or scanned PDFs and applies OCR when needed.",
  },
  {
    icon: "🤖",
    iconClass: "feature-icon feature-icon-cyan",
    title: "AI Translation",
    desc: "Open-source IndicTrans2 model — zero API costs, unlimited use.",
  },
  {
    icon: "📚",
    iconClass: "feature-icon feature-icon-emerald",
    title: "1000+ Pages",
    desc: "Batch processing with progress tracking. Handle huge documents.",
  },
  {
    icon: "⚡",
    iconClass: "feature-icon feature-icon-rose",
    title: "Background Jobs",
    desc: "Upload and go. Celery + Redis runs it in the background.",
  },
];

// Adaptive poll interval based on job state
function getPollInterval(status: string, progress: number): number {
  if (status === "queued") return 3000;             // 3s while queued
  if (progress < 25) return 2000;                    // 2s during extract/chunk
  if (progress >= 25 && progress < 80) return 1500;  // 1.5s during translation (fast updates)
  if (progress >= 80) return 2000;                    // 2s during merge
  return 2000;
}

function emptyJob(jobId: string, filename: string, message: string): JobStatus {
  return {
    job_id: jobId,
    filename,
    status: "queued",
    progress: 0,
    message,
    total_pages: 0,
    pages_with_text: 0,
    total_chunks: 0,
    processed_chunks: 0,
    started_at: null,
    completed_at: null,
    elapsed_seconds: null,
    output_file_size: null,
    error: null,
  };
}

export default function HomePage() {
  const [backendReady, setBackendReady] = useState<boolean | null>(null);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check if backend is reachable
  useEffect(() => {
    healthCheck().then(setBackendReady);
  }, []);

  // Adaptive polling — uses setTimeout chain instead of setInterval
  // so the interval can change based on job state
  const schedulePoll = useCallback(
    (jobId: string) => {
      const doPoll = async () => {
        try {
          const status = await getJobStatus(jobId);
          setJob(status);

          if (status.status === "completed" || status.status === "failed") {
            pollRef.current = null;
            return; // Stop polling
          }

          // Schedule next poll with adaptive interval
          const interval = getPollInterval(status.status, status.progress);
          pollRef.current = setTimeout(doPoll, interval);
        } catch {
          // Retry on network error with a longer delay
          pollRef.current = setTimeout(doPoll, 5000);
        }
      };

      // Start first poll quickly
      pollRef.current = setTimeout(doPoll, 500);
    },
    []
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearTimeout(pollRef.current);
    };
  }, []);

  // Upload handler
  const handleFileSelect = async (file: File) => {
    setError(null);
    setUploading(true);
    setUploadProgress("Uploading…");
    setLastFile(file);

    try {
      setUploadProgress(`Uploading ${file.name}…`);
      const result = await uploadPDF(file);
      setUploadProgress("");

      const initialJob = emptyJob(result.job_id, file.name, result.message);
      setJob(initialJob);
      schedulePoll(result.job_id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setUploadProgress("");
    } finally {
      setUploading(false);
    }
  };

  // Retry with the same file
  const handleRetry = async () => {
    if (!lastFile) return;
    // Reset everything and re-upload
    if (pollRef.current) clearTimeout(pollRef.current);
    pollRef.current = null;
    setJob(null);
    setError(null);
    await handleFileSelect(lastFile);
  };

  const handleDownload = () => {
    if (job) {
      window.open(getDownloadURL(job.job_id), "_blank");
    }
  };

  const handleReset = () => {
    if (pollRef.current) clearTimeout(pollRef.current);
    pollRef.current = null;
    setJob(null);
    setError(null);
    setLastFile(null);
    setUploadProgress("");
  };

  return (
    <main
      style={{
        maxWidth: 800,
        margin: "0 auto",
        padding: "48px 24px 80px",
      }}
    >
      {/* ---- Hero ---- */}
      <header className="animate-fade-up" style={{ textAlign: "center", marginBottom: 48 }}>
        <div
          className="badge badge-processing"
          style={{ marginBottom: 16, display: "inline-flex" }}
        >
          ⚡ Open-Source AI Translation
        </div>

        <h1
          style={{
            fontSize: "clamp(28px, 5vw, 44px)",
            fontWeight: 800,
            lineHeight: 1.15,
            marginBottom: 16,
          }}
        >
          English → <span className="gradient-text">ગુજરાતી</span>
          <br />
          PDF Translator
        </h1>

        <p
          style={{
            fontSize: 17,
            color: "var(--text-secondary)",
            maxWidth: 520,
            margin: "0 auto",
            lineHeight: 1.7,
          }}
        >
          Translate entire PDF documents from English to Gujarati using AI.
          Supports scanned PDFs, 1000+ pages, and runs completely free.
        </p>
      </header>

      {/* ---- Backend status ---- */}
      {backendReady === false && (
        <div
          className="animate-fade-up-delay-1"
          style={{
            padding: 14,
            borderRadius: 14,
            background: "rgba(244,63,94,0.06)",
            border: "1px solid rgba(244,63,94,0.15)",
            textAlign: "center",
            marginBottom: 24,
          }}
        >
          <p style={{ fontSize: 13, color: "var(--accent-rose)" }}>
            ⚠ AI backend is not reachable. Ensure the FastAPI server is running on{" "}
            <code style={{ fontFamily: "var(--font-mono)" }}>localhost:8000</code>
          </p>
        </div>
      )}

      {/* ---- Upload or Job ---- */}
      <section className="animate-fade-up-delay-1" style={{ marginBottom: 48 }}>
        {!job ? (
          <>
            <UploadZone onFileSelect={handleFileSelect} disabled={uploading} />

            {uploading && (
              <div style={{ textAlign: "center", marginTop: 16 }}>
                <div className="animate-spin-slow" style={{ display: "inline-block", fontSize: 24, marginBottom: 8 }}>
                  ⚙️
                </div>
                <p style={{ fontSize: 14, color: "var(--text-muted)" }}>{uploadProgress}</p>
              </div>
            )}

            {error && (
              <div
                style={{
                  marginTop: 16,
                  padding: 12,
                  borderRadius: 12,
                  background: "rgba(244,63,94,0.08)",
                  border: "1px solid rgba(244,63,94,0.2)",
                  textAlign: "center",
                }}
              >
                <p style={{ fontSize: 13, color: "var(--accent-rose)" }}>{error}</p>
                {lastFile && (
                  <button
                    className="btn-ghost"
                    style={{ marginTop: 8, fontSize: 12, padding: "6px 14px" }}
                    onClick={handleRetry}
                  >
                    ↻ Retry
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <JobTracker
            job={job}
            onDownload={handleDownload}
            onReset={handleReset}
            onRetry={handleRetry}
          />
        )}
      </section>

      {/* ---- Features ---- */}
      <section className="animate-fade-up-delay-2">
        <h2
          style={{
            fontSize: 20,
            fontWeight: 700,
            marginBottom: 20,
            textAlign: "center",
            color: "var(--text-primary)",
          }}
        >
          How It Works
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 16,
          }}
        >
          {FEATURES.map((f, i) => (
            <div className="glass-card-sm" key={i} style={{ padding: 20 }}>
              <div className={f.iconClass} style={{ marginBottom: 12 }}>
                {f.icon}
              </div>
              <h3
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                {f.title}
              </h3>
              <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ---- Footer ---- */}
      <footer
        className="animate-fade-up-delay-3"
        style={{
          textAlign: "center",
          marginTop: 64,
          padding: 24,
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Powered by{" "}
          <span className="gradient-text" style={{ fontWeight: 700 }}>
            IndicTrans2
          </span>{" "}
          + Tesseract OCR — Open Source & Free
        </p>
      </footer>
    </main>
  );
}
