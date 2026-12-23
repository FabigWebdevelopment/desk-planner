// Geometry and link format of the desk planner. No DOM access, so everything here can be tested with Node.
// All lengths are whole millimetres. x grows to the right, y grows from the back edge towards the person.

export const FRAME = 17; // Assumed case width beyond the visible panel: 27 inch 16:9 → 598 + 17 = 615 mm.
export const KINDS = {
  monitor: { w: 615, d: 230 },
  laptop: { w: 320, d: 230 },
  keyboard: { w: 440, d: 160 },
  mouse: { w: 250, d: 200 },
  speaker: { w: 120, d: 180 },
  lamp: { w: 180, d: 180 },
  tower: { w: 220, d: 450 },
  box: { w: 200, d: 200 },
};
export const LIMITS = { min: 10, deskMin: 300, max: 4000, items: 24, label: 30 };

/** Visible panel of a flat screen in mm, from the diagonal in inches and the aspect ratio. */
export function panel(diagonal, ratioW, ratioH) {
  const mm = (diagonal * 25.4) / Math.hypot(ratioW, ratioH);
  return { w: mm * ratioW, h: mm * ratioH };
}

/** Case width of a monitor. An estimate for a start, measured values are better. */
export const caseWidth = (diagonal, ratioW, ratioH) => Math.round((panel(diagonal, ratioW, ratioH).w + FRAME) / 5) * 5;

/** The rectangle an item covers. A quarter turn swaps width and depth. */
export function rect(item) {
  const [w, d] = item.turned ? [item.d, item.w] : [item.w, item.d];
  return { left: item.x, top: item.y, right: item.x + w, bottom: item.y + d, w, d };
}

/** How far an item reaches past each edge of the desk. Zero means it stays on the desk. */
export function overhang(desk, item) {
  const r = rect(item);
  return {
    left: Math.max(0, -r.left),
    right: Math.max(0, r.right - desk.w),
    back: Math.max(0, -r.top),
    front: Math.max(0, r.bottom - desk.d),
  };
}

/** Overlap of two items in mm, or null. Items on an arm float above the ones standing on the desk. */
export function overlap(a, b) {
  if (Boolean(a.raised) !== Boolean(b.raised)) return null;
  const p = rect(a);
  const q = rect(b);
  const w = Math.min(p.right, q.right) - Math.max(p.left, q.left);
  const d = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
  return w > 0 && d > 0 ? { w, d } : null;
}

/** Everything that does not fit, in reading order: edges first, then pairs. */
export function problems(plan) {
  const found = [];
  plan.items.forEach((item, index) => {
    for (const [side, mm] of Object.entries(overhang(plan.desk, item))) {
      if (mm > 0) found.push({ type: "edge", index, side, mm });
    }
  });
  plan.items.forEach((a, i) => {
    for (let j = i + 1; j < plan.items.length; j++) {
      const o = overlap(a, plan.items[j]);
      // The shorter side is the distance one of the two has to move.
      if (o) found.push({ type: "pair", index: i, other: j, mm: Math.min(o.w, o.d) });
    }
  });
  return found;
}

/** Unused depth between the frontmost item standing on the desk and the front edge. */
export function freeInFront(plan) {
  const standing = plan.items.filter((item) => !item.raised);
  if (!standing.length) return plan.desk.d;
  return plan.desk.d - Math.max(...standing.map((item) => rect(item).bottom));
}

/** First free place for a new item, row by row from the back left. Falls back to the centre of the desk. */
export function place(plan, item, step = 10) {
  const r = rect({ ...item, x: 0, y: 0 });
  for (let y = 0; y + r.d <= plan.desk.d; y += step) {
    for (let x = 0; x + r.w <= plan.desk.w; x += step) {
      const candidate = { ...item, x, y };
      if (!plan.items.some((other) => overlap(candidate, other))) return candidate;
    }
  }
  return { ...item, x: Math.round((plan.desk.w - r.w) / 2), y: Math.round((plan.desk.d - r.d) / 2) };
}

/** Reads a length typed by a person in cm or inches. Returns mm, or null for anything unclear such as 1.000. */
export function parseLength(text, unit, min = LIMITS.min) {
  const value = String(text).trim();
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(value)) return null;
  const mm = Math.round(Number(value.replace(",", ".")) * (unit === "in" ? 25.4 : 10));
  return mm >= min && mm <= LIMITS.max ? mm : null;
}

const names = Object.keys(KINDS);

/** Plan → text for the part of the address behind #. That part is never sent to a server. */
export function encode(plan) {
  const items = plan.items.map((item) => {
    const flags = (item.turned ? 1 : 0) + (item.raised ? 2 : 0);
    const label = item.label ? `,${encodeURIComponent(item.label)}` : "";
    return `${names.indexOf(item.kind)},${item.w},${item.d},${item.x},${item.y},${flags}${label}`;
  });
  return `v1;${plan.unit};${plan.desk.w},${plan.desk.d};${items.join(";")}`;
}

const whole = (text, min, max) => {
  if (!/^-?\d{1,5}$/.test(text ?? "")) return null;
  const n = Number(text);
  return n >= min && n <= max ? n : null;
};

/** Text → plan. Returns null as soon as one value is missing or out of range. */
export function decode(text) {
  if (typeof text !== "string" || text.length > 4000) return null;
  const [version, unit, deskText, ...rest] = text.replace(/^#/, "").split(";");
  if (version !== "v1" || (unit !== "cm" && unit !== "in")) return null;
  const { min, max } = LIMITS;
  const [w, d] = (deskText ?? "").split(",").map((v) => whole(v, LIMITS.deskMin, max));
  if (!w || !d) return null;
  const items = [];
  for (const part of rest.filter(Boolean)) {
    const [kind, iw, id, x, y, flags, label, extra] = part.split(",");
    const values = [
      whole(kind, 0, names.length - 1),
      whole(iw, min, max),
      whole(id, min, max),
      whole(x, -max, max),
      whole(y, -max, max),
      whole(flags, 0, 3),
    ];
    if (values.includes(null) || extra !== undefined || items.length >= LIMITS.items) return null;
    const item = {
      kind: names[values[0]], w: values[1], d: values[2], x: values[3], y: values[4],
      turned: (values[5] & 1) === 1, raised: (values[5] & 2) === 2,
    };
    if (label !== undefined) {
      try {
        item.label = decodeURIComponent(label).slice(0, LIMITS.label);
      } catch {
        return null;
      }
    }
    items.push(item);
  }
  return { unit, desk: { w, d }, items };
}

/** A new desk width moves everything by half the difference, so a centred arrangement stays centred. */
export function resizeDesk(plan, w) {
  const shift = Math.round((w - plan.desk.w) / 2);
  plan.desk.w = w;
  for (const item of plan.items) item.x += shift;
}

/**
 * Two 27 inch monitors on a desk of 120 × 60 cm or 48 × 24 inches. Both desks are slightly too narrow for them,
 * so the first look already shows a real answer.
 */
export function example(unit = "cm") {
  const [w, d, left, right, front] = unit === "in" ? [1219, 610, -15, 619, 330] : [1200, 600, -25, 610, 330];
  const item = (kind, x, y) => ({ kind, ...KINDS[kind], x, y, turned: false, raised: false });
  return {
    unit,
    desk: { w, d },
    items: [item("monitor", left, 0), item("monitor", right, 0), item("keyboard", 300, front), item("mouse", 780, front - 20)],
  };
}
