import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AlertCircle, ArrowDownUp, ArrowRight, BarChart3, Check, ChevronDown, ChevronRight,
  CircleHelp, Database, Filter, Layers3, Search, ShieldAlert, SlidersHorizontal,
} from 'lucide-react';
import './styles.css';

function parseCsv(text) {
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
  const [headers, ...body] = rows;
  return body.map(cells => Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ''])));
}
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const fmt = value => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value);
const median = values => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b); const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
};

function Card({ className = '', children }) { return <section className={`card ${className}`}>{children}</section>; }
function Select({ value, onChange, label, children }) {
  return <label className="select-wrap"><span className="sr-only">{label}</span><select value={value} onChange={onChange}>{children}</select><ChevronDown size={15} /></label>;
}
function Metric({ label, value, foot, icon: Icon, tone = '' }) {
  return <Card className={`metric ${tone}`}><div className="metric-label">{label}<span className="metric-icon"><Icon size={16} /></span></div><div className="metric-value">{value}</div><div className="metric-foot">{foot}</div></Card>;
}

function App() {
  const [inventory, setInventory] = useState([]); const [audience, setAudience] = useState([]);
  const [error, setError] = useState(false); const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState(''); const [media, setMedia] = useState('');
  const [quality, setQuality] = useState(''); const [sort, setSort] = useState('source_row');
  const [expanded, setExpanded] = useState(null);
  useEffect(() => {
    Promise.all([fetch('/data/cleaned_inventory.csv'), fetch('/data/audience_split_review.csv')])
      .then(async ([a, b]) => { if (!a.ok || !b.ok) throw new Error('Data unavailable'); return Promise.all([a.text(), b.text()]); })
      .then(([a, b]) => { setInventory(parseCsv(a)); setAudience(parseCsv(b)); })
      .catch(() => setError(true));
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = inventory.filter(row => {
      const text = [row.publisher, row.source_label, row.platform_type, row.environment, row.media_type, row.languages_source, row.quality_flags].join(' ').toLowerCase();
      return (!q || text.includes(q)) && (!platform || row.platform_type === platform)
        && (!media || row.media_type === media)
        && (!quality || (quality === 'review' ? row.quality_flags !== 'NONE' : row.quality_flags === 'NONE'));
    });
    rows.sort((a, b) => sort === 'floor_asc' ? num(a.floor_cpm_inr) - num(b.floor_cpm_inr)
      : sort === 'floor_desc' ? num(b.floor_cpm_inr) - num(a.floor_cpm_inr)
        : sort === 'reach_desc' ? num(b.reach_m_source) - num(a.reach_m_source) : num(a.source_row) - num(b.source_row));
    return rows;
  }, [inventory, query, platform, media, quality, sort]);
  const reviewCount = visible.filter(r => r.quality_flags !== 'NONE').length;
  const floorMedian = median(visible.map(r => num(r.floor_cpm_inr)).filter(Boolean));
  const platforms = [...new Set(inventory.map(r => r.platform_type))].sort();
  const mediaTypes = [...new Set(inventory.map(r => r.media_type))].sort();
  const platformCounts = [...visible.reduce((m, r) => m.set(r.platform_type, (m.get(r.platform_type) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  const floorBins = [
    { label: '< ₹100', test: n => n < 100 }, { label: '₹100–199', test: n => n >= 100 && n < 200 },
    { label: '₹200–499', test: n => n >= 200 && n < 500 }, { label: '₹500+', test: n => n >= 500 },
  ].map(bin => ({ ...bin, count: visible.filter(r => bin.test(num(r.floor_cpm_inr))).length }));
  const maxPlatform = Math.max(1, ...platformCounts.map(([, n]) => n));
  const maxFloor = Math.max(1, ...floorBins.map(bin => bin.count));
  const groupedAudience = ['gender', 'age', 'income'].map(dimension => ({
    dimension, label: { gender: 'Gender', age: 'Age', income: 'Household income' }[dimension],
    rows: audience.filter(r => r.dimension === dimension),
  }));
  function reset() { setQuery(''); setPlatform(''); setMedia(''); setQuality(''); setSort('source_row'); }

  return <>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark"><i /><i /><i /></span><span>spend<span className="brand-accent">optix</span></span><span className="brand-divider" /><span className="brand-product">Inventory explorer</span></a><div className="workspace"><span className="online-dot" /> Sample workspace <span className="workspace-sep">/</span> India</div></header>
    <main className="shell" id="top">
      <div className="page-heading"><div><div className="eyebrow"><span /> INVENTORY INTELLIGENCE</div><h1>Inventory overview</h1><p className="subtitle">Explore sample supply, compare floor prices, and identify records that need validation.</p></div><div className="source-pill"><Database size={17} /><div><strong>Source data</strong><small>Planner console export · {inventory.length || 16} records</small></div><span className="source-status"><Check size={12} /></span></div></div>

      <div className="metric-grid"><Metric label="Visible inventory" value={visible.length} foot={`of ${inventory.length} source rows`} icon={Layers3} tone="metric-highlight" /><Metric label="Needs review" value={reviewCount} foot="rows with quality flags" icon={ShieldAlert} tone="metric-warning" /><Metric label="Median floor" value={floorMedian === null ? '—' : `₹${fmt(floorMedian)}`} foot="INR CPM · visible rows" icon={BarChart3} /><Metric label="Inventory types" value={new Set(visible.map(r => r.platform_type)).size} foot="web, mobile, and CTV" icon={SlidersHorizontal} /></div>

      <div className="notice"><div className="notice-icon"><CircleHelp size={16} /></div><div><strong>Reach is not summed</strong><span>The export has no measurement date or deduplication method, so totals could overstate unique audience.</span></div><span className="notice-tag">DATA NOTE</span></div>

      <div className="chart-grid"><Card className="chart-card"><div className="section-heading"><div><div className="section-eyebrow">SUPPLY MIX</div><h2>Records by platform</h2></div><div className="chart-icon"><BarChart3 size={16} /></div></div><p className="helper">Count of visible rows, not unique publishers.</p><div className="bar-list">{platformCounts.length ? platformCounts.map(([name, count]) => <div className="bar-row" key={name}><span>{name}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${count / maxPlatform * 100}%` }} /></div><b>{count}</b></div>) : <p className="muted">No records match these filters.</p>}</div></Card>
        <Card className="chart-card"><div className="section-heading"><div><div className="section-eyebrow">PRICING</div><h2>Floor CPM distribution</h2></div><div className="chart-icon mint"><ArrowDownUp size={16} /></div></div><p className="helper">INR per thousand impressions · visible rows</p><div className="floor-bars">{floorBins.map(bin => <div className="floor-bin" key={bin.label}><b>{bin.count}</b><div className="floor-track"><div style={{ height: `${Math.max(5, bin.count / maxFloor * 100)}%` }} /></div><span>{bin.label}</span></div>)}</div></Card></div>

      <Card className="audience-card"><div className="audience-intro"><div className="section-eyebrow">AUDIENCE PROFILE · TV9 HINDI</div><h2>Who does this reach?</h2><p className="helper">Sample split for 18M stated reach. Percentages lack a date and methodology.</p><div className="audience-total"><span /><div><strong>18M</strong><small>stated reach</small></div></div></div><div className="audience-groups">{groupedAudience.map(group => {
          const total = group.rows.reduce((sum, row) => sum + num(row.source_percent), 0) || 1;
          return <div className="audience-group" key={group.dimension}><h3>{group.label}</h3>{group.rows.map(row => <div className="audience-row" key={row.category}><span>{row.category}</span><div className="audience-track"><div style={{ width: `${num(row.source_percent) / total * 100}%` }} /></div><b>{row.source_percent}%</b></div>)}</div>;
        })}</div><div className="audience-foot"><AlertCircle size={14} /><span>Income bands add to 101%; likely rounding or a source error.</span></div></Card>

      <section className="catalog"><div className="catalog-heading"><div><div className="section-eyebrow">INVENTORY CATALOG</div><h2>All inventory <span className="count-chip">{visible.length}</span></h2></div><button className="button button-ghost" onClick={reset}><Filter size={14} /> Reset filters</button></div>
        <Card className="table-card"><div className="filter-bar"><label className="search-box"><Search size={16} /><span className="sr-only">Search publisher or language</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search publisher or language..." /></label><Select label="Platform" value={platform} onChange={e => setPlatform(e.target.value)}><option value="">All platforms</option>{platforms.map(v => <option key={v}>{v}</option>)}</Select><Select label="Media type" value={media} onChange={e => setMedia(e.target.value)}><option value="">All media types</option>{mediaTypes.map(v => <option key={v}>{v}</option>)}</Select><Select label="Review status" value={quality} onChange={e => setQuality(e.target.value)}><option value="">Any status</option><option value="review">Needs review</option><option value="clear">No flags</option></Select><Select label="Sort inventory" value={sort} onChange={e => setSort(e.target.value)}><option value="source_row">Source order</option><option value="floor_asc">Floor: low to high</option><option value="floor_desc">Floor: high to low</option><option value="reach_desc">Reach: high to low</option></Select></div>
          <div className="table-toolbar"><span>Showing <strong>{visible.length}</strong> of {inventory.length} inventory rows <span className="toolbar-divider">·</span> {reviewCount} need review</span><span className="selection-hint"><ChevronRight size={13} /> Expand a row to inspect data quality</span></div>
          {error ? <div className="empty-state error-state"><AlertCircle size={19} /><strong>Couldn’t load the sample inventory.</strong><span>Start the app from the repository root with <code>npm run dev</code>.</span></div> : !visible.length ? <div className="empty-state"><Search size={20} /><strong>No inventory matches these filters.</strong><span>Try adjusting or resetting your filters.</span></div> : <div className="table-scroll"><table><thead><tr><th>Publisher / property</th><th>Platform</th><th>Media</th><th className="number">Reach, M</th><th className="number">Floor CPM</th><th>Language</th><th>Data status</th><th /></tr></thead><tbody>{visible.map(row => {
            const flagged = row.quality_flags !== 'NONE'; const isExpanded = expanded === row.source_row;
            return <React.Fragment key={row.source_row}><tr className="inventory-row" onClick={() => setExpanded(isExpanded ? null : row.source_row)}><td><strong className="publisher">{row.publisher}</strong><span className="property-source">{row.source_label}</span></td><td><span className="platform-badge">{row.platform_type}</span></td><td>{row.media_type}</td><td className="number">{fmt(num(row.reach_m_source))}</td><td className="number">₹{fmt(num(row.floor_cpm_inr))}</td><td className="language">{row.languages_source.split('|').join(', ')}</td><td><span className={`status-badge ${flagged ? 'needs-review' : 'clear'}`}><span />{flagged ? 'Needs review' : 'No flags'}</span></td><td><button className="row-toggle" aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${row.publisher}`} onClick={e => { e.stopPropagation(); setExpanded(isExpanded ? null : row.source_row); }}>{isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button></td></tr>{isExpanded && <tr className="detail-row"><td colSpan="8"><div className="detail-content"><div><span className="detail-label">Data quality</span>{flagged ? <div className="flag-list">{row.quality_flags.split('|').map(flag => <span key={flag} className="flag-chip">{flag.replaceAll('_', ' ').toLowerCase()}</span>)}</div> : <p>No automated flags; record remains unverified.</p>}<p>Status: {row.review_status}</p></div><div><span className="detail-label">Missing targeting / provenance</span><p>Region: {row.region} · Age: {row.age} · Gender: {row.gender}<br />Reach method: {row.reach_method} · As of: {row.as_of}</p></div></div></td></tr>}</React.Fragment>;
          })}</tbody></table></div>}
        </Card>
      </section>
      <footer className="footer"><span><span className="footer-mark">✳</span> SpendOptix inventory review</span><span>Sample values are unverified · Reach is not deduplicated</span></footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
