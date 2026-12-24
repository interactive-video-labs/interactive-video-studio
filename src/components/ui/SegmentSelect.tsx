import React from 'react';
import type { IVLabsSegment } from '../../schema/ivlabsSchema';
import { SelectInput } from './FormField';
export interface SegmentSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  segments: IVLabsSegment[];
  emptyOptionLabel?: string;
  includeEmptyOption?: boolean;
  optionPrefix?: string;
}

export const SegmentSelect: React.FC<SegmentSelectProps> = ({
  segments,
  emptyOptionLabel = 'Select segment...',
  includeEmptyOption = true,
  optionPrefix = '',
  className = '',
  ...rest
}) => (
  <SelectInput className={className} {...rest}>
    {includeEmptyOption && <option value="">{emptyOptionLabel}</option>}
    {segments.map((seg) => (
      <option key={seg.id} value={seg.id}>
        {optionPrefix}
        {seg.title}
      </option>
    ))}
  </SelectInput>
);