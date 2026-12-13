import React from 'react';
import { cn } from '../../lib/utils';
export function Table({ className, ...props }) { return <div className="ui-table-container"><table className={cn('ui-table', className)} {...props} /></div>; }
export function TableHeader(props) { return <thead {...props} />; }
export function TableBody(props) { return <tbody {...props} />; }
export function TableRow({ className, ...props }) { return <tr className={cn('ui-table-row', className)} {...props} />; }
export function TableHead({ className, ...props }) { return <th className={cn('ui-table-head', className)} {...props} />; }
export function TableCell({ className, ...props }) { return <td className={cn('ui-table-cell', className)} {...props} />; }
