const KINDS = [
  { value: "master", label: "Master topic", hint: "Where an exploration starts" },
  { value: "child", label: "Child topic", hint: "Found along the way" },
];

/** The Master / Child toggle. Child is the default. Submitted under `kind`. */
export function TopicKind({ isMaster = false }: { isMaster?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="label mb-2">Topic type</legend>
      <div className="grid grid-cols-2 gap-1 rounded-[4px] bg-bg p-1">
        {KINDS.map((kind) => (
          <label
            key={kind.value}
            className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-[4px] px-2 py-2 text-center text-muted hover:text-ink has-checked:bg-chip has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-white"
          >
            <input type="radio" name="kind" value={kind.value} defaultChecked={(kind.value === "master") === isMaster} className="sr-only" />
            <span className="text-sm font-semibold">{kind.label}</span>
            <span className="text-xs">{kind.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
