import React from "react";
import {
  BarChart3,
  Layers3,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { Card } from "./ui/card";

function Metric({ label, value, foot, icon: Icon, tone = "" }) {
  return (
    <Card className={`metric ${tone}`}>
      <div className="metric-label">
        {label}
        <span className="metric-icon">
          <Icon size={16} />
        </span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-foot">{foot}</div>
    </Card>
  );
}
export function MetricGrid({
  visibleCount,
  totalCount,
  reviewCount,
  floorMedian,
  platformCount,
  fmt,
}) {
  return (
    <div className="metric-grid">
      <Metric
        label="Visible inventory"
        value={visibleCount}
        foot={`of ${totalCount} source rows`}
        icon={Layers3}
        tone="metric-highlight"
      />
      <Metric
        label="Needs review"
        value={reviewCount}
        foot="rows with quality flags"
        icon={ShieldAlert}
        tone="metric-warning"
      />
      <Metric
        label="Median floor"
        value={floorMedian === null ? "—" : `₹${fmt(floorMedian)}`}
        foot="INR CPM · visible rows"
        icon={BarChart3}
      />
      <Metric
        label="Inventory types"
        value={platformCount}
        foot="web, mobile, and CTV"
        icon={SlidersHorizontal}
      />
    </div>
  );
}
