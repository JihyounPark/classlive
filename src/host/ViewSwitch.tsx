/** 같은 결과를 보는 방법을 고른다. */
export function ViewSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-1 rounded-xl bg-track p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-12 flex-1 rounded-lg whitespace-nowrap px-3 text-xl sm:px-4 font-bold ${
            value === option.value ? 'bg-surface text-ink' : 'text-ink-soft'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
