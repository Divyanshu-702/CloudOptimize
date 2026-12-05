import React, { useState, forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

interface FloatingInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  id: string;
  label: string;
  value: string;
  error?: string | null;
  helperHint?: string | null;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const FloatingInput = forwardRef<HTMLInputElement, FloatingInputProps>(
  (
    {
      id,
      label,
      value,
      error,
      helperHint,
      leftIcon,
      rightSlot,
      type = 'text',
      className = '',
      onFocus,
      onBlur,
      disabled,
      ...rest
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const isFloating = focused || value.length > 0;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = error ? errorId : helperHint ? hintId : undefined;

    return (
      <div className="w-full">
        <div
          className={`relative flex items-center rounded-lg border bg-slate-950/75 backdrop-blur-sm transition-all duration-200 ${
            disabled ? 'opacity-60 cursor-not-allowed' : ''
          } ${
            error
              ? 'border-rose-500/80 ring-2 ring-rose-500/15'
              : focused
              ? 'border-blue-500/85 ring-2 ring-blue-500/20'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          {leftIcon && (
            <span
              className={`pl-3.5 pr-1 flex items-center pointer-events-none transition-colors duration-200 ${
                error
                  ? 'text-rose-400'
                  : focused
                  ? 'text-blue-400'
                  : 'text-slate-500'
              }`}
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <div className="relative flex-1 min-w-0">
            <input
              ref={ref}
              id={id}
              type={type}
              value={value}
              disabled={disabled}
              placeholder=" "
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
              onFocus={(e) => {
                setFocused(true);
                onFocus?.(e);
              }}
              onBlur={(e) => {
                setFocused(false);
                onBlur?.(e);
              }}
              className={`peer w-full bg-transparent pt-5 pb-2 text-sm text-slate-100 focus:outline-none ${
                leftIcon ? 'pl-2' : 'pl-3.5'
              } ${rightSlot ? 'pr-2' : 'pr-3.5'} ${className}`}
              {...rest}
            />
            <label
              htmlFor={id}
              className={`pointer-events-none absolute left-0 origin-left select-none transition-all duration-200 ${
                leftIcon ? 'ml-2' : 'ml-3.5'
              } ${
                isFloating
                  ? 'top-1.5 text-[11px] font-medium tracking-wide'
                  : 'top-1/2 -translate-y-1/2 text-sm'
              } ${
                error
                  ? 'text-rose-400'
                  : focused
                  ? 'text-blue-400'
                  : 'text-slate-400'
              }`}
            >
              {label}
            </label>
          </div>

          {rightSlot && (
            <div className="pr-2.5 pl-1 flex items-center shrink-0">{rightSlot}</div>
          )}
        </div>

        {/* Fixed-height validation slot prevents layout shifts during error transitions */}
        <div className="min-h-[20px] mt-1.5 px-0.5 flex items-center">
          {error ? (
            <p
              id={errorId}
              role="alert"
              className="flex items-center gap-1.5 text-xs text-rose-400 animate-auth-fade-in"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : helperHint ? (
            <p id={hintId} className="text-[11px] text-amber-400 animate-auth-fade-in">
              {helperHint}
            </p>
          ) : null}
        </div>
      </div>
    );
  }
);

FloatingInput.displayName = 'FloatingInput';
