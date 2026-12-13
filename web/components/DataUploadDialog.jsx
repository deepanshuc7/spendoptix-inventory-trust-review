import React, { useRef, useState } from 'react';
import { FileSpreadsheet, FileUp, UploadCloud } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { normalizeInventory, parseCsv } from '../lib/csv';

export function DataUploadDialog({ onUpload }) {
  const [open, setOpen] = useState(false); const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  async function handleFile(nextFile) {
    setFile(null); setRows(null); setError('');
    if (!nextFile) return;
    if (inputRef.current) inputRef.current.value = '';
    if (!nextFile.name.toLowerCase().endsWith('.csv')) { setError('Choose a .csv file.'); return; }
    if (nextFile.size > 10 * 1024 * 1024) { setError('This CSV is larger than 10 MB. Choose a smaller file.'); return; }
    setBusy(true);
    try {
      const parsed = parseCsv(await nextFile.text());
      const normalized = normalizeInventory(parsed.rows);
      setFile(nextFile); setRows(normalized);
    } catch (cause) { setError(cause.message || 'Could not read this file.'); }
    finally { setBusy(false); }
  }
  function close(next) { setOpen(next); if (!next) { setFile(null); setRows(null); setError(''); if (inputRef.current) inputRef.current.value = ''; } }
  return <Dialog open={open} onOpenChange={close}>
    <Button variant="outline" size="sm" onClick={() => setOpen(true)}><FileUp size={15} /> Upload data</Button>
    <DialogContent aria-describedby="upload-description">
      <DialogHeader><DialogTitle>Upload inventory data</DialogTitle><DialogDescription id="upload-description">Choose a CSV file to preview and replace the inventory currently shown in this browser session.</DialogDescription></DialogHeader>
      <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={e => handleFile(e.target.files?.[0])} />
      <button type="button" className="upload-dropzone" onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}>
        {file ? <FileSpreadsheet size={24} /> : <UploadCloud size={24} />}
        <strong>{file ? file.name : 'Click to choose a CSV file'}</strong>
        <span>{busy ? 'Reading and checking rows…' : 'or drag and drop it here · CSV up to 10 MB'}</span>
      </button>
      <div className="upload-format"><strong>Expected columns</strong><p>Cleaned CSV: <code>publisher</code>, <code>platform_type</code>, <code>media_type</code>, <code>floor_cpm_inr</code>. Raw assignment CSV with <code>site_or_app</code> and <code>platform</code> is also supported. Reach, language, and other fields are optional.</p></div>
      {rows && <div className="upload-result"><Badge variant="success">Ready to use</Badge><span>{rows.length} rows checked</span><span>{file.name}</span></div>}
      {error && <div className="upload-error" role="alert">{error}</div>}
      <DialogFooter><Button variant="outline" onClick={() => close(false)}>Cancel</Button><Button disabled={!rows || busy} onClick={() => { onUpload(rows, file.name); close(false); }}><FileUp size={15} /> Use this data</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
