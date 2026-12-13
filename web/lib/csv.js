export function parseCsv(text) {
  const rows = [];
  let values = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') {
      value += '"';
      i++;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      values.push(value);
      if (values.some(Boolean)) rows.push(values);
      values = [];
      value = "";
    } else value += char;
  }
  if (value || values.length) {
    values.push(value);
    rows.push(values);
  }
  if (quoted)
    throw new Error(
      "The CSV has an unclosed quote. Check the file and try again.",
    );
  if (!rows.length)
    throw new Error(
      "This file is empty. Choose a CSV with a header and at least one data row.",
    );
  const headers = rows[0].map((header) => header.replace(/^\uFEFF/, "").trim());
  if (headers.some((header) => !header))
    throw new Error("Every CSV column needs a header.");
  const body = rows
    .slice(1)
    .filter((cells) => cells.some((cell) => cell.trim()));
  if (!body.length)
    throw new Error("This file has headers but no inventory rows.");
  return {
    headers,
    rows: body.map((cells) =>
      Object.fromEntries(headers.map((h, i) => [h, (cells[i] ?? "").trim()])),
    ),
  };
}

const pick = (row, ...keys) =>
  keys.map((key) => row[key]).find((value) => value != null && value !== "") ??
  "";
const fallback = "Not supplied";

export function normalizeInventory(rows) {
  return rows.map((row, index) => {
    const publisher = pick(
      row,
      "publisher",
      "site_or_app",
      "source_label",
      "publisher_name",
    );
    const floor = pick(row, "floor_cpm_inr", "floor_cpm", "floor");
    if (!publisher)
      throw new Error(
        `Row ${index + 2} is missing a publisher or site/app name.`,
      );
    if (floor === "" || !Number.isFinite(Number(floor)))
      throw new Error(`Row ${index + 2} needs a numeric floor_cpm_inr value.`);
    const rawFlags = pick(row, "quality_flags");
    const rawLanguages = pick(row, "languages_source", "language");
    return {
      source_row: String(pick(row, "source_row", "row") || index + 1),
      source_label: String(
        pick(
          row,
          "source_label",
          "site_or_app",
          "publisher",
          "publisher_name",
        ) || publisher,
      ),
      publisher: String(publisher),
      platform_type: String(pick(row, "platform_type", "platform") || fallback),
      environment: String(pick(row, "environment") || fallback),
      media_type: String(pick(row, "media_type", "media") || fallback),
      reach_m_source: String(
        pick(row, "reach_m_source", "reach_m", "reach") || "0",
      ),
      floor_cpm_inr: String(floor),
      languages_source: String(rawLanguages) || fallback,
      region: String(pick(row, "region") || fallback),
      age: String(pick(row, "age") || fallback),
      gender: String(pick(row, "gender") || fallback),
      reach_method: String(pick(row, "reach_method") || fallback),
      as_of: String(pick(row, "as_of") || fallback),
      review_status: String(pick(row, "review_status") || "Review required"),
      quality_flags: String(rawFlags || "UPLOAD_UNVERIFIED"),
    };
  });
}

const canonicalInventory = {
  "jiohotstar|mobile ott|app, ott": ["JioHotstar", "Mobile", "OTT app", "Video"],
  "jiohotstar|ctv|ctv": ["JioHotstar", "CTV", "CTV app", "Video"],
  "facebook.com|web|web/mweb": ["Facebook", "Web", "Web/mobile web", "Display"],
  "whatsapp.com|web|web/mweb": ["WhatsApp", "Web", "Web/mobile web", "Display"],
  "netflix|ctv|ctv": ["Netflix", "CTV", "CTV app", "Video"],
  "bhaskar.com|web|web/mweb": ["Dainik Bhaskar", "Web", "Web/mobile web", "Display"],
  "dainik bhaskar|app|app": ["Dainik Bhaskar", "Mobile", "Mobile app", "Display"],
  "zee news|app|app": ["Zee News", "Mobile", "Mobile app", "Display"],
  "ndtv.com|web|web/mweb": ["NDTV", "Web", "Web/mobile web", "Display"],
  "ndtv.in|web|web/mweb": ["NDTV", "Web", "Web/mobile web", "Display"],
  "ndtv|app|app": ["NDTV", "Mobile", "Mobile app", "Display"],
  "way2news|app|app": ["Way2News", "Mobile", "Mobile app", "Display"],
  "way2news - short news app|mobile ott|app, ott": ["Way2News", "Mobile", "Mobile app", "Video"],
  "dailyhunt.in|web|web/mweb": ["Dailyhunt", "Web", "Web/mobile web", "Display"],
  "roblox|app|app": ["Roblox", "Mobile", "Mobile app", "Unknown"],
  "sarkariresult.com|web|web/mweb": ["Sarkari Result", "Web", "Web/mobile web", "Display"],
};

