import React, { useEffect, useMemo, useState } from "react";
import { Check, Database } from "lucide-react";
import { AnalyticsSection, DataNotice } from "./components/AnalyticsSection";
import { AppHeader } from "./components/AppHeader";
import { InventoryTable } from "./components/InventoryTable";
import { MetricGrid } from "./components/MetricGrid";
import { normalizeInventory, parseCsv } from "./lib/csv";
import "./styles.css";
import "./components/ui/ui.css";

const fmt = (value) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(value);
const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};
const n = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export default function App() {
  const [inventory, setInventory] = useState([]);
  const [audience, setAudience] = useState([]);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("");
  const [media, setMedia] = useState("");
  const [quality, setQuality] = useState("");
  const [sort, setSort] = useState("source_row");
  const [expanded, setExpanded] = useState(null);
  const [dataName, setDataName] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/data/cleaned_inventory.csv"),
      fetch("/data/audience_split_review.csv"),
    ])
      .then(async ([inventoryResponse, audienceResponse]) => {
        if (!inventoryResponse.ok || !audienceResponse.ok)
          throw new Error("Data unavailable");
        return Promise.all([inventoryResponse.text(), audienceResponse.text()]);
      })
      .then(([inventoryText, audienceText]) => {
        setInventory(normalizeInventory(parseCsv(inventoryText).rows));
        setAudience(parseCsv(audienceText).rows);
      })
      .catch(() => setError(true));
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const rows = inventory.filter((row) => {
      const searchText = [
        row.publisher,
        row.source_label,
        row.platform_type,
        row.environment,
        row.media_type,
        row.languages_source,
        row.quality_flags,
      ]
        .join(" ")
        .toLowerCase();
      return (
        (!term || searchText.includes(term)) &&
        (!platform || row.platform_type === platform) &&
        (!media || row.media_type === media) &&
        (!quality ||
          (quality === "review"
            ? row.quality_flags !== "NONE"
            : row.quality_flags === "NONE"))
      );
    });
    rows.sort((a, b) =>
      sort === "floor_asc"
        ? n(a.floor_cpm_inr) - n(b.floor_cpm_inr)
        : sort === "floor_desc"
          ? n(b.floor_cpm_inr) - n(a.floor_cpm_inr)
          : sort === "reach_desc"
            ? n(b.reach_m_source) - n(a.reach_m_source)
            : n(a.source_row) - n(b.source_row),
    );
    return rows;
  }, [inventory, query, platform, media, quality, sort]);

  const reviewCount = visible.filter(
    (row) => row.quality_flags !== "NONE",
  ).length;
  const floorMedian = median(
    visible.map((row) => n(row.floor_cpm_inr)).filter(Boolean),
  );
  const platforms = [
    ...new Set(inventory.map((row) => row.platform_type)),
  ].sort();
  const mediaTypes = [
    ...new Set(inventory.map((row) => row.media_type)),
  ].sort();
  const platformCounts = [
    ...visible.reduce(
      (counts, row) =>
        counts.set(row.platform_type, (counts.get(row.platform_type) || 0) + 1),
      new Map(),
    ),
  ].sort((a, b) => b[1] - a[1]);
  const floorBins = [
    { label: "< ₹100", test: (value) => value < 100 },
    { label: "₹100–199", test: (value) => value >= 100 && value < 200 },
    { label: "₹200–499", test: (value) => value >= 200 && value < 500 },
    { label: "₹500+", test: (value) => value >= 500 },
  ].map((bin) => ({
    ...bin,
    count: visible.filter((row) => bin.test(n(row.floor_cpm_inr))).length,
  }));

  function resetFilters() {
    setQuery("");
    setPlatform("");
    setMedia("");
    setQuality("");
    setSort("source_row");
    setExpanded(null);
  }
  function replaceInventory(rows, name) {
    setInventory(rows);
    setDataName(name);
    setError(false);
    resetFilters();
  }

  return (
    <>
      <AppHeader
        dataName={dataName || "Sample inventory"}
        rowCount={inventory.length}
        onUpload={replaceInventory}
      />
      <main className="shell" id="top">
        <div className="page-heading">
          <div>
            <div className="eyebrow">
              <span /> INVENTORY INTELLIGENCE
            </div>
            <h1>Inventory overview</h1>
            <p className="subtitle">
              Explore sample supply, compare floor prices, and identify records
              that need validation.
            </p>
          </div>
          <div className="source-pill">
            <Database size={17} />
            <div>
              <strong>Source data</strong>
              <small>
                {dataName || "Planner console export"} ·{" "}
                {inventory.length || 16} records
              </small>
            </div>
            <span className="source-status">
              <Check size={12} />
            </span>
          </div>
        </div>
        <MetricGrid
          visibleCount={visible.length}
          totalCount={inventory.length}
          reviewCount={reviewCount}
          floorMedian={floorMedian}
          platformCount={new Set(visible.map((row) => row.platform_type)).size}
          fmt={fmt}
        />
        <DataNotice />
        <AnalyticsSection
          platformCounts={platformCounts}
          floorBins={floorBins}
          audience={audience}
          fmt={fmt}
        />
        <InventoryTable
          rows={visible}
          total={inventory.length}
          reviewCount={reviewCount}
          error={error}
          query={query}
          setQuery={setQuery}
          platform={platform}
          setPlatform={setPlatform}
          platforms={platforms}
          media={media}
          setMedia={setMedia}
          mediaTypes={mediaTypes}
          quality={quality}
          setQuality={setQuality}
          sort={sort}
          setSort={setSort}
          expanded={expanded}
          setExpanded={setExpanded}
          reset={resetFilters}
          dataName={dataName}
        />
        <footer className="footer">
          <span>
            <span className="footer-mark">✳</span> SpendOptix inventory review
          </span>
          <span>Current rows are unverified · Reach is not deduplicated</span>
        </footer>
      </main>
    </>
  );
}
