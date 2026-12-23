import { caseWidth, decode, encode, example, freeInFront, KINDS, LIMITS, parseLength, place, problems, rect, resizeDesk } from "./planner.js";

const TEXT = {
  en: {
    pageTitle: "Desk Planner – arrange monitors and gear to scale",
    title: "Desk Planner", lead: "Drag your gear around a desk drawn to scale and see what fits.",
    unit: "Unit", inch: "inch", language: "Language", topView: "Desk from above", result: "Result",
    hint: "Drag to move. With the keyboard, select an item and use the arrow keys. Hold Shift for single millimetres.",
    desk: "Desk", width: "Width", depth: "Depth", label: "Label", raised: "On an arm, nothing stands on the desk",
    turn: "Turn 90°", remove: "Remove", add: "Add", keep: "Keep this plan", share: "Copy link", save: "Save drawing", reset: "Start over",
    addNote: "These are starting sizes. Measure your own gear, including frame, stand and plugs.",
    private: "The plan lives in the address of this page. Nothing is sent or stored.",
    limits: "The planner compares rectangles seen from above. Check load, clamps, screen height and legroom separately.",
    source: "Source code on GitHub, MIT licence", imprint: "Imprint", imprintUrl: "https://pcsetup24.com/us/imprint", ad: "Ad for our own site.",
    adText: "The planner comes from pcsetup24. As an Amazon Associate, pcsetup24 earns from qualifying purchases.",
    adLink: "Desk setups sorted by budget", site: "https://pcsetup24.com/us?ref=creator",
    kinds: { monitor: "Monitor", laptop: "Laptop", keyboard: "Keyboard", mouse: "Mouse area", speaker: "Speaker", lamp: "Lamp", tower: "PC tower", box: "Something else" },
    monitorSize: (n) => `${n}″ monitor`,
    sides: { left: "the left edge", right: "the right edge", back: "the back edge", front: "the front edge" },
    edge: (name, side, by) => `${name} reaches ${by} past ${side}.`,
    pair: (a, b, by) => `${a} and ${b} overlap by ${by}.`,
    fits: (desk, front) => `Everything fits on ${desk}. ${front} stay free at the front.`,
    fitsTight: (desk) => `Everything fits on ${desk}, right up to the front edge.`,
    empty: "The desk is empty. Add your first item.",
    bad: (n) => (n === 1 ? "One thing does not fit yet." : `${n} things do not fit yet.`),
    invalid: (from, to) => `Enter ${from} to ${to}, with at most two decimals.`,
    full: `The plan holds up to ${LIMITS.items} items. Remove one first.`,
    copied: "Link copied.", copyFailed: "Copying was blocked. Copy the address of this page instead.", saved: "Drawing saved as an SVG file.",
    broken: "This link was damaged, so here is the example.",
  },
  de: {
    pageTitle: "Desk Planner – Schreibtisch maßstäblich planen",
    title: "Desk Planner", lead: "Verschiebe deine Geräte auf einem maßstäblichen Tisch und sieh, was passt.",
    unit: "Einheit", inch: "Zoll", language: "Sprache", topView: "Tisch von oben", result: "Ergebnis",
    hint: "Zum Verschieben ziehen. Mit der Tastatur ein Teil auswählen und die Pfeiltasten nutzen, mit Umschalt millimeterweise.",
    desk: "Tisch", width: "Breite", depth: "Tiefe", label: "Beschriftung", raised: "Am Arm, auf dem Tisch steht nichts",
    turn: "Um 90° drehen", remove: "Entfernen", add: "Hinzufügen", keep: "Plan behalten", share: "Link kopieren", save: "Zeichnung speichern", reset: "Neu anfangen",
    addNote: "Das sind Startwerte. Miss deine eigenen Geräte mit Rahmen, Fuß und Steckern.",
    private: "Der Plan steht in der Adresse dieser Seite. Nichts wird gesendet oder gespeichert.",
    limits: "Der Planer vergleicht Rechtecke in der Draufsicht. Prüfe Traglast, Klemmen, Bildschirmhöhe und Beinfreiheit getrennt.",
    source: "Quelltext auf GitHub, MIT-Lizenz", imprint: "Impressum", imprintUrl: "https://pcsetup24.com/de/imprint", ad: "Werbung in eigener Sache.",
    adText: "Der Planer kommt von pcsetup24. pcsetup24 verdient an qualifizierten Käufen über Amazon eine Provision.",
    adLink: "Schreibtisch-Setups nach Budget", site: "https://pcsetup24.com/de?ref=creator",
    kinds: { monitor: "Monitor", laptop: "Laptop", keyboard: "Tastatur", mouse: "Mausfläche", speaker: "Lautsprecher", lamp: "Lampe", tower: "PC-Gehäuse", box: "Etwas anderes" },
    monitorSize: (n) => `Monitor ${n}″`,
    sides: { left: "die linke Kante", right: "die rechte Kante", back: "die hintere Kante", front: "die vordere Kante" },
    edge: (name, side, by) => `${name} ragt ${by} über ${side}.`,
    pair: (a, b, by) => `${a} und ${b} überschneiden sich um ${by}.`,
    fits: (desk, front) => `Alles passt auf ${desk}. Vorne bleiben ${front} frei.`,
    fitsTight: (desk) => `Alles passt auf ${desk}, bis an die vordere Kante.`,
    empty: "Der Tisch ist leer. Füge das erste Teil hinzu.",
    bad: (n) => (n === 1 ? "Eine Stelle passt noch nicht." : `${n} Stellen passen noch nicht.`),
    invalid: (from, to) => `Gib ${from} bis ${to} ein, mit höchstens zwei Nachkommastellen.`,
    full: `Der Plan fasst bis zu ${LIMITS.items} Teile. Entferne zuerst eines.`,
    copied: "Link kopiert.", copyFailed: "Kopieren wurde blockiert. Kopiere stattdessen die Adresse dieser Seite.", saved: "Zeichnung als SVG-Datei gespeichert.",
    broken: "Dieser Link war beschädigt, deshalb siehst du das Beispiel.",
  },
};

