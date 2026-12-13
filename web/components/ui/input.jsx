import React from 'react';
import { cn } from '../../lib/utils';
export const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => <input ref={ref} type={type} className={cn('ui-input', className)} {...props} />);
Input.displayName = 'Input';
