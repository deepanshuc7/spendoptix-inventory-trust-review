import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// Small RFC-4180-style CSV reader for this flat, quoted source export.
function parseCsv(text) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '"' && text[i + 1] === '"') {
      field += '"';
      i++;
    } else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [headers, ...data] = rows;
  return data.map((values) =>
    Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""])),
  );
}

function quote(value) {
  const s = String(value ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

const source = resolve(process.argv[2] ?? "data/raw_inventory.csv");
const destination = resolve(process.argv[3] ?? "data/cleaned_inventory.csv");
const records = parseCsv(await readFile(source, "utf8"));
const labels = new Map();
const canonical = {
  "jiohotstar|mobile ott|app, ott": [
    "JioHotstar",
    "Mobile",
    "OTT app",
    "Video",
  ],
  "jiohotstar|ctv|ctv": ["JioHotstar", "CTV", "CTV app", "Video"],
  "facebook.com|web|web/mweb": ["Facebook", "Web", "Web/mobile web", "Display"],
  "whatsapp.com|web|web/mweb": ["WhatsApp", "Web", "Web/mobile web", "Display"],
  "netflix|ctv|ctv": ["Netflix", "CTV", "CTV app", "Video"],
  "bhaskar.com|web|web/mweb": [
    "Dainik Bhaskar",
    "Web",
    "Web/mobile web",
    "Display",
  ],
  "dainik bhaskar|app|app": [
    "Dainik Bhaskar",
    "Mobile",
    "Mobile app",
    "Display",
  ],
  "zee news|app|app": ["Zee News", "Mobile", "Mobile app", "Display"],
  "ndtv.com|web|web/mweb": ["NDTV", "Web", "Web/mobile web", "Display"],
  "ndtv.in|web|web/mweb": ["NDTV", "Web", "Web/mobile web", "Display"],
  "ndtv|app|app": ["NDTV", "Mobile", "Mobile app", "Display"],
  "way2news|app|app": ["Way2News", "Mobile", "Mobile app", "Display"],
  "way2news - short news app|mobile ott|app, ott": [
    "Way2News",
    "Mobile",
    "Mobile app",
    "Video",
  ],
  "dailyhunt.in|web|web/mweb": [
    "Dailyhunt",
    "Web",
    "Web/mobile web",
    "Display",
  ],
  "roblox|app|app": ["Roblox", "Mobile", "Mobile app", "Unknown"],
  "sarkariresult.com|web|web/mweb": [
    "Sarkari Result",
    "Web",
    "Web/mobile web",
    "Display",
  ],
};

const output = records.map((record) => {
  const key = `${record.site_or_app.trim().toLowerCase()}|${record.platform.trim().toLowerCase()}|${record.environment.trim().toLowerCase()}`;
  const [publisher, device, environment, format] = canonical[key] ?? [
    record.site_or_app,
    "Unknown",
    "Unknown",
    "Unknown",
  ];
  const language = record.language
    .replace(/\s*\+\s*/g, ", ")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join("|");
  const reach = Number(record.reach_m),
    cpm = Number(record.floor_cpm_inr);
  const issues = [];
  if (record.site_or_app.toLowerCase() === "netflix")
    issues.push("COUNTRY_AND_AD_TIER_NOT_CONFIRMED");
  if (record.site_or_app.toLowerCase() === "whatsapp.com")
    issues.push("DOMAIN_IDENTITY_AND_AD_SELLABILITY_UNVERIFIED");
  if (record.site_or_app.toLowerCase() === "roblox")
    issues.push("FORMAT_CONFLICTS_WITH_VIDEO_APP_CONTEXT");
  if (record.site_or_app.toLowerCase() === "way2news - short news app")
    issues.push("FORMAT_CONFLICTS_WITH_NEWS_APP_CONTEXT");
  if (record.site_or_app.toLowerCase().startsWith("ndtv"))
    issues.push("NDTV_VARIANT_AND_REACH_OVERLAP_UNRESOLVED");
  if (record.site_or_app.toLowerCase().includes("bhaskar"))
    issues.push("PUBLISHER_VARIANT_AND_REACH_OVERLAP_UNRESOLVED");
  if (record.site_or_app.toLowerCase() === "jiohotstar")
    issues.push("DEVICE_REACH_OVERLAP_AND_MEASUREMENT_UNSPECIFIED");
  if (
    record.platform.toLowerCase().includes("ott") ||
    record.media_type.toLowerCase() === "video"
  )
    issues.push("APPROVED_BUNDLE_AND_VIDEO_PLACEMENT_UNSPECIFIED");
  if (!Number.isFinite(reach) || reach <= 0) issues.push("REACH_INVALID");
  if (!Number.isFinite(cpm) || cpm <= 0) issues.push("FLOOR_INVALID");
  const keyReach = `${publisher.toLowerCase()}|${device}|${format}`;
  if (!labels.has(keyReach)) labels.set(keyReach, []);
  labels.get(keyReach).push(reach);
  return {
    source_row: record.row,
    source_label: record.site_or_app,
    publisher,
    platform_type: device,
    environment,
    media_type: format,
    reach_m_source: reach,
    floor_cpm_inr: cpm,
    languages_source: language,
    region: "Not supplied",
    age: "Not supplied",
    gender: "Not supplied",
    reach_method: "Not supplied",
    as_of: "Not supplied",
    review_status: issues.length ? "Review required" : "Normalized; unverified",
    quality_flags: issues.length ? [...new Set(issues)].join("|") : "NONE",
  };
});

// Surface likely duplicate reach rows; never sum or collapse rows without a common measurement definition.
for (const item of output) {
  const key = `${item.publisher.toLowerCase()}|${item.platform_type}|${item.media_type}`;
  const matches = labels.get(key) ?? [];
  if (matches.length > 1)
    item.quality_flags += "|POSSIBLE_DUPLICATE_REACH_DO_NOT_SUM";
}

const headers = Object.keys(output[0] ?? {});
await writeFile(
  destination,
  `${headers.join(",")}\n${output.map((r) => headers.map((h) => quote(r[h])).join(",")).join("\n")}\n`,
);
console.log(`Wrote ${output.length} records to ${destination}`);