const SCREENS = [[24, 16, 9], [27, 16, 9], [32, 16, 9], [34, 43, 18]];
const COLOURS = { monitor: "#20292b", laptop: "#c9d1d3", keyboard: "#f1f3f3", mouse: "#8fa7a0", speaker: "#54433a", lamp: "#ffffff", tower: "#353f42", box: "#c6b7a2" };
const CASE_DEPTH = 60;
const DARK = new Set(["monitor", "speaker", "tower"]);

const $ = (id) => document.getElementById(id);
const svg = $("desk");
const NS = "http://www.w3.org/2000/svg";

const asked = new URLSearchParams(location.search).get("lang");
let lang = asked === "de" || asked === "en" ? asked : navigator.language?.toLowerCase().startsWith("de") ? "de" : "en";
let plan;
let selected = -1;
let drag = null;
const t = () => TEXT[lang];

function length(mm, unit = plan.unit) {
  const value = unit === "in" ? mm / 25.4 : mm / 10;
  const digits = unit === "in" ? 2 : 1;
  return new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US", { maximumFractionDigits: digits, useGrouping: false }).format(value);
}
const unitName = () => (plan.unit === "in" ? (lang === "de" ? "Zoll" : "in") : "cm");
const measure = (mm) => `${length(mm)} ${unitName()}`;
const area = () => `${length(plan.desk.w)} × ${length(plan.desk.d)} ${unitName()}`;

/** Own label, otherwise the kind, numbered from left to right when there are several of it. */
function nameOf(item) {
  if (item.label) return item.label;
  const same = plan.items.filter((other) => other.kind === item.kind && !other.label);
  const base = t().kinds[item.kind];
  return same.length > 1 ? `${base} ${same.indexOf(item) + 1}` : base;
}

