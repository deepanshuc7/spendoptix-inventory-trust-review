import React, { useRef, useState } from "react";
import { Check, FileSpreadsheet, FileUp, Sparkles, UploadCloud } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  cleanInventory,
  normalizeInventory,
  parseCsv,
  summarizeCleaning,
} from "../lib/csv";

export function DataUploadDialog({ onUpload }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null);
  const [cleanedRows, setCleanedRows] = useState(null);
  const [cleanBeforeUse, setCleanBeforeUse] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  async function handleFile(nextFile) {
    setFile(null);
    setRows(null);
    setCleanedRows(null);
    setError("");
    if (!nextFile) return;
    if (inputRef.current) inputRef.current.value = "";
    if (!nextFile.name.toLowerCase().endsWith(".csv")) {
      setError("Choose a .csv file.");
      return;
    }
    if (nextFile.size > 10 * 1024 * 1024) {
      setError("This CSV is larger than 10 MB. Choose a smaller file.");
      return;
    }
    setBusy(true);
    try {
      const parsed = parseCsv(await nextFile.text());
      const normalized = normalizeInventory(parsed.rows);
      const cleaned = cleanInventory(normalized);
      setFile(nextFile);
      setRows(normalized);
      setCleanedRows(cleaned);
    } catch (cause) {
      setError(cause.message || "Could not read this file.");
    } finally {
      setBusy(false);
    }
  }
  function close(next) {
    setOpen(next);
    if (!next) {
      setFile(null);
      setRows(null);
      setCleanedRows(null);
      setError("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }
  const cleaningSummary = rows && cleanedRows
    ? summarizeCleaning(rows, cleanedRows)
    : null;
  const valueChanges = cleaningSummary
    ? Object.values(cleaningSummary.fieldCounts).reduce((sum, count) => sum + count, 0)
    : 0;
  const changedFields = cleaningSummary
    ? Object.entries(cleaningSummary.fieldCounts).filter(([, count]) => count > 0)
    : [];
  const fieldLabels = {
    publisher: "Publisher",
    platform_type: "Platform",
    environment: "Environment",
    media_type: "Media type",
    languages_source: "Language",
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FileUp size={15} /> Upload data
      </Button>
      <DialogContent aria-describedby="upload-description">
        <DialogHeader>
          <DialogTitle>Upload inventory data</DialogTitle>
          <DialogDescription id="upload-description">
            Choose a CSV file to preview and replace the inventory currently
            shown in this browser session.
          </DialogDescription>
        </DialogHeader>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <button
          type="button"
          className="upload-dropzone"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          {file ? <FileSpreadsheet size={24} /> : <UploadCloud size={24} />}
          <strong>{file ? file.name : "Click to choose a CSV file"}</strong>
          <span>
            {busy
              ? "Reading and checking rows…"
              : "or drag and drop it here · CSV up to 10 MB"}
          </span>
        </button>
        <div className="upload-format">
          <strong>Expected columns</strong>
          <p>
            Cleaned CSV: <code>publisher</code>, <code>platform_type</code>,{" "}
            <code>media_type</code>, <code>floor_cpm_inr</code>. Raw assignment
            CSV with <code>site_or_app</code> and <code>platform</code> is also
            supported. Reach, language, and other fields are optional.
          </p>
        </div>
        {rows && (
          <label className="cleanup-option">
            <input
              type="checkbox"
              checked={cleanBeforeUse}
              onChange={(event) => setCleanBeforeUse(event.target.checked)}
            />
            <span className="cleanup-checkbox"><Check size={13} /></span>
            <span className="cleanup-copy">
              <strong><Sparkles size={14} /> Clean data before using</strong>
              <small>Standardize known publisher labels and language separators; add review flags for likely reach overlap. Preview changes before applying.</small>
            </span>
          </label>
        )}
        {rows && (
          <div className={`upload-result ${cleanBeforeUse ? "upload-result-clean" : ""}`}>
            <div className="upload-result-heading">
              <Badge variant={cleanBeforeUse ? "success" : "secondary"}>
                {cleanBeforeUse ? "Cleaned preview" : "Original preview"}
              </Badge>
              <span>{rows.length} rows checked</span>
            </div>
            {cleanBeforeUse ? (
              <>
                <span className="clean-summary">
                  {cleaningSummary.rowsChanged} {cleaningSummary.rowsChanged === 1 ? "row" : "rows"} standardized · {valueChanges} {valueChanges === 1 ? "value" : "values"} updated · {cleaningSummary.flagsAdded} review {cleaningSummary.flagsAdded === 1 ? "flag" : "flags"} added
                </span>
                <div className="clean-field-list">
                  {changedFields.length ? changedFields.map(([field, count]) => (
                    <span key={field}>{fieldLabels[field]} <b>{count}</b></span>
                  )) : <span>No label or language changes needed</span>}
                </div>
                {cleaningSummary.examples.length > 0 && (
                  <div className="clean-examples">
                    <strong>Example changes</strong>
                    {cleaningSummary.examples.map(example => (
                      <div key={example.publisher}>
                        <span>{example.publisher}</span>
                        {example.changes.slice(0, 2).map(change => (
                          <small key={change.field}>{fieldLabels[change.field]}: <s>{change.before || "—"}</s> <b>→ {change.after || "—"}</b></small>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <span className="clean-summary">No cleanup applied. Uploaded values will be used as provided.</span>
            )}
          </div>
        )}
        {error && (
          <div className="upload-error" role="alert">
            {error}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={!rows || busy}
            onClick={() => {
              onUpload(cleanBeforeUse ? cleanedRows : rows, `${file.name}${cleanBeforeUse ? " (cleaned)" : ""}`);
              close(false);
            }}
          >
            <FileUp size={15} /> {cleanBeforeUse ? "Use cleaned data" : "Use this data"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
