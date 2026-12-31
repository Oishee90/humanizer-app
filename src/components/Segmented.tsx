import { useId } from 'react';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  disabled?: boolean;
}

/** Radio buttons styled as tabs, so arrow keys and screen readers work natively. */
export function Segmented<T extends string>({ label, value, options, onChange, className = '', disabled }: Props<T>) {
  const name = useId();
  return (
    <fieldset className={`segmented ${className}`} disabled={disabled}>
      <legend>{label}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