function el(name, attributes = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** A yellow tape along the back and the left edge. Marks every cm (or ¼ inch), numbers in tens (or every 6 inches). */
function tape(size, vertical, thick, px) {
  const group = el("g", { "aria-hidden": "true" });
  const at = (a, b, w, h) => (vertical ? { x: b, y: a, width: h, height: w } : { x: a, y: b, width: w, height: h });
  group.append(el("rect", { ...at(0, -thick - 12 * px, size, thick), fill: "#ffd21f" }));
  const inches = plan.unit === "in";
  const small = inches ? 25.4 : 10;
  const every = inches ? 6 : 10;
  const steps = Math.floor(size / small + 0.001);
  const dense = small / px >= 3.2;
  for (let i = 1; i <= steps; i++) {
    const major = i % every === 0;
    const middle = i % (inches ? 3 : 5) === 0;
    if (!major && !middle && !dense) continue;
    const long = major ? thick : middle ? thick * 0.42 : thick * 0.24;
    const pos = i * small;
    if (pos > size - px) continue;
    const base = -12 * px;
    group.append(el("line", {
      ...(vertical ? { y1: pos, y2: pos, x1: base - long, x2: base } : { x1: pos, x2: pos, y1: base - long, y2: base }),
      stroke: "#1d2b2e", "stroke-width": major ? 1.4 * px : 0.8 * px,
    }));
    const roomy = (every * small) / px >= 34 || i % (every * 2) === 0;
    if (major && roomy) {
      const label = vertical
        ? { x: base - thick + 4 * px, y: pos - 4 * px }
        : { x: pos - 4 * px, y: base - thick + 13 * px, "text-anchor": "end" };
      group.append(el("text", { ...label, "font-size": 13 * px, fill: "#b3261e" }, String(i)));
    }
  }
  return group;
}

function draw() {
  const { w, d } = plan.desk;
  // Items may hang over, so the view grows with them. During a drag it stays still.
  if (!drag) {
    const rects = plan.items.map(rect);
    const left = Math.min(0, ...rects.map((r) => r.left));
    const right = Math.max(w, ...rects.map((r) => r.right));
    const top = Math.min(0, ...rects.map((r) => r.top));
    const bottom = Math.max(d, ...rects.map((r) => r.bottom));
    const available = svg.clientWidth || 800;
    let px = (right - left) / Math.max(200, available - 70);
    const tapeRoom = 44 * px;
    svg.dataset.px = px;
    const view = [left - tapeRoom - 6 * px, top - tapeRoom - 6 * px, right - left + tapeRoom + 22 * px, bottom - top + tapeRoom + 26 * px];
    svg.setAttribute("viewBox", view.map((v) => v.toFixed(2)).join(" "));
  }
  const px = Number(svg.dataset.px);
  const bad = new Set(problems(plan).flatMap((p) => (p.type === "pair" ? [p.index, p.other] : [p.index])));
  const focused = document.activeElement?.classList?.contains("item") ? Number(document.activeElement.dataset.index) : -1;

  const nodes = [
    el("rect", { x: 0, y: 0, width: w, height: d + 7 * px, rx: 4 * px, fill: "#d9b98a" }),
    el("rect", { x: 0, y: 0, width: w, height: d, rx: 4 * px, fill: "#3f6259" }),
    tape(w, false, 28 * px, px),
    tape(d, true, 28 * px, px),
  ];
  const order = plan.items.map((_, i) => i).sort((a, b) => Number(plan.items[a].raised) - Number(plan.items[b].raised));
  for (const index of order) {
    const item = plan.items[index];
    const r = rect(item);
    const name = nameOf(item);
    const group = el("g", {
      class: "item", tabindex: "0", role: "button", "data-index": index, "aria-pressed": String(index === selected),
      "aria-label": `${name}, ${length(r.w)} × ${length(r.d)} ${unitName()}`, transform: `translate(${r.left} ${r.top})`,
    });
    const standing = item.kind === "monitor" && !item.raised;
    group.append(el("rect", { width: r.w, height: r.d, rx: Math.min(5 * px, r.w / 4, r.d / 4), fill: COLOURS[item.kind], "fill-opacity": standing ? 0.55 : item.raised ? 0.8 : 1 }));
    if (item.kind === "keyboard") {
      const [cols, rows] = item.turned ? [5, 15] : [15, 5];
      const gap = 3 * px;
      const cw = (r.w - gap * (cols + 1)) / cols;
      const ch = (r.d - gap * (rows + 1)) / rows;
      if (cw > 0 && ch > 0) for (let i = 0; i < cols * rows; i++) {
        group.append(el("rect", { x: gap + (i % cols) * (cw + gap), y: gap + Math.floor(i / cols) * (ch + gap), width: cw, height: ch, rx: px, fill: "#dbe1e2" }));
      }
    }
    // The area a monitor needs: the case across the back, its stand in the middle.
    const screen = Math.min(CASE_DEPTH, (item.turned ? r.w : r.d) * 0.4);
    if (standing) {
      const across = (from, size, start, thick, fill) => el("rect", { ...(item.turned ? { x: start, y: from, width: thick, height: size } : { x: from, y: start, width: size, height: thick }), rx: 2 * px, fill });
      const long = item.turned ? r.d : r.w;
      const deep = item.turned ? r.w : r.d;
      group.append(across(long * 0.31, long * 0.38, deep * 0.12, deep * 0.86, "#43565a"), across(0, long, 0, screen, COLOURS.monitor));
    }
    const problem = bad.has(index);
    if (problem || index === selected || index === focused) {
      const inset = 1.5 * px;
      group.append(el("rect", {
        x: inset, y: inset, width: Math.max(0, r.w - 2 * inset), height: Math.max(0, r.d - 2 * inset), rx: 4 * px,
        fill: "none", stroke: problem ? "#e0392e" : "#ffd21f", "stroke-width": 3 * px,
        ...(index === selected && problem ? { "stroke-dasharray": `${8 * px} ${4 * px}` } : {}),
      }));
    }
    // Labels keep their size on screen. A name that does not fit is left out, the list below still names it.
    const size = 14 * px;
    const fitsAcross = name.length * size * 0.5 < r.w - 10 * px && r.d > size * 1.3;
    const fitsAlong = !fitsAcross && name.length * size * 0.5 < r.d - 10 * px && r.w > size * 1.3;
    if (fitsAcross || fitsAlong) {
      const cx = standing && item.turned ? (r.w + screen) / 2 : r.w / 2;
      const cy = standing && !item.turned ? (r.d + screen) / 2 : r.d / 2;
      const width = name.length * size * 0.5 + 8 * px;
      if (item.kind === "keyboard") group.append(el("rect", { x: cx - width / 2, y: cy - size * 0.7, width, height: size * 1.4, rx: 3 * px, fill: COLOURS.keyboard, ...(fitsAlong ? { transform: `rotate(-90 ${cx} ${cy})` } : {}) }));
      group.append(el("text", {
        x: cx, y: cy, "font-size": size, "text-anchor": "middle", "dominant-baseline": "central", fill: DARK.has(item.kind) ? "#fff" : "#1d2b2e",
        ...(fitsAlong ? { transform: `rotate(-90 ${cx} ${cy})` } : {}),
      }, name));
    }
    group.prepend(el("title", {}, name));
    nodes.push(group);
  }
  svg.replaceChildren(...nodes);
  if (focused >= 0) svg.querySelector(`[data-index="${focused}"]`)?.focus({ preventScroll: true });
}

function report() {
  const list = problems(plan);
  const verdict = $("verdict");
  verdict.classList.toggle("bad", list.length > 0);
  const front = freeInFront(plan);
  const text = !plan.items.length ? t().empty : list.length ? t().bad(list.length) : front > 0 ? t().fits(area(), measure(front)) : t().fitsTight(area());
  if (verdict.textContent !== text) verdict.textContent = text;
  $("problems").replaceChildren(...list.map((p) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    const name = nameOf(plan.items[p.index]);
    button.textContent = p.type === "edge" ? t().edge(name, t().sides[p.side], measure(p.mm)) : t().pair(name, nameOf(plan.items[p.other]), measure(p.mm));
    button.addEventListener("click", () => select(p.index, true));
    li.append(button);
    return li;
  }));
}

