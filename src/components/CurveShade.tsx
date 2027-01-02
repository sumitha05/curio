/** The colours of a curved panel. Some browsers keep a strip of their own above the page, in the page's colour, so the
 * panel starts in that colour too: without an edge there, it seems to go on to the top of the window. */
export function CurveShade({ id }: { id: string }) {
  const shade = (name: string, color: string) => (
    <linearGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="16">
      <stop offset="0" style={{ stopColor: "var(--bg)" }} />
      <stop offset="1" style={{ stopColor: color }} />
    </linearGradient>
  );
  return (
    <defs>
      {shade("fill", "var(--panel)")}
      {shade("line", "var(--color-chip)")}
    </defs>
  );
}
