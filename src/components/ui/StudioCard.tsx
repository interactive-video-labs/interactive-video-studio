import React from 'react';

export interface StudioCardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  as?: 'section' | 'aside' | 'div';
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const StudioCard: React.FC<StudioCardProps> = ({
  title,
  subtitle,
  actions,
  as: Component = 'section',
  className = '',
  bodyClassName = '',
  children,
}) => {
  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <Component
      className={`bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col gap-2.5 ${className}`}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {title &&
              (typeof title === 'string' ? (
                <h3 className="font-semibold text-slate-100 truncate">{title}</h3>
              ) : (
                title
              ))}
            {subtitle && (
              <span className="text-slate-400 font-mono truncate">
                {subtitle}
              </span>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-1.5">{actions}</div>
          )}
        </div>
      )}

      {bodyClassName ? (
        <div className={bodyClassName}>{children}</div>
      ) : (
        children
      )}
    </Component>
  );
};

export interface InsetCardProps {
  className?: string;
  children: React.ReactNode;
}

export const InsetCard: React.FC<InsetCardProps> = ({
  className = '',
  children,
}) => (
  <div
    className={`bg-slate-950 border border-slate-800 rounded p-2 ${className}`}
  >
    {children}
  </div>
);