/** Fills the fields from the plan, but leaves the one being typed in alone. */
function fields() {
  const set = (input, value) => {
    if (document.activeElement !== input) { input.value = value; input.removeAttribute("aria-invalid"); }
  };
  set($("desk-w"), length(plan.desk.w));
  set($("desk-d"), length(plan.desk.d));
  const item = plan.items[selected];
  $("inspector").hidden = !item;
  if (!item) return;
  $("item-name").textContent = nameOf(item);
  set($("item-w"), length(item.w));
  set($("item-d"), length(item.d));
  set($("item-label"), item.label ?? "");
  $("raised-row").hidden = item.kind !== "monitor" && item.kind !== "laptop" && item.kind !== "lamp";
  $("item-raised").checked = item.raised;
}

function update({ store = true } = {}) {
  draw();
  report();
  fields();
  if (store) history.replaceState(null, "", `${location.pathname}${location.search}#${encode(plan)}`);
}

function select(index, focus = false) {
  selected = index;
  for (const id of ["item-error", "add-error"]) $(id).textContent = "";
  update();
  if (focus) svg.querySelector(`[data-index="${index}"]`)?.focus();
}

function translate() {
  document.documentElement.lang = lang;
  document.title = t().pageTitle;
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = t()[node.dataset.t];
  $("site").href = t().site;
  $("imprint").href = t().imprintUrl;
  $("add").replaceChildren(
    ...SCREENS.map(([size, rw, rh]) => addButton(t().monitorSize(size), { kind: "monitor", w: caseWidth(size, rw, rh), d: KINDS.monitor.d })),
    ...Object.keys(KINDS).filter((kind) => kind !== "monitor").map((kind) => addButton(t().kinds[kind], { kind, ...KINDS[kind] })),
  );
}

