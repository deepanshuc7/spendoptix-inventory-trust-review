const inventoryUrl = '/data/cleaned_inventory.csv';
const audienceUrl = '/data/audience_split_review.csv';
const rowFields = [
  'source_row', 'source_label', 'publisher', 'platform_type', 'environment', 'media_type',
  'reach_m_source', 'floor_cpm_inr', 'languages_source', 'region', 'age', 'gender',
  'reach_method', 'as_of', 'review_status', 'quality_flags',
];

const byId = id => document.getElementById(id);
const elements = {
  tbody: byId('inventory-body'), search: byId('search-input'), platform: byId('platform-filter'),
  media: byId('media-filter'), quality: byId('quality-filter'), sort: byId('sort-select'),
  count: byId('result-count'), summary: byId('table-summary'), empty: byId('empty-state'),
  loadError: byId('load-error'),
};

function parseCsv(text) {
  const rows = [];
  let values = [], value = '', insideQuotes = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (insideQuotes && char === '"' && text[index + 1] === '"') {
      value += '"'; index++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === ',' && !insideQuotes) {
      values.push(value); value = '';
    } else if ((char === '\n' || char === '\r') && !insideQuotes) {
      if (char === '\r' && text[index + 1] === '\n') index++;
      values.push(value);
      if (values.some(Boolean)) rows.push(values);
      values = []; value = '';
    } else value += char;
  }
  if (value || values.length) { values.push(value); rows.push(values); }
  const [headers, ...body] = rows;
  return body.map(cells => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ''])));
}

function escapeHtml(input) {
  return String(input ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function formatReach(value) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value);
}

function fillSelect(select, values, firstLabel) {
  for (const value of values) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
  select.setAttribute('aria-label', firstLabel);
}

function getVisibleRows() {
  const query = elements.search.value.trim().toLowerCase();
  let rows = inventory.filter(row => {
    const qualityMatches = elements.quality.value === ''
      || (elements.quality.value === 'review' ? row.quality_flags !== 'NONE' : row.quality_flags === 'NONE');
    const searchable = [row.publisher, row.source_label, row.platform_type, row.environment,
      row.media_type, row.languages_source, row.quality_flags].join(' ').toLowerCase();
    return (!query || searchable.includes(query))
      && (!elements.platform.value || row.platform_type === elements.platform.value)
      && (!elements.media.value || row.media_type === elements.media.value)
      && qualityMatches;
  });
  if (elements.sort.value === 'floor_asc') rows.sort((a, b) => number(a.floor_cpm_inr) - number(b.floor_cpm_inr));
  else if (elements.sort.value === 'floor_desc') rows.sort((a, b) => number(b.floor_cpm_inr) - number(a.floor_cpm_inr));
  else if (elements.sort.value === 'reach_desc') rows.sort((a, b) => number(b.reach_m_source) - number(a.reach_m_source));
  else rows.sort((a, b) => number(a.source_row) - number(b.source_row));
  return rows;
}

function renderMetrics(rows) {
  byId('metric-visible').textContent = rows.length;
  byId('metric-total').textContent = inventory.length;
  byId('metric-review').textContent = rows.filter(row => row.quality_flags !== 'NONE').length;
  const currentMedian = median(rows.map(row => number(row.floor_cpm_inr)).filter(Boolean));
  byId('metric-floor').textContent = currentMedian === null ? '—' : `₹${formatReach(currentMedian)}`;
  byId('metric-platforms').textContent = new Set(rows.map(row => row.platform_type)).size;
}

function renderPlatformChart(rows) {
  const counts = new Map();
  for (const row of rows) counts.set(row.platform_type, (counts.get(row.platform_type) ?? 0) + 1);
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const max = Math.max(1, ...entries.map(([, count]) => count));
  byId('platform-chart').innerHTML = entries.length
    ? entries.map(([label, count]) => `<div class="chart-row"><span>${escapeHtml(label)}</span><div class="chart-track"><div class="chart-fill" style="width:${(count / max) * 100}%"></div></div><span class="chart-count">${count}</span></div>`).join('')
    : '<span class="chart-count">No records match these filters.</span>';
}

function renderFloorChart(rows) {
  const bins = [
    { label: '< ₹100', test: value => value < 100 },
    { label: '₹100–199', test: value => value >= 100 && value < 200 },
    { label: '₹200–499', test: value => value >= 200 && value < 500 },
    { label: '₹500+', test: value => value >= 500 },
  ].map(bin => ({ ...bin, count: rows.filter(row => bin.test(number(row.floor_cpm_inr))).length }));
  const max = Math.max(1, ...bins.map(bin => bin.count));
  byId('floor-chart').innerHTML = bins.map(bin => `
    <div class="floor-bin"><span class="floor-count">${bin.count}</span>
      <div class="floor-column-wrap"><div class="floor-column" style="height:${Math.max(4, bin.count / max * 100)}%"></div></div>
      <span class="floor-bin-label">${bin.label}</span>
    </div>`).join('');
}

function renderSummary(rows) {
  elements.count.textContent = rows.length;
  const flagged = rows.filter(row => row.quality_flags !== 'NONE').length;
  elements.summary.textContent = `${rows.length} ${rows.length === 1 ? 'row' : 'rows'} shown · ${flagged} need review · sorted by ${sortLabel()}`;
  elements.empty.hidden = rows.length !== 0;
  elements.tbody.hidden = rows.length === 0;
}

