import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  label: string;
  description?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}

export function Select<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
  disabled,
}: SelectProps<T>) {
  const id = useId();

  return (
    <div className={`setting-row select-row ${disabled ? 'is-disabled' : ''}`}>
      <div className="setting-row-copy">
        <label htmlFor={id} className="setting-label">
          {label}
        </label>
        {description ? <p className="setting-description">{description}</p> : null}
      </div>
      <div className="select-wrap">
        <select
          id={id}
          className="select-control"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" size={15} strokeWidth={1.7} />
      </div>
    </div>
  );
}
