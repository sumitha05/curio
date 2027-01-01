import { inkOn } from "@/lib/color";
import { DOT_SET, type Form, halftone } from "@/lib/halftone";
import type { getRecap } from "@/lib/recap";
import { daysBefore, isYear, monthName, plural } from "@/lib/recap-words";

// Pictures to share, drawn on a canvas. They are laid out at this width and look like the ones from the app (mobile/src/components/ShareCard.tsx).
export const CARD_WIDTH = 360;
export const SHAPES = { post: 450, story: 640 };
export type Shape = keyof typeof SHAPES;
const SCALE = 3; // 1080 dots wide

export type CardStyle = { id: string; name: string; back: string; ink: string; soft: string; dots: string };
export const NIGHT: CardStyle = { id: "night", name: "Night", back: "#0d1017", ink: "#ffffff", soft: "#b3bccb", dots: "#a3b4ff" };
export const BLUE: CardStyle = { id: "blue", name: "Curio blue", back: "#3450c4", ink: "#ffffff", soft: "#d5dcf3", dots: "#ffffff" };
const PAPER: CardStyle = { id: "paper", name: "Paper", back: "#f3f4f7", ink: "#141922", soft: "#566074", dots: "#2a42aa" };

/** The looks a card can have. Someone with a brain colour of their own gets that one too. */
export function cardStyles(brainColor: string | null): CardStyle[] {
  if (!brainColor) return [NIGHT, BLUE, PAPER];
  const ink = inkOn(brainColor);
  return [NIGHT, BLUE, PAPER, { id: "own", name: "Brain colour", back: brainColor, ink, soft: `${ink}cc`, dots: ink }];
}

export type Author = { name: string; handle: string; avatar: string | null };
export type Recap = NonNullable<Awaited<ReturnType<typeof getRecap>>>;
type Context = CanvasRenderingContext2D;

const font = (size: number, kind: "display" | "bold" | "body") => (kind === "display" ? `${size}px "Bebas Neue"` : `${kind === "bold" ? 600 : 400} ${size}px "DM Sans Variable"`);
const ready = () => Promise.all([font(40, "display"), font(16, "bold"), font(16, "body")].map((one) => document.fonts.load(one)));
const picture = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
const photoOf = (id: string | null | undefined) => (id ? picture(`/images/${id}`) : null);
const avatarOf = (avatar: string | null) => (avatar?.startsWith("photo:") ? picture(`/images/people/${avatar.slice(6)}`) : null);

/** Draws an image so that it covers a box. */
function cover(c: Context, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height);
  const [w, h] = [width / scale, height / scale];
  c.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, x, y, width, height);
}

function dots(c: Context, words: string, form: Form | undefined, color: string, x: number, y: number, width: number, height: number, gap: number, opacity = 1) {
  const { strong, faint } = halftone(words, width, height, gap, form);
  c.save();
  c.beginPath();
  c.rect(x, y, width, height);
  c.clip();
  c.translate(x, y);
  c.fillStyle = color;
  c.globalAlpha = 0.4 * opacity;
  c.fill(new Path2D(faint));
  c.globalAlpha = 0.9 * opacity;
  c.fill(new Path2D(strong));
  c.restore();
}

/** Fades what is there into the card's colour, from `from` percent down. */
function fade(c: Context, color: string, height: number, from: number) {
  const shade = c.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(from / 100, `${color}00`);
  shade.addColorStop((from + (100 - from) * 0.55) / 100, `${color}b8`);
  shade.addColorStop(1, color);
  c.fillStyle = shade;
  c.fillRect(0, 0, CARD_WIDTH, height + 0.5);
}

const letters = (text: string) => [...text];

