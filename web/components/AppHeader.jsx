import React from "react";
import { Database } from "lucide-react";
import { Badge } from "./ui/badge";
import { DataUploadDialog } from "./DataUploadDialog";

export function AppHeader({ dataName, rowCount, onUpload }) {
  return (
    <header className="topbar">
      <a className="brand" href="#top">
        <span className="brand-mark">
          <i />
          <i />
          <i />
        </span>
        <span>
          spend<span className="brand-accent">optix</span>
        </span>
        <span className="brand-divider" />
        <span className="brand-product">Inventory explorer</span>
      </a>
      <div className="header-actions">
        <div className="workspace">
          <span className="online-dot" /> Sample workspace{" "}
          <span className="workspace-sep">/</span> India
        </div>
        <DataUploadDialog onUpload={onUpload} />
      </div>
      <div className="mobile-source">
        <Database size={15} /> {dataName}{" "}
        <Badge variant="outline">{rowCount}</Badge>
      </div>
    </header>
  );
}
