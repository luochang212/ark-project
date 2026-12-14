import { Select } from "@endfield-ui/react";
import type { LucideIcon } from "lucide-react";

type Props = {
  label: string;
  value: number | null;
  options: { value: number; label: string }[];
  onChange: (value: number) => void;
  placeholder?: string;
  icon?: LucideIcon;
};

export function Dropdown({ label, value, options, onChange, placeholder, icon: Icon }: Props) {
  return (
    <div className="dropdown">
      {Icon && <Icon aria-hidden="true" />}
      <Select
        className="dropdown-field"
        variant="outline"
        size="sm"
        aria-label={label}
        disabled={!options.length}
        placeholder={placeholder}
        value={value === null ? null : String(value)}
        items={options.map((option) => ({ ...option, value: String(option.value) }))}
        onValueChange={(next) => onChange(Number(next))}
      />
    </div>
  );
}
