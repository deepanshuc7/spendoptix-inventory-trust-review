import React from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Filter,
  Hash,
  Layers3,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

const flagDescriptions = {
  DEVICE_REACH_OVERLAP_AND_MEASUREMENT_UNSPECIFIED:
    "Confirm reach overlap and the measurement basis across devices.",
  APPROVED_BUNDLE_AND_VIDEO_PLACEMENT_UNSPECIFIED:
    "Verify the approved app bundle and the exact video placement.",
  NDTV_VARIANT_AND_REACH_OVERLAP_UNRESOLVED:
    "Confirm which NDTV property is included and whether reach overlaps.",
  PUBLISHER_VARIANT_AND_REACH_OVERLAP_UNRESOLVED:
    "Confirm the publisher property and check for overlapping reach.",
  COUNTRY_AND_AD_TIER_NOT_CONFIRMED:
    "Confirm the available country and ad-supported tier.",
  DOMAIN_IDENTITY_AND_AD_SELLABILITY_UNVERIFIED:
    "Verify domain ownership and that the inventory is ad eligible.",
  FORMAT_CONFLICTS_WITH_VIDEO_APP_CONTEXT:
    "Check that the listed media format matches this app inventory.",
  FORMAT_CONFLICTS_WITH_NEWS_APP_CONTEXT:
    "Check that the listed media format matches this news app inventory.",
  UPLOAD_UNVERIFIED:
    "Imported row. Verify its values and supply before activation.",
};

function DetailField({ icon: Icon, label, value }) {
  const missing = !value || value === "Not supplied";
  return (
    <div className={`detail-field${missing ? " detail-field-missing" : ""}`}>
      <div className="detail-field-label"><Icon size={13} /><span>{label}</span></div>
      <strong>{missing ? "Not supplied" : value}</strong>
    </div>
  );
}