function addButton(text, base) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.addEventListener("click", () => {
    if (plan.items.length >= LIMITS.items) { $("add-error").textContent = t().full; return; }
    plan.items.push(place(plan, { ...base, x: 0, y: 0, turned: false, raised: false }));
    select(plan.items.length - 1);
  });
  return button;
}

const clamp = (value, size, desk) => Math.max(20 - size, Math.min(desk - 20, value)); // 2 cm always stay reachable.
function move(item, x, y) {
  const r = rect(item);
  item.x = Math.round(clamp(x, r.w, plan.desk.w));
  item.y = Math.round(clamp(y, r.d, plan.desk.d));
}

/** While dragging, an edge within a few pixels snaps to the desk edge or to a neighbour. */
function snap(index, x, y) {
  const item = plan.items[index];
  const r = rect(item);
  const reach = 7 * Number(svg.dataset.px);
  const others = plan.items.filter((other, i) => i !== index && other.raised === item.raised).map(rect);
  const best = (value, size, stops) => {
    let result = Math.round(value / 5) * 5;
    let distance = reach;
    for (const stop of stops) for (const candidate of [stop, stop - size]) {
      if (Math.abs(candidate - value) < distance) { distance = Math.abs(candidate - value); result = candidate; }
    }
    return result;
  };
  return [best(x, r.w, [0, plan.desk.w, ...others.flatMap((o) => [o.left, o.right])]), best(y, r.d, [0, plan.desk.d, ...others.flatMap((o) => [o.top, o.bottom])])];
}

const point = (event) => new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());

svg.addEventListener("pointerdown", (event) => {
  const target = event.target.closest(".item");
  if (!target || event.button) { if (selected >= 0) select(-1); return; }
  const index = Number(target.dataset.index);
  const p = point(event);
  drag = { index, dx: p.x - plan.items[index].x, dy: p.y - plan.items[index].y, id: event.pointerId };
  svg.setPointerCapture(event.pointerId);
  select(index, true);
  event.preventDefault();
});
svg.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const p = point(event);
  const [x, y] = snap(drag.index, p.x - drag.dx, p.y - drag.dy);
  move(plan.items[drag.index], x, y);
  update({ store: false });
});
const drop = (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  drag = null;
  update();
};
svg.addEventListener("pointerup", drop);
svg.addEventListener("pointercancel", drop);

svg.addEventListener("keydown", (event) => {
  const target = event.target.closest?.(".item");
  if (!target || event.ctrlKey || event.metaKey || event.altKey) return;
  const index = Number(target.dataset.index);
  const item = plan.items[index];
  const step = event.shiftKey ? 1 : 10;
  const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
  if (by) { move(item, item.x + by[0], item.y + by[1]); select(index); }
  else if (event.key === "Enter" || event.key === " ") select(index);
  else if (event.key === "Delete" || event.key === "Backspace") removeItem(index);
  else return;
  event.preventDefault();
});

