import React from 'react';

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  value: string | string[];
  onValueChange: (value: string | string[]) => void;
  options: Option[];
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
}

export function Select({
  value,
  onValueChange,
  options,
  multiple = false,
  disabled = false,
  className = '',
  placeholder = 'Select an option'
}: SelectProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (multiple) {
      const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
      onValueChange(selectedOptions);
    } else {
      onValueChange(e.target.value);
    }
  };

  return (
    <select
      value={value}
      onChange={handleChange}
      multiple={multiple}
      disabled={disabled}
      className={`w-full h-10 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-transparent ${className}`}
    >
      {!multiple && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
} 