function ExpandedDetails({ row, flagged }) {
  const flags = flagged ? row.quality_flags.split("|").filter(Boolean) : [];
  return (
    <div className="expanded-view">
      <div className="expanded-header">
        <div className="expanded-heading">
          <span className="expanded-mark"><Layers3 size={16} /></span>
          <div><span className="expanded-kicker">INVENTORY RECORD · ROW {row.source_row}</span><strong>{row.source_label || row.publisher}</strong></div>
        </div>
        <Badge variant={flagged ? "warning" : "success"}><span />{flagged ? `${flags.length} review ${flags.length === 1 ? "item" : "items"}` : "No automated flags"}</Badge>
      </div>
      <div className="expanded-grid">
        <section className="expanded-section review-section">
          <div className="expanded-section-title"><span className="detail-section-icon review-icon"><ShieldCheck size={15} /></span><div><h3>Review signals</h3><p>Automated checks for this row</p></div></div>
          {flags.length ? <ul className="review-list">{flags.map(flag => <li key={flag}><span className="review-flag-icon"><AlertTriangle size={14} /></span><div><strong>{flagDescriptions[flag] || flag.replaceAll("_", " ").toLowerCase()}</strong><code>{flag.replaceAll("_", " ").toLowerCase()}</code></div></li>)}</ul> : <div className="all-clear"><CircleCheck size={16} /><span><strong>No automated flags</strong><small>This record still needs source verification.</small></span></div>}
          <div className="review-status-line"><span>Review status</span><Badge variant={flagged ? "warning" : "secondary"}>{row.review_status || "Review required"}</Badge></div>
        </section>
        <section className="expanded-section">
          <div className="expanded-section-title"><span className="detail-section-icon audience-icon"><Users size={15} /></span><div><h3>Targeting context</h3><p>Audience and geography fields</p></div></div>
          <div className="detail-fields"><DetailField icon={MapPin} label="Region" value={row.region} /><DetailField icon={Activity} label="Age" value={row.age} /><DetailField icon={Users} label="Gender" value={row.gender} /></div>
        </section>
        <section className="expanded-section">
          <div className="expanded-section-title"><span className="detail-section-icon source-icon"><Radio size={15} /></span><div><h3>Source & measurement</h3><p>How and when the value was reported</p></div></div>
          <div className="detail-fields"><DetailField icon={Layers3} label="Environment" value={row.environment} /><DetailField icon={Radio} label="Reach method" value={row.reach_method} /><DetailField icon={CalendarDays} label="Reported as of" value={row.as_of} /></div>
        </section>
      </div>
      <div className="expanded-note"><CircleHelp size={14} /><span>Flags indicate what needs checking. A clear status does not independently verify the publisher, deal, or audience figures.</span><span className="source-row-id"><Hash size={12} /> Source row {row.source_row}</span></div>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, placeholder }) {
  const items = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
  return (
    <Select
      value={value || "all"}
      onValueChange={(next) => onChange(next === "all" ? "" : next)}
    >
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {items.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function InventoryTable({
  rows,
  total,
  reviewCount,
  error,
  query,
  setQuery,
  platform,
  setPlatform,
  platforms,
  media,
  setMedia,
  mediaTypes,
  quality,
  setQuality,
  sort,
  setSort,
  expanded,
  setExpanded,
  reset,
  dataName,
}) {
  return (
    <section className="catalog">
      <div className="catalog-heading">
        <div>
          <div className="section-eyebrow">INVENTORY CATALOG</div>
          <h2>
            All inventory{" "}
            <Badge variant="secondary" className="count-chip">
              {rows.length}
            </Badge>
          </h2>
        </div>
        <div className="catalog-actions">
          {dataName && <span className="current-data">{dataName}</span>}
          <Button variant="outline" size="sm" onClick={reset}>
            <Filter size={14} /> Reset filters
          </Button>
        </div>
      </div>
      <Card className="table-card">
        <div className="filter-bar">
          <label className="search-box">
            <Search size={16} />
            <span className="sr-only">Search publisher or language</span>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search publisher or language..."
            />
          </label>
          <FilterSelect
            label="Platform"
            value={platform}
            onChange={setPlatform}
            options={platforms}
            placeholder="All platforms"
          />
          <FilterSelect
            label="Media type"
            value={media}
            onChange={setMedia}
            options={mediaTypes}
            placeholder="All media types"
          />
          <FilterSelect
            label="Review status"
            value={quality}
            onChange={setQuality}
            options={[
              { value: "review", label: "Needs review" },
              { value: "clear", label: "No flags" },
            ]}
            placeholder="Any status"
          />
          <FilterSelect
            label="Sort inventory"
            value={sort}
            onChange={setSort}
            options={[
              { value: "source_row", label: "Source order" },
              { value: "floor_asc", label: "Floor: low to high" },
              { value: "floor_desc", label: "Floor: high to low" },
              { value: "reach_desc", label: "Reach: high to low" },
            ]}
            placeholder="Source order"
          />
        </div>
        <div className="table-toolbar">
          <span>
            Showing <strong>{rows.length}</strong> of {total} inventory rows{" "}
            <span className="toolbar-divider">·</span> {reviewCount} need review
          </span>
          <span className="selection-hint">
            <ChevronRight size={13} /> Expand a row to inspect data quality
          </span>
        </div>
        {error ? (
          <div className="empty-state error-state">
            <AlertCircle size={19} />
            <strong>Couldn’t load the sample inventory.</strong>
            <span>
              Start the app from the repository root with{" "}
              <code>npm run dev</code>.
            </span>
          </div>
        ) : !rows.length ? (
          <div className="empty-state">
            <Search size={20} />
            <strong>No inventory matches these filters.</strong>
            <span>Try adjusting or resetting your filters.</span>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Publisher / property</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Media</TableHead>
                <TableHead className="number">Reach, M</TableHead>
                <TableHead className="number">Floor CPM</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Data status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const flagged = row.quality_flags !== "NONE";
                const isExpanded = expanded === row.source_row;
                return (
                  <React.Fragment key={`${row.source_row}-${row.publisher}`}>
                    <TableRow
                      className="inventory-row"
                      onClick={() =>
                        setExpanded(isExpanded ? null : row.source_row)
                      }
                    >
                      <TableCell>
                        <strong className="publisher">{row.publisher}</strong>
                        <span className="property-source">
                          {row.source_label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="platform-badge">
                          {row.platform_type}
                        </Badge>
                      </TableCell>
                      <TableCell>{row.media_type}</TableCell>
                      <TableCell className="number">
                        {Number(row.reach_m_source || 0).toLocaleString(
                          "en-IN",
                          { maximumFractionDigits: 1 },
                        )}
                      </TableCell>
                      <TableCell className="number">
                        ₹
                        {Number(row.floor_cpm_inr || 0).toLocaleString(
                          "en-IN",
                          { maximumFractionDigits: 1 },
                        )}
                      </TableCell>
                      <TableCell className="language">
                        {row.languages_source.split("|").join(", ")}
                      </TableCell>
                      <TableCell>
                        <Badge variant={flagged ? "warning" : "success"}>
                          <span />
                          {flagged ? "Needs review" : "No flags"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="row-toggle"
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} details for ${row.publisher}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpanded(isExpanded ? null : row.source_row);
                          }}
                        >
                          {isExpanded ? (
                            <ChevronDown size={15} />
                          ) : (
                            <ChevronRight size={15} />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="detail-row">
                        <TableCell colSpan="8">
                          <ExpandedDetails row={row} flagged={flagged} />
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </section>
  );
}
