"use client";

export function DeleteConcept({ title, action }: { title: string; action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Delete "${title}"? Its connections go with it. This can't be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className="btn text-muted hover:text-accent">
        Delete concept
      </button>
    </form>
  );
}
