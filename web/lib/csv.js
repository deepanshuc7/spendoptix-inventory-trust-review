export function parseCsv(text) {
  const rows = []; let values = []; let value = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { value += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { values.push(value); value = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      values.push(value); if (values.some(Boolean)) rows.push(values); values = []; value = '';
    } else value += char;
  }
  if (value || values.length) { values.push(value); rows.push(values); }
  if (quoted) throw new Error('The CSV has an unclosed quote. Check the file and try again.');
  if (!rows.length) throw new Error('This file is empty. Choose a CSV with a header and at least one data row.');
  const headers = rows[0].map(header => header.replace(/^\uFEFF/, '').trim());
  if (headers.some(header => !header)) throw new Error('Every CSV column needs a header.');
  const body = rows.slice(1).filter(cells => cells.some(cell => cell.trim()));
  if (!body.length) throw new Error('This file has headers but no inventory rows.');
  return { headers, rows: body.map(cells => Object.fromEntries(headers.map((h, i) => [h, (cells[i] ?? '').trim()]))) };
}

const pick = (row, ...keys) => keys.map(key => row[key]).find(value => value != null && value !== '') ?? '';
const fallback = 'Not supplied';

export function normalizeInventory(rows) {
  return rows.map((row, index) => {
    const publisher = pick(row, 'publisher', 'site_or_app', 'source_label', 'publisher_name');
    const floor = pick(row, 'floor_cpm_inr', 'floor_cpm', 'floor');
    if (!publisher) throw new Error(`Row ${index + 2} is missing a publisher or site/app name.`);
    if (floor === '' || !Number.isFinite(Number(floor))) throw new Error(`Row ${index + 2} needs a numeric floor_cpm_inr value.`);
    const rawFlags = pick(row, 'quality_flags');
    const rawLanguages = pick(row, 'languages_source', 'language');
    return {
      source_row: String(pick(row, 'source_row', 'row') || index + 1),
      source_label: String(pick(row, 'source_label', 'site_or_app', 'publisher', 'publisher_name') || publisher),
      publisher: String(publisher),
      platform_type: String(pick(row, 'platform_type', 'platform') || fallback),
      environment: String(pick(row, 'environment') || fallback),
      media_type: String(pick(row, 'media_type', 'media') || fallback),
      reach_m_source: String(pick(row, 'reach_m_source', 'reach_m', 'reach') || '0'),
      floor_cpm_inr: String(floor),
      languages_source: String(rawLanguages).replace(/\s*,\s*/g, '|') || fallback,
      region: String(pick(row, 'region') || fallback),
      age: String(pick(row, 'age') || fallback),
      gender: String(pick(row, 'gender') || fallback),
      reach_method: String(pick(row, 'reach_method') || fallback),
      as_of: String(pick(row, 'as_of') || fallback),
      review_status: String(pick(row, 'review_status') || 'Review required'),
      quality_flags: String(rawFlags || 'UPLOAD_UNVERIFIED'),
    };
  });
}