const cleanLanguage = (value) => value.split(/[|+,;]/).map(part => part.trim()).filter(Boolean)
  .map(part => ({ hindi: "Hindi", english: "English", bengali: "Bengali", tamil: "Tamil", telugu: "Telugu", kannada: "Kannada", malayalam: "Malayalam", marathi: "Marathi", punjabi: "Punjabi", gujarati: "Gujarati", odia: "Odia", urdu: "Urdu" }[part.toLowerCase()] || part))
  .filter((part, index, parts) => parts.findIndex(item => item.toLowerCase() === part.toLowerCase()) === index)
  .join("|");

export function cleanInventory(rows) {
  const reachGroups = new Map();
  const cleaned = rows.map(row => {
    const key = `${row.source_label.trim().toLowerCase()}|${row.platform_type.trim().toLowerCase()}|${row.environment.trim().toLowerCase()}`;
    const [publisher, platform, environment, media] = canonicalInventory[key] || [
      row.publisher.trim().replace(/\s+/g, " "),
      row.platform_type.trim().replace(/\s+/g, " "),
      row.environment.trim().replace(/\s+/g, " "),
      row.media_type.trim().replace(/\s+/g, " "),
    ];
    const flags = new Set(row.quality_flags && row.quality_flags !== "NONE" ? row.quality_flags.split("|") : []);
    const source = row.source_label.trim().toLowerCase();
    if (source === "netflix") flags.add("COUNTRY_AND_AD_TIER_NOT_CONFIRMED");
    if (source === "whatsapp.com") flags.add("DOMAIN_IDENTITY_AND_AD_SELLABILITY_UNVERIFIED");
    if (source === "roblox") flags.add("FORMAT_CONFLICTS_WITH_VIDEO_APP_CONTEXT");
    if (source === "way2news - short news app") flags.add("FORMAT_CONFLICTS_WITH_NEWS_APP_CONTEXT");
    if (source.startsWith("ndtv")) flags.add("NDTV_VARIANT_AND_REACH_OVERLAP_UNRESOLVED");
    if (source.includes("bhaskar")) flags.add("PUBLISHER_VARIANT_AND_REACH_OVERLAP_UNRESOLVED");
    if (source === "jiohotstar") flags.add("DEVICE_REACH_OVERLAP_AND_MEASUREMENT_UNSPECIFIED");
    if (row.platform_type.toLowerCase().includes("ott") || media.toLowerCase() === "video") flags.add("APPROVED_BUNDLE_AND_VIDEO_PLACEMENT_UNSPECIFIED");
    if (!Number.isFinite(Number(row.reach_m_source)) || Number(row.reach_m_source) <= 0) flags.add("REACH_INVALID");
    if (!Number.isFinite(Number(row.floor_cpm_inr)) || Number(row.floor_cpm_inr) <= 0) flags.add("FLOOR_INVALID");
    const item = {
      ...row,
      publisher,
      platform_type: platform,
      environment,
      media_type: media,
      languages_source: cleanLanguage(row.languages_source),
      quality_flags: flags.size ? [...flags].join("|") : "NONE",
    };
    const reachKey = `${publisher.toLowerCase()}|${platform}|${media}`;
    if (!reachGroups.has(reachKey)) reachGroups.set(reachKey, []);
    reachGroups.get(reachKey).push(item);
    return item;
  });

  for (const row of cleaned) {
    const key = `${row.publisher.toLowerCase()}|${row.platform_type}|${row.media_type}`;
    if (reachGroups.get(key).length > 1) {
      const flags = new Set(row.quality_flags === "NONE" ? [] : row.quality_flags.split("|"));
      flags.add("POSSIBLE_DUPLICATE_REACH_DO_NOT_SUM");
      row.quality_flags = [...flags].join("|");
    }
    row.review_status = row.quality_flags === "NONE" ? "Normalized; unverified" : "Review required";
  }
  return cleaned;
}

export function summarizeCleaning(before, after) {
  const fields = ["publisher", "platform_type", "environment", "media_type", "languages_source"];
  const fieldCounts = Object.fromEntries(fields.map(field => [field, 0]));
  let rowsChanged = 0;
  let flagsAdded = 0;
  const examples = [];
  for (let i = 0; i < before.length; i++) {
    const beforeFlags = new Set(before[i].quality_flags === "NONE" ? [] : before[i].quality_flags.split("|"));
    const afterFlags = new Set(after[i].quality_flags === "NONE" ? [] : after[i].quality_flags.split("|"));
    for (const flag of afterFlags) if (!beforeFlags.has(flag)) flagsAdded++;
    let changed = false;
    const changes = [];
    for (const field of fields) {
      if (before[i][field] !== after[i][field]) {
        fieldCounts[field]++;
        changed = true;
        changes.push({ field, before: before[i][field], after: after[i][field] });
      }
    }
    if (changed) {
      rowsChanged++;
      if (examples.length < 3) examples.push({ publisher: after[i].publisher, changes });
    }
  }
  return { rowsChanged, fieldCounts, examples, flagsAdded };
}
