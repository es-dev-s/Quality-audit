"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  FileJson,
  FileSpreadsheet,
  FileType,
  Upload,
} from "lucide-react";

type ImportFormat = "csv" | "xlsx" | "json";

const FORMATS: {
  id: ImportFormat;
  label: string;
  hint: string;
  icon: React.ComponentType<{ size?: number }>;
}[] = [
  {
    id: "csv",
    label: "CSV",
    hint: "Comma-separated values",
    icon: FileType,
  },
  {
    id: "xlsx",
    label: "Excel",
    hint: ".xlsx spreadsheet",
    icon: FileSpreadsheet,
  },
  {
    id: "json",
    label: "JSON",
    hint: "Structured audit export",
    icon: FileJson,
  },
];

export function DataImportPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<ImportFormat>("csv");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const acceptByFormat: Record<ImportFormat, string> = {
    csv: ".csv,text/csv",
    xlsx: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    json: ".json,application/json",
  };

  function handleBrowse() {
    inputRef.current?.click();
  }

  function handleFileSelect(file: File | null) {
    if (!file) return;
    setFileName(file.name);
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    handleFileSelect(event.target.files?.[0] ?? null);
    event.target.value = "";
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFileSelect(event.dataTransfer.files?.[0] ?? null);
  }

  return (
    <div className="import-page">
      <div className="import-page__notice">
        <AlertCircle size={18} aria-hidden />
        <div>
          <p className="import-page__notice-title">Preview only</p>
          <p className="import-page__notice-text">
            File parsing and database import will be enabled after approval. You
            can explore the layout and choose a format now.
          </p>
        </div>
      </div>

      <section className="import-card">
        <h2 className="import-card__title">Choose import format</h2>
        <p className="import-card__desc">
          Select how your audit data is packaged before uploading.
        </p>
        <div className="import-formats">
          {FORMATS.map((item) => {
            const Icon = item.icon;
            const active = format === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={
                  active
                    ? "import-format import-format--active"
                    : "import-format"
                }
                onClick={() => setFormat(item.id)}
              >
                <span className="import-format__icon" aria-hidden>
                  <Icon size={20} />
                </span>
                <span className="import-format__label">{item.label}</span>
                <span className="import-format__hint">{item.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="import-card">
        <h2 className="import-card__title">Upload file</h2>
        <p className="import-card__desc">
          Drag and drop or browse for a {format.toUpperCase()} file.
        </p>
        <input
          ref={inputRef}
          type="file"
          className="import-file-input"
          accept={acceptByFormat[format]}
          onChange={handleInputChange}
        />
        <div
          className={
            isDragging
              ? "import-dropzone import-dropzone--active"
              : "import-dropzone"
          }
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <Upload size={28} aria-hidden />
          <p className="import-dropzone__title">
            {fileName ? fileName : "Drop your file here"}
          </p>
          <p className="import-dropzone__hint">
            Supported for preview: {format.toUpperCase()}
          </p>
          <button
            type="button"
            className="ui-btn ui-btn--secondary ui-btn--sm"
            onClick={handleBrowse}
          >
            Browse files
          </button>
        </div>
      </section>

      <section className="import-card">
        <div className="import-card__head">
          <div>
            <h2 className="import-card__title">Review preview</h2>
            <p className="import-card__desc">
              Column mapping and validation will appear here once import is
              approved.
            </p>
          </div>
          <span className="import-badge">Coming soon</span>
        </div>
        <div className="import-preview">
          <div className="import-preview__row import-preview__row--head">
            <span>Agent</span>
            <span>Team</span>
            <span>LOB</span>
            <span>Auditor</span>
            <span>Type</span>
            <span>Quality</span>
          </div>
          <div className="import-preview__empty">
            Upload a file to see a preview placeholder. No data is saved yet.
          </div>
        </div>
        <div className="import-actions">
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled>
            Reset
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary ui-btn--sm"
            disabled
            title="Import will be enabled after approval"
          >
            Import audits
          </button>
        </div>
      </section>
    </div>
  );
}