/** Breaks text into the lines that fit a width, in the font that is set. */
function wrap(c: Context, text: string, width: number) {
  const lines: string[] = [];
  for (const part of text.split("\n")) {
    let line = "";
    for (const word of part.split(" ")) {
      const longer = line ? `${line} ${word}` : word;
      if (c.measureText(longer).width <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      // A word wider than the card is broken where it has to be.
      for (const letter of letters(word)) {
        if (line && c.measureText(line + letter).width > width) {
          lines.push(line);
          line = letter;
        } else line += letter;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** At most `most` lines, with "…" when there was more. */
function cut(c: Context, lines: string[], most: number, width: number) {
  if (lines.length <= most) return lines;
  const last = letters(lines[most - 1]);
  while (last.length > 0 && c.measureText(`${last.join("")}…`).width > width) last.pop();
  return [...lines.slice(0, most - 1), `${last.join("").trimEnd()}…`];
}

type Words = { size: number; kind?: "display" | "bold" | "body"; color: string; width?: number; lines?: number };
/** Writes text with its top at `y`, and returns where it ends. */
function write(c: Context, text: string, x: number, y: number, { size, kind = "body", color, width = CARD_WIDTH, lines = 99 }: Words) {
  const high = Math.round(size * (kind === "display" ? 1.08 : 1.4));
  c.font = font(size, kind);
  if ("letterSpacing" in c) c.letterSpacing = kind === "display" ? "0.8px" : "0px";
  c.fillStyle = color;
  c.textBaseline = "alphabetic";
  const shown = cut(c, wrap(c, text, width), lines, width);
  // Both fonts sit in the middle of their line: capitals are 0.7 of the size high.
  shown.forEach((line, i) => c.fillText(line, x, y + i * high + high / 2 + size * 0.35));
  return y + shown.length * high;
}

/** Who it is from, and Curio's mark, in the last 40 of a card. */
function foot(c: Context, author: Author, photo: HTMLImageElement | null, look: CardStyle, y: number, edge: number) {
  c.font = font(25, "display");
  const mark = c.measureText("Curio").width + 4;
  const right = CARD_WIDTH - edge;
  write(c, "Curio", right - mark, y + 6, { size: 25, kind: "display", color: look.ink });
  // The same lines as components/Logo.tsx.
  c.save();
  c.translate(right - mark - 25, y + 8);
  c.scale(22 / 96, 22 / 96);
  c.translate(-8, -12);
  c.strokeStyle = c.fillStyle = look.ink;
  c.lineWidth = 8;
  c.lineCap = c.lineJoin = "round";
  c.stroke(new Path2D("M76 25.2L41 23.6L20 60L41 96.4L86.1 94.4"));
  for (const [cx, cy] of [[41, 23.6], [20, 60], [41, 96.4], [86.1, 94.4]]) {
    c.beginPath();
    c.arc(cx, cy, 10, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  c.arc(86.1, 25.6, 8, 0, Math.PI * 2);
  c.lineWidth = 6;
  c.stroke();
  c.restore();

  if (!author.name) return;
  c.save();
  c.beginPath();
  c.arc(edge + 19, y + 19, 19, 0, Math.PI * 2);
  c.clip();
  if (photo) cover(c, photo, edge, y, 38, 38);
  else {
    c.fillStyle = `${look.dots.slice(0, 7)}26`;
    c.fillRect(edge, y, 38, 38);
    const art = DOT_SET.find(({ id }) => id === author.avatar);
    dots(c, art?.words ?? (author.handle || "someone"), art?.form, look.dots, edge, y, 38, 38, 5);
  }
  c.restore();
  const width = right - mark - 35 - (edge + 48);
  const next = write(c, author.name, edge + 48, author.handle ? y : y + 8, { size: 15, kind: "bold", color: look.ink, width, lines: 1 });
  if (author.handle) write(c, `@${author.handle}`, edge + 48, next - 1, { size: 12.5, color: look.soft, width, lines: 1 });
}

function begin(canvas: HTMLCanvasElement, height: number, look: CardStyle) {
  canvas.width = CARD_WIDTH * SCALE;
  canvas.height = height * SCALE;
  const c = canvas.getContext("2d")!;
  c.scale(SCALE, SCALE);
  c.fillStyle = look.back;
  c.fillRect(0, 0, CARD_WIDTH, height);
  return c;
}

const SIZES = [25, 21, 18, 15.5, 13.5];

export type Note = { topic: { title: string; dots: string | null }; text: string; image: string | null; author: Author };

/** One note as a picture: its topic, what was written, and who wrote it. Returns whether the text was too long to fit. `stale` says that it is no longer wanted. */
export async function drawNote(canvas: HTMLCanvasElement, { topic, text, image, author }: Note, look: CardStyle, shape: Shape, stale: () => boolean) {
  const [photo, avatar] = await Promise.all([photoOf(image), avatarOf(author.avatar), ready()]);
  if (stale()) return false;
  const height = SHAPES[shape];
  const c = begin(canvas, height, look);
  const top = text === "" ? height - 150 : shape === "story" ? (photo ? 300 : 240) : photo ? 190 : 150;
  const chosen = DOT_SET.find(({ id }) => id === topic.dots);
  if (photo) cover(c, photo, 0, 0, CARD_WIDTH, top);
  else dots(c, chosen?.words ?? topic.title, chosen?.form, look.dots, 0, 0, CARD_WIDTH, top, 11);
  fade(c, look.back, top, 35);

  const edge = 24;
  const width = CARD_WIDTH - 2 * edge;
  const size = topic.title.length <= 14 ? 50 : topic.title.length <= 30 ? 40 : 30;
  const from = write(c, topic.title, edge, top - 54, { size, kind: "display", color: look.ink, width, lines: 3 }) + 12;
  const end = height - edge - 38;
  let isCut = false;
  if (text !== "") {
    // As big as fits, and cut off at the end when it is still too long at the smallest size.
    const room = end - 12 - from;
    for (const size of SIZES) {
      const high = Math.round(size * 1.45);
      c.font = font(size, "body");
      if ("letterSpacing" in c) c.letterSpacing = "0px";
      const all = wrap(c, text, width);
      const fits = all.length * high <= room + 1;
      if (!fits && size !== SIZES.at(-1)) continue;
      isCut = !fits;
      c.fillStyle = look.ink;
      cut(c, all, Math.max(1, Math.floor((room + 1) / high)), width).forEach((line, i) => c.fillText(line, edge, from + i * high + high / 2 + size * 0.35));
      break;
    }
  }
  foot(c, author, avatar, look, end, edge);
  return isCut;
}

/** When things were added: a calendar of the month, or a column for each month of the year. More makes a dot bigger, or a column higher. */
export function recapDots(period: string, parts: number[], width: number, rows = 9) {
  const most = Math.max(1, ...parts);
  if (isYear(period)) {
    const gap = width / 12;
    return {
      height: rows * gap,
      dots: parts.flatMap((count, month) => {
        const high = count === 0 ? 0 : Math.max(1, Math.round((count / most) * rows));
        return Array.from({ length: rows }, (_, row) => ({ x: (month + 0.5) * gap, y: (rows - row - 0.5) * gap, r: gap * (row < high ? 0.4 : 0.1), faint: row >= high }));
      }),
    };
  }
  const gap = width / 7;
  const before = daysBefore(period);
  return {
    height: Math.ceil((before + parts.length) / 7) * gap * 0.82,
    dots: parts.map((count, day) => ({ x: (((before + day) % 7) + 0.5) * gap, y: (Math.floor((before + day) / 7) + 0.5) * gap * 0.82, r: gap * (count === 0 ? 0.07 : 0.17 + 0.22 * Math.sqrt(count / most)), faint: count === 0 })),
  };
}

/** A whole recap as one picture. */
export async function drawRecap(canvas: HTMLCanvasElement, recap: Recap, author: Author, look: CardStyle, stale: () => boolean) {
  const year = isYear(recap.period);
  const [photo, avatar] = await Promise.all([photoOf(recap.star?.image ?? recap.shown.find((topic) => topic.image)?.image ?? recap.photos[0]), avatarOf(author.avatar), ready()]);
  if (stale()) return;
  const c = begin(canvas, SHAPES.story, look);
  if (photo) {
    c.globalAlpha = 0.7;
    cover(c, photo, 0, 0, CARD_WIDTH, 230);
    c.globalAlpha = 1;
    fade(c, look.back, 230, 0);
  } else {
    dots(c, recap.period, year ? "burst" : "ripple", look.dots, 0, 0, CARD_WIDTH, 170, 11, 0.55);
    fade(c, look.back, 170, 10);
  }

  const edge = 26;
  const width = CARD_WIDTH - 2 * edge;
  const nameEnd = write(c, year ? recap.period : monthName(recap.period), edge, 44, { size: year ? 96 : 64, kind: "display", color: look.ink, width, lines: 1 });
  const headEnd = write(c, year ? "My year of curiosity" : `My month of curiosity, ${recap.period.slice(0, 4)}`, edge, nameEnd, { size: 16, kind: "bold", color: look.soft, width, lines: 1 });

  // The parts below share what room is left between them.
  const calendar = recapDots(recap.period, recap.parts, year ? width : 210, 6);
  const numbers = 77;
  const about = (recap.star ? 19 + 32 + 6 : 0) + 19;
  const end = SHAPES.story - edge - 38;
  const space = (end - headEnd - numbers - calendar.height - about) / 4;

  let x = edge;
  let y = headEnd + space;
  for (const [count, name] of ([[recap.topics, "new topic"], [recap.notes, "note"], [recap.connections, "connection"]] as const).filter(([count]) => count > 0)) {
    const label = count === 1 ? name : `${name}s`;
    write(c, label, x, write(c, String(count), x, y, { size: 54, kind: "display", color: look.ink }), { size: 13.5, color: look.soft });
    const wide = c.measureText(label).width;
    c.font = font(54, "display");
    x += Math.max(wide, c.measureText(String(count)).width) + 26;
  }
  y += numbers + space;
  c.fillStyle = look.dots;
  for (const dot of calendar.dots) {
    c.globalAlpha = dot.faint ? 0.35 : 1;
    c.beginPath();
    c.arc(edge + dot.x, y + dot.y, dot.r, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  y += calendar.height + space;
  if (recap.star) {
    y = write(c, "Went deepest into", edge, y, { size: 13.5, color: look.soft });
    y = write(c, recap.star.title, edge, y, { size: 30, kind: "display", color: look.ink, width, lines: 1 }) + 6;
  }
  write(c, recap.tags.length > 0 ? recap.tags.slice(0, 3).map(({ tag }) => `#${tag}`).join("  ") : `Curious on ${plural(recap.days, "day")}`, edge, y, { size: 13.5, color: look.soft, width, lines: 1 });
  foot(c, author, avatar, look, end, edge);
}

/** Opens the share menu of a phone with the picture, or saves it on a computer. */
export async function sharePicture(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no picture");
  const file = new File([blob], `${name}.png`, { type: "image/png" });
  if (canShareFiles(file)) {
    return navigator.share({ files: [file] }).catch((error: Error) => {
      if (error.name !== "AbortError") throw error; // closing the menu is fine
    });
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Whether this is a phone or tablet whose share menu takes pictures. Computers save them instead. */
export const canShareFiles = (file = new File([""], "curio.png", { type: "image/png" })) => matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [file] }));
