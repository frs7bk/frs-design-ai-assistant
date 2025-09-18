import React from 'react';
import type { Option } from '../types';

interface OptionSelectorProps {
  label: string;
  id: string; // Make id more generic to be reusable
  options: Option[];
  value: string;
  onChange: (id: any, value: string) => void;
}

export const OptionSelector: React.FC<OptionSelectorProps> = ({ label, id, options, value, onChange }) => {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-secondary mb-1">
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        className="mt-1 block w-full pl-3 pr-10 py-2 text-base bg-base-300 border-gray-600 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm rounded-md text-text-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};
