/** 같은 결과를 보는 방법을 고른다. */
export function ViewSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  /** null이면 고른 것이 없다. */
  value: T | null;
  onChange: (value: T) => void;
  /** 좁은 칸에 넣는 크기 */
  compact?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-1 rounded-xl bg-track p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
          className={`min-h-12 flex-1 rounded-lg font-bold whitespace-nowrap ${
            compact ? 'px-1.5 text-base short:min-h-10' : 'px-3 text-xl sm:px-4'
          } disabled:opacity-50 ${
            value === option.value ? 'bg-surface text-ink' : 'text-ink-soft'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
