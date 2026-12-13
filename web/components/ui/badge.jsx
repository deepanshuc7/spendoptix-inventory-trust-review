import React from 'react';
import { cn } from '../../lib/utils';
export function Badge({ variant = 'secondary', className, ...props }) { return <span className={cn('ui-badge', `ui-badge-${variant}`, className)} {...props} />; }
