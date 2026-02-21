"use client";

import React, { useState, useRef, useCallback } from "react";

interface UploadZoneProps {
    onFileSelect: (file: File) => void;
    disabled?: boolean;
}

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB limit

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadZone({ onFileSelect, disabled }: UploadZoneProps) {
    const [dragging, setDragging] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [selectedName, setSelectedName] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const validateAndSelect = useCallback(
        (file: File | undefined) => {
            setFileError(null);
            setSelectedName(null);
            if (!file) return;

            // Validate type
            const isPDF = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
            if (!isPDF) {
                setFileError("Only PDF files are accepted.");
                return;
            }

            // Validate size
            if (file.size > MAX_FILE_SIZE) {
                setFileError(`File too large (${formatSize(file.size)}). Maximum is ${formatSize(MAX_FILE_SIZE)}.`);
                return;
            }

            // Validate non-empty
            if (file.size === 0) {
                setFileError("File is empty.");
                return;
            }

            setSelectedName(`${file.name} (${formatSize(file.size)})`);
            onFileSelect(file);
        },
        [onFileSelect]
    );

    const handleDragOver = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
        },
        [disabled]
    );

    const handleDragLeave = useCallback(() => {
        setDragging(false);
    }, []);

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setDragging(false);
            if (disabled) return;
            validateAndSelect(e.dataTransfer.files?.[0]);
        },
        [validateAndSelect, disabled]
    );

    const handleClick = () => {
        if (!disabled) inputRef.current?.click();
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        validateAndSelect(e.target.files?.[0]);
        // Reset input so the same file can be re-selected
        if (inputRef.current) inputRef.current.value = "";
    };

    return (
        <div>
            <div
                className={`upload-zone ${dragging ? "dragging" : ""}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={handleClick}
                style={{ opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? "none" : "auto" }}
                id="upload-zone"
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleChange}
                    style={{ display: "none" }}
                    id="pdf-upload-input"
                />
                <div style={{ position: "relative", zIndex: 1 }}>
                    {/* Upload icon */}
                    <div className="animate-float" style={{ marginBottom: 16 }}>
                        <svg
                            width="56"
                            height="56"
                            viewBox="0 0 56 56"
                            fill="none"
                            style={{ margin: "0 auto" }}
                        >
                            <rect
                                x="2"
                                y="2"
                                width="52"
                                height="52"
                                rx="16"
                                stroke="url(#upload-gradient)"
                                strokeWidth="2"
                                fill="rgba(139,92,246,0.06)"
                            />
                            <path
                                d="M28 36V20M28 20L22 26M28 20L34 26"
                                stroke="url(#upload-gradient)"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <defs>
                                <linearGradient id="upload-gradient" x1="0" y1="0" x2="56" y2="56">
                                    <stop stopColor="#8b5cf6" />
                                    <stop offset="1" stopColor="#06b6d4" />
                                </linearGradient>
                            </defs>
                        </svg>
                    </div>

                    <p
                        style={{
                            fontSize: 16,
                            fontWeight: 600,
                            color: "var(--text-primary)",
                            marginBottom: 8,
                        }}
                    >
                        Drop your PDF here
                    </p>
                    <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
                        or <span style={{ color: "var(--accent-violet)", cursor: "pointer" }}>browse files</span>
                    </p>
                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 12 }}>
                        PDF files up to 100 MB · 1000+ pages supported
                    </p>
                </div>
            </div>

            {/* File validation error */}
            {fileError && (
                <div
                    style={{
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 10,
                        background: "rgba(244,63,94,0.08)",
                        border: "1px solid rgba(244,63,94,0.2)",
                        textAlign: "center",
                    }}
                >
                    <p style={{ fontSize: 13, color: "var(--accent-rose)" }}>⚠ {fileError}</p>
                </div>
            )}

            {/* Selected file confirmation */}
            {selectedName && !fileError && (
                <div
                    style={{
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 10,
                        background: "rgba(16,185,129,0.06)",
                        border: "1px solid rgba(16,185,129,0.15)",
                        textAlign: "center",
                    }}
                >
                    <p style={{ fontSize: 13, color: "var(--accent-emerald)" }}>📄 {selectedName}</p>
                </div>
            )}
        </div>
    );
}