function sortLabel() {
  return ({ source_row: 'source order', floor_asc: 'floor, low to high', floor_desc: 'floor, high to low', reach_desc: 'reach, high to low' })[elements.sort.value];
}

function detailMarkup(row) {
  const flags = row.quality_flags === 'NONE'
    ? '<span class="detail-value">No automated flags; record remains unverified.</span>'
    : `<div class="flag-list">${row.quality_flags.split('|').map(flag => `<span class="flag-chip">${escapeHtml(flag.replaceAll('_', ' ').toLowerCase())}</span>`).join('')}</div>`;
  return `<tr class="detail-row" data-detail-for="${escapeHtml(row.source_row)}" hidden><td colspan="8"><div class="detail-content">
    <div><p class="detail-label">Data quality</p>${flags}<p class="detail-value" style="margin-top:7px">Status: ${escapeHtml(row.review_status)}</p></div>
    <div><p class="detail-label">Missing targeting / provenance</p><p class="detail-value">Region: ${escapeHtml(row.region)} · Age: ${escapeHtml(row.age)} · Gender: ${escapeHtml(row.gender)}<br>Reach method: ${escapeHtml(row.reach_method)} · As of: ${escapeHtml(row.as_of)}</p></div>
  </div></td></tr>`;
}

function renderTable(rows) {
  if (!rows.length) {
    elements.tbody.innerHTML = '';
    return;
  }
  elements.tbody.innerHTML = rows.map(row => {
    const flagged = row.quality_flags !== 'NONE';
    return `<tr class="inventory-row">
      <td class="property-cell"><span class="property-name">${escapeHtml(row.publisher)}</span><span class="property-source">${escapeHtml(row.source_label)}</span></td>
      <td class="platform-cell"><span class="platform-tag">${escapeHtml(row.platform_type)}</span></td>
      <td class="media-cell">${escapeHtml(row.media_type)}</td>
      <td class="number-cell reach-value">${formatReach(number(row.reach_m_source))}</td>
      <td class="number-cell">₹${formatReach(number(row.floor_cpm_inr))}</td>
      <td class="language-cell">${escapeHtml(row.languages_source.split('|').join(', '))}</td>
      <td><span class="status-badge ${flagged ? 'status-review' : 'status-clear'}">${flagged ? 'Needs review' : 'No flags'}</span></td>
      <td class="details-cell"><button class="detail-toggle" type="button" aria-label="Inspect ${escapeHtml(row.publisher)} row ${escapeHtml(row.source_row)}" aria-expanded="false">⌄</button></td>
    </tr>${detailMarkup(row)}`;
  }).join('');
}

function renderInventory() {
  const rows = getVisibleRows();
  renderMetrics(rows);
  renderPlatformChart(rows);
  renderFloorChart(rows);
  renderSummary(rows);
  renderTable(rows);
}

function renderAudience(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.dimension)) groups.set(row.dimension, []);
    groups.get(row.dimension).push(row);
  }
  const order = ['gender', 'age', 'income'];
  const labels = { gender: 'Gender', age: 'Age', income: 'Household income' };
  byId('audience-groups').innerHTML = order.map(dimension => {
    const values = groups.get(dimension) ?? [];
    const denominator = values.reduce((total, row) => total + number(row.source_percent), 0) || 1;
    return `<section class="audience-group"><h3>${labels[dimension]}</h3>${values.map(row => {
      const width = number(row.source_percent) / denominator * 100;
      return `<div class="audience-line"><span>${escapeHtml(row.category)}</span><span class="audience-track"><span class="audience-fill" style="display:block;width:${width}%"></span></span><span class="audience-percent">${escapeHtml(row.source_percent)}%</span></div>`;
    }).join('')}</section>`;
  }).join('');
}

async function load() {
  try {
    const [inventoryResponse, audienceResponse] = await Promise.all([fetch(inventoryUrl), fetch(audienceUrl)]);
    if (!inventoryResponse.ok || !audienceResponse.ok) throw new Error('A project data file could not be loaded.');
    inventory = parseCsv(await inventoryResponse.text());
    const audience = parseCsv(await audienceResponse.text());
    if (!inventory.length || rowFields.some(field => !(field in inventory[0]))) throw new Error('The inventory file does not have the expected columns.');
    const unique = field => [...new Set(inventory.map(row => row[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    fillSelect(elements.platform, unique('platform_type'), 'Platform');
    fillSelect(elements.media, unique('media_type'), 'Media type');
    renderAudience(audience);
    renderInventory();
  } catch (error) {
    console.error(error);
    elements.loadError.hidden = false;
    elements.tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Inventory data could not be loaded.</td></tr>';
    elements.summary.textContent = 'Data unavailable';
  }
}

let inventory = [];

for (const control of [elements.search, elements.platform, elements.media, elements.quality, elements.sort]) {
  control.addEventListener(control.tagName === 'INPUT' ? 'input' : 'change', renderInventory);
}

byId('reset-filters').addEventListener('click', () => {
  elements.search.value = '';
  elements.platform.value = '';
  elements.media.value = '';
  elements.quality.value = '';
  elements.sort.value = 'source_row';
  renderInventory();
  elements.search.focus();
});

elements.tbody.addEventListener('click', event => {
  const button = event.target.closest('.detail-toggle');
  if (!button) return;
  const detailRow = button.closest('tr').nextElementSibling;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  detailRow.hidden = expanded;
  button.textContent = expanded ? '⌄' : '⌃';
});

load();
