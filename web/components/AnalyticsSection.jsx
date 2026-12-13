import React from "react";
import { AlertCircle, ArrowDownUp, BarChart3, CircleHelp } from "lucide-react";
import { Card } from "./ui/card";

export function DataNotice() {
  return (
    <div className="notice">
      <div className="notice-icon">
        <CircleHelp size={16} />
      </div>
      <div>
        <strong>Reach is not summed</strong>
        <span>
          The export has no measurement date or deduplication method, so totals
          could overstate unique audience.
        </span>
      </div>
      <span className="notice-tag">DATA NOTE</span>
    </div>
  );
}
export function AnalyticsSection({ platformCounts, floorBins, audience, fmt }) {
  const maxPlatform = Math.max(1, ...platformCounts.map(([, n]) => n));
  const maxFloor = Math.max(1, ...floorBins.map((bin) => bin.count));
  const groups = ["gender", "age", "income"].map((dimension) => ({
    dimension,
    label: { gender: "Gender", age: "Age", income: "Household income" }[
      dimension
    ],
    rows: audience.filter((r) => r.dimension === dimension),
  }));
  return (
    <>
      <div className="chart-grid">
        <Card className="chart-card">
          <div className="section-heading">
            <div>
              <div className="section-eyebrow">SUPPLY MIX</div>
              <h2>Records by platform</h2>
            </div>
            <div className="chart-icon">
              <BarChart3 size={16} />
            </div>
          </div>
          <p className="helper">
            Count of visible rows, not unique publishers.
          </p>
          <div className="bar-list">
            {platformCounts.length ? (
              platformCounts.map(([name, count]) => (
                <div className="bar-row" key={name}>
                  <span>{name}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(count / maxPlatform) * 100}%` }}
                    />
                  </div>
                  <b>{count}</b>
                </div>
              ))
            ) : (
              <p className="muted">No records match these filters.</p>
            )}
          </div>
        </Card>
        <Card className="chart-card">
          <div className="section-heading">
            <div>
              <div className="section-eyebrow">PRICING</div>
              <h2>Floor CPM distribution</h2>
            </div>
            <div className="chart-icon mint">
              <ArrowDownUp size={16} />
            </div>
          </div>
          <p className="helper">INR per thousand impressions · visible rows</p>
          <div className="floor-bars">
            {floorBins.map((bin) => (
              <div className="floor-bin" key={bin.label}>
                <b>{bin.count}</b>
                <div className="floor-track">
                  <div
                    style={{
                      height: `${Math.max(5, (bin.count / maxFloor) * 100)}%`,
                    }}
                  />
                </div>
                <span>{bin.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="audience-card">
        <div className="audience-intro">
          <div className="section-eyebrow">AUDIENCE PROFILE · TV9 HINDI</div>
          <h2>Who does this reach?</h2>
          <p className="helper">
            Sample split for 18M stated reach. Percentages lack a date and
            methodology.
          </p>
          <div className="audience-total">
            <span />
            <div>
              <strong>18M</strong>
              <small>stated reach</small>
            </div>
          </div>
        </div>
        <div className="audience-groups">
          {groups.map((group) => {
            const total =
              group.rows.reduce(
                (sum, row) => sum + Number(row.source_percent || 0),
                0,
              ) || 1;
            return (
              <div className="audience-group" key={group.dimension}>
                <h3>{group.label}</h3>
                {group.rows.map((row) => (
                  <div className="audience-row" key={row.category}>
                    <span>{row.category}</span>
                    <div className="audience-track">
                      <div
                        style={{
                          width: `${(Number(row.source_percent || 0) / total) * 100}%`,
                        }}
                      />
                    </div>
                    <b>{row.source_percent}%</b>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <div className="audience-foot">
          <AlertCircle size={14} />
          <span>
            Income bands add to 101%; likely rounding or a source error.
          </span>
        </div>
      </Card>
    </>
  );
}
