"use client";

import React, { useState, useEffect } from "react";
import { JobStatus } from "@/lib/api";

interface JobTrackerProps {
    job: JobStatus;
    onDownload: () => void;
    onReset: () => void;
    onRetry?: () => void;
}

const STATUS_CONFIG: Record<string, { label: string; badgeClass: string; icon: string }> = {
    queued: {
        label: "Queued",
        badgeClass: "badge badge-queued",
        icon: "⏳",
    },
    processing: {
        label: "Processing",
        badgeClass: "badge badge-processing",
        icon: "⚡",
    },
    completed: {
        label: "Completed",
        badgeClass: "badge badge-completed",
        icon: "✅",
    },
    failed: {
        label: "Failed",
        badgeClass: "badge badge-failed",
        icon: "❌",
    },
};

function formatBytes(bytes: number | null): string {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(seconds: number | null): string {
    if (!seconds) return "";
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}m ${s}s`;
}

export default function JobTracker({ job, onDownload, onReset, onRetry }: JobTrackerProps) {
    const cfg = STATUS_CONFIG[job.status] || STATUS_CONFIG.queued;

    // Live elapsed timer (while processing)
    const [liveElapsed, setLiveElapsed] = useState<string>("");
    useEffect(() => {
        if (job.status !== "processing" || !job.started_at) {
            setLiveElapsed("");
            return;
        }
        const tick = () => {
            const elapsed = Date.now() / 1000 - job.started_at!;
            setLiveElapsed(formatDuration(elapsed));
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [job.status, job.started_at]);

    return (
        <div className="glass-card" style={{ padding: 32 }}>
            {/* Header */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 24,
                }}
            >
                <div>
                    <h3
                        style={{
                            fontSize: 18,
                            fontWeight: 700,
                            color: "var(--text-primary)",
                            marginBottom: 4,
                        }}
                    >
                        Translation Job
                    </h3>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                        {job.job_id.slice(0, 8)}…
                        {liveElapsed && (
                            <span style={{ marginLeft: 8, color: "var(--accent-cyan)" }}>
                                ⏱ {liveElapsed}
                            </span>
                        )}
                    </p>
                </div>
                <span className={cfg.badgeClass}>
                    {cfg.icon} {cfg.label}
                </span>
            </div>

            {/* File info */}
            <div
                className="glass-card-sm"
                style={{
                    padding: 16,
                    marginBottom: 20,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                }}
            >
                <div
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: "rgba(139,92,246,0.1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        flexShrink: 0,
                    }}
                >
                    📄
                </div>
                <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
                        {job.filename}
                    </p>
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 4 }}>
                        {job.total_pages > 0 && (
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                📑 {job.total_pages} pages
                            </span>
                        )}
                        {job.total_chunks > 0 && (
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                📦 {job.total_chunks} chunks
                            </span>
                        )}
                        {job.elapsed_seconds && job.status === "completed" && (
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                ⏱ {formatDuration(job.elapsed_seconds)}
                            </span>
                        )}
                        {job.output_file_size && job.status === "completed" && (
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                💾 {formatBytes(job.output_file_size)}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Pipeline stats (during processing) */}
            {job.status === "processing" && job.total_chunks > 0 && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: 8,
                        marginBottom: 16,
                    }}
                >
                    <div className="glass-card-sm" style={{ padding: 10, textAlign: "center" }}>
                        <p style={{ fontSize: 18, fontWeight: 700, color: "var(--accent-violet)" }}>
                            {job.pages_with_text}
                        </p>
                        <p style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
                            Text Pages
                        </p>
                    </div>
                    <div className="glass-card-sm" style={{ padding: 10, textAlign: "center" }}>
                        <p style={{ fontSize: 18, fontWeight: 700, color: "var(--accent-cyan)" }}>
                            {job.processed_chunks}/{job.total_chunks}
                        </p>
                        <p style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
                            Chunks Done
                        </p>
                    </div>
                    <div className="glass-card-sm" style={{ padding: 10, textAlign: "center" }}>
                        <p style={{ fontSize: 18, fontWeight: 700, color: "var(--accent-emerald)" }}>
                            {job.progress}%
                        </p>
                        <p style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
                            Progress
                        </p>
                    </div>
                </div>
            )}

            {/* Progress bar */}
            <div style={{ marginBottom: 16 }}>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 8,
                    }}
                >
                    <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{job.message}</span>
                    <span
                        style={{
                            fontSize: 13,
                            fontWeight: 700,
                            fontFamily: "var(--font-mono)",
                            color: "var(--accent-violet)",
                        }}
                    >
                        {job.progress}%
                    </span>
                </div>
                <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${job.progress}%` }} />
                </div>
            </div>

            {/* Error */}
            {job.error && (
                <div
                    style={{
                        padding: 12,
                        borderRadius: 12,
                        background: "rgba(244,63,94,0.08)",
                        border: "1px solid rgba(244,63,94,0.2)",
                        marginBottom: 16,
                    }}
                >
                    <p style={{ fontSize: 13, color: "var(--accent-rose)" }}>
                        <strong>Error:</strong> {job.error}
                    </p>
                </div>
            )}

            {/* Completion summary */}
            {job.status === "completed" && (
                <div
                    className="glass-card-sm"
                    style={{
                        padding: 14,
                        marginBottom: 16,
                        background: "rgba(16,185,129,0.05)",
                        border: "1px solid rgba(16,185,129,0.15)",
                    }}
                >
                    <p style={{ fontSize: 13, color: "var(--accent-emerald)" }}>
                        ✨ {job.total_pages} pages translated in{" "}
                        {formatDuration(job.elapsed_seconds)} — {formatBytes(job.output_file_size)} PDF ready
                    </p>
                </div>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
                {job.status === "completed" && (
                    <button className="btn-primary" onClick={onDownload} id="download-btn">
                        ⬇ Download Gujarati PDF
                    </button>
                )}
                {job.status === "failed" && onRetry && (
                    <button className="btn-primary" onClick={onRetry} id="retry-btn">
                        ↻ Retry Translation
                    </button>
                )}
                <button className="btn-ghost" onClick={onReset} id="new-translation-btn">
                    {job.status === "completed" || job.status === "failed"
                        ? "→ New Translation"
                        : "✕ Cancel"}
                </button>
            </div>
        </div>
    );
}
