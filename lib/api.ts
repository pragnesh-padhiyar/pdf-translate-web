/**
 * API Service — communicates with the FastAPI AI backend.
 *
 * All calls go through the AI_API_URL environment variable
 * so the same frontend works locally and in production.
 */

const API_BASE = process.env.NEXT_PUBLIC_AI_API_URL || "http://localhost:8000";

export interface JobStatus {
    job_id: string;
    filename: string;
    status: "queued" | "processing" | "completed" | "failed";
    progress: number;
    message: string;
    total_pages: number;
    pages_with_text: number;
    total_chunks: number;
    processed_chunks: number;
    started_at: number | null;
    completed_at: number | null;
    elapsed_seconds: number | null;
    output_file_size: number | null;
    error: string | null;
}

/**
 * Upload a PDF file and start translation.
 */
export async function uploadPDF(file: File): Promise<{ job_id: string; status: string; message: string }> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        body: formData,
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(err.detail || "Upload failed");
    }

    return res.json();
}

/**
 * Poll the status of a translation job.
 */
export async function getJobStatus(jobId: string): Promise<JobStatus> {
    const res = await fetch(`${API_BASE}/api/job/${jobId}`);

    if (!res.ok) {
        throw new Error("Failed to fetch job status");
    }

    return res.json();
}

/**
 * Get the download URL for a completed translation.
 */
export function getDownloadURL(jobId: string): string {
    return `${API_BASE}/api/download/${jobId}`;
}

/**
 * Check if the AI backend is reachable (POST /health).
 */
export async function healthCheck(): Promise<boolean> {
    try {
        const res = await fetch(`${API_BASE}/health`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ client_timestamp: Date.now() / 1000 }),
            signal: AbortSignal.timeout(5000),
        });
        return res.ok;
    } catch {
        return false;
    }
}

/**
 * Translate plain text via POST /translate-text.
 */
export interface TranslateTextResult {
    success: boolean;
    source_text: string;
    translated_text: string;
    source_language: string;
    target_language: string;
    processing_time_ms: number;
}

export async function translateText(text: string): Promise<TranslateTextResult> {
    const res = await fetch(`${API_BASE}/translate-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Translation failed" }));
        throw new Error(err.detail || "Translation failed");
    }

    return res.json();
}