function removeItem(index) {
  if (index < 0) return;
  plan.items.splice(index, 1);
  selected = -1;
  update();
  $("add").querySelector("button").focus();
}

function readLength(input, error, apply, min = LIMITS.min) {
  input.addEventListener("input", () => {
    const mm = parseLength(input.value, plan.unit, min);
    const out = $(error);
    if (mm === null) {
      input.setAttribute("aria-invalid", "true");
      out.textContent = t().invalid(length(min), measure(LIMITS.max));
      return;
    }
    input.removeAttribute("aria-invalid");
    out.textContent = "";
    apply(mm);
    update();
  });
  // Leaving the field shows the value that counts.
  input.addEventListener("blur", () => { $(error).textContent = ""; setTimeout(fields); });
}
readLength($("desk-w"), "desk-error", (mm) => resizeDesk(plan, mm), LIMITS.deskMin);
readLength($("desk-d"), "desk-error", (mm) => { plan.desk.d = mm; }, LIMITS.deskMin);
readLength($("item-w"), "item-error", (mm) => { plan.items[selected].w = mm; });
readLength($("item-d"), "item-error", (mm) => { plan.items[selected].d = mm; });
$("item-label").addEventListener("input", (event) => {
  const value = event.target.value.trim().slice(0, LIMITS.label);
  if (value) plan.items[selected].label = value; else delete plan.items[selected].label;
  update();
});
$("item-raised").addEventListener("change", (event) => {
  const item = plan.items[selected];
  item.raised = event.target.checked;
  // Without its stand a monitor is only as deep as its case. A measured depth stays as it is.
  if (item.kind === "monitor" && item.raised && item.d === KINDS.monitor.d) item.d = CASE_DEPTH;
  else if (item.kind === "monitor" && !item.raised && item.d === CASE_DEPTH) item.d = KINDS.monitor.d;
  update();
});
$("turn").addEventListener("click", () => {
  const item = plan.items[selected];
  const before = rect(item);
  item.turned = !item.turned;
  const after = rect(item);
  move(item, before.left + (before.w - after.w) / 2, before.top + (before.d - after.d) / 2);
  update();
});
$("remove").addEventListener("click", () => removeItem(selected));

for (const input of document.querySelectorAll('[name="unit"]')) input.addEventListener("change", () => { plan.unit = input.value; update(); });
for (const input of document.querySelectorAll('[name="lang"]')) input.addEventListener("change", () => {
  lang = input.value;
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  $("kept").textContent = "";
  translate();
  update();
});

$("share").addEventListener("click", async () => {
  update();
  try {
    await navigator.clipboard.writeText(location.href);
    $("kept").textContent = t().copied;
  } catch {
    $("kept").textContent = t().copyFailed;
  }
});
$("save").addEventListener("click", () => {
  selected = -1;
  update();
  const copy = svg.cloneNode(true);
  copy.setAttribute("xmlns", NS);
  copy.setAttribute("width", "1200");
  copy.removeAttribute("id");
  for (const node of copy.querySelectorAll("[tabindex]")) for (const name of ["tabindex", "role", "class", "data-index", "aria-pressed"]) node.removeAttribute(name);
  for (const node of copy.querySelectorAll("text")) node.setAttribute("font-family", "Barlow Semi Condensed, Arial Narrow, sans-serif");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "desk-plan.svg" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("kept").textContent = t().saved;
});
$("reset").addEventListener("click", () => { plan = example(plan.unit); selected = -1; $("kept").textContent = ""; update(); });

function load() {
  const shared = location.hash.length > 1 ? decode(location.hash) : null;
  plan = shared ?? example(lang === "en" && /^en-(us|ca)/i.test(navigator.language ?? "") ? "in" : "cm");
  selected = -1;
  document.querySelector(`[name="unit"][value="${plan.unit}"]`).checked = true;
  document.querySelector(`[name="lang"][value="${lang}"]`).checked = true;
  translate();
  update({ store: false });
  $("kept").textContent = location.hash.length > 1 && !shared ? t().broken : "";
}
window.addEventListener("hashchange", load);
new ResizeObserver(() => { if (plan && !drag) draw(); }).observe(svg.parentElement);
load();
document.fonts?.ready.then(() => draw());
