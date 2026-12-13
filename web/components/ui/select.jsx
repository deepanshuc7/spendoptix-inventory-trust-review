import React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Select = SelectPrimitive.Root;
export function SelectTrigger({ className, children, ...props }) {
  return <SelectPrimitive.Trigger className={cn('ui-select-trigger', className)} {...props}>{children}<SelectPrimitive.Icon asChild><ChevronDown size={14} /></SelectPrimitive.Icon></SelectPrimitive.Trigger>;
}
export function SelectValue(props) { return <SelectPrimitive.Value {...props} />; }
export function SelectContent({ className, children, position = 'popper', ...props }) {
  return <SelectPrimitive.Portal><SelectPrimitive.Content className={cn('ui-select-content', className)} position={position} {...props}><SelectPrimitive.Viewport className="ui-select-viewport">{children}</SelectPrimitive.Viewport></SelectPrimitive.Content></SelectPrimitive.Portal>;
}
export function SelectItem({ className, children, ...props }) {
  return <SelectPrimitive.Item className={cn('ui-select-item', className)} {...props}><SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator className="ui-select-indicator"><Check size={14} /></SelectPrimitive.ItemIndicator></SelectPrimitive.Item>;
}
