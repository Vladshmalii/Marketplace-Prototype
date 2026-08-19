// Small server-rendered filter field primitives used inside <FilterSidebar>.
// Everything is plain <input>/<select> so the enclosing <form method="get"> can
// submit without any client JS.
import { MagnifyingGlass } from "@phosphor-icons/react/ssr";

export function SearchField({ name, defaultValue, placeholder = "Поиск…" }: { name: string; defaultValue?: string; placeholder?: string }) {
  return (
    <div>
      <label className="n5-label" htmlFor={name}>
        Поиск
      </label>
      <div className="relative">
        <MagnifyingGlass
          size={16}
          weight="regular"
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
        />
        <input
          id={name}
          name={name}
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="n5-input pl-9"
        />
      </div>
    </div>
  );
}

export function CheckboxGroupField({
  legend,
  name,
  options,
  selected,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  selected: string[];
}) {
  return (
    <fieldset>
      <legend className="n5-label">{legend}</legend>
      <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
        {options.map((opt) => (
          <label key={opt.value} className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name={name}
              value={opt.value}
              defaultChecked={selected.includes(opt.value)}
              className="n5-checkbox h-3.5 w-3.5"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  placeholder = "Любой",
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="n5-label" htmlFor={name}>
        {label}
      </label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} className="n5-select">
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function RangeField({
  legend,
  minName,
  maxName,
  minDefault,
  maxDefault,
}: {
  legend: string;
  minName: string;
  maxName: string;
  minDefault?: string;
  maxDefault?: string;
}) {
  return (
    <div>
      <label className="n5-label">{legend}</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          name={minName}
          defaultValue={minDefault}
          placeholder="От"
          className="n5-input"
          min={0}
        />
        <span className="text-ink-faint">—</span>
        <input
          type="number"
          name={maxName}
          defaultValue={maxDefault}
          placeholder="До"
          className="n5-input"
          min={0}
        />
      </div>
    </div>
  );
}
