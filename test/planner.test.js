import assert from "node:assert/strict";
import { test } from "node:test";
import {
  caseWidth, decode, encode, example, freeInFront, LIMITS, overhang, overlap, panel, parseLength, place, problems, rect, resizeDesk,
} from "../planner.js";

const box = (x, y, w = 100, d = 100, more = {}) => ({ kind: "box", w, d, x, y, turned: false, raised: false, ...more });
const plan = (items, w = 1200, d = 600) => ({ unit: "cm", desk: { w, d }, items });

test("a 27 inch 16:9 panel is about 59.8 by 33.6 cm", () => {
  const p = panel(27, 16, 9);
  assert.equal(p.w.toFixed(1), "597.7");
  assert.equal(p.h.toFixed(1), "336.2");
  assert.equal(caseWidth(27, 16, 9), 615);
});

test("the example shows 25 mm past the left and the right edge", () => {
  assert.deepEqual(problems(example()), [
    { type: "edge", index: 0, side: "left", mm: 25 },
    { type: "edge", index: 1, side: "right", mm: 25 },
  ]);
});

test("the same two monitors fit on 140 cm", () => {
  const p = example();
  p.desk.d = 700;
  resizeDesk(p, 1400);
  assert.deepEqual([p.items[0].x, p.items[1].x], [75, 710]);
  assert.deepEqual(problems(p), []);
  assert.equal(freeInFront(p), 190);
});

test("the inch example is 48 by 24 inches and 15 mm too narrow on both sides", () => {
  assert.deepEqual(problems(example("in")).map((p) => [p.side, p.mm]), [["left", 15], ["right", 15]]);
});

test("touching edges neither overlap nor hang over", () => {
  assert.equal(overlap(box(0, 0), box(100, 0)), null);
  assert.deepEqual(overhang({ w: 100, d: 100 }, box(0, 0)), { left: 0, right: 0, back: 0, front: 0 });
});

test("overlap reports the shorter way out", () => {
  const p = plan([box(0, 0), box(90, 20)]);
  assert.deepEqual(problems(p), [{ type: "pair", index: 0, other: 1, mm: 10 }]);
});

test("a monitor on an arm floats above the keyboard but not through another raised one", () => {
  const raised = box(0, 0, 600, 60, { raised: true });
  assert.equal(overlap(raised, box(0, 0)), null);
  assert.deepEqual(overlap(raised, box(500, 0, 600, 60, { raised: true })), { w: 100, d: 60 });
});

test("a quarter turn swaps width and depth", () => {
  const r = rect(box(10, 20, 300, 100, { turned: true }));
  assert.deepEqual([r.w, r.d, r.right, r.bottom], [100, 300, 110, 320]);
});

test("new items land on a free place, or in the centre of a full desk", () => {
  const p = plan([box(0, 0, 600, 600)]);
  assert.deepEqual([place(p, box(0, 0)).x, place(p, box(0, 0)).y], [600, 0]);
  const full = place(plan([box(0, 0, 1200, 600)]), box(0, 0));
  assert.deepEqual([full.x, full.y], [550, 250]);
});

test("lengths accept comma and point but refuse unclear input", () => {
  assert.equal(parseLength("61,5", "cm"), 615);
  assert.equal(parseLength("61.5", "cm"), 615);
  assert.equal(parseLength("24", "in"), 610);
  for (const bad of ["", "1.000", "1e3", "-5", "abc", "0", "999"]) assert.equal(parseLength(bad, "cm"), null, bad);
});

test("a link restores the plan exactly, including labels", () => {
  const p = example("in");
  p.items[0].label = "Büro; <b>links</b>, 27″";
  p.items[1].raised = true;
  p.items[2].turned = true;
  assert.deepEqual(decode(`#${encode(p)}`), p);
});

test("damaged links are refused", () => {
  const good = encode(example());
  assert.ok(decode(good));
  for (const bad of ["", "v2;cm;1200,600;", "v1;mm;1200,600;", "v1;cm;1200;", "v1;cm;0,600;", "v1;cm;299,600;", "v1;cm;1200,600;9,1,1,0,0,0",
    "v1;cm;1200,600;0,615,230,0,0", "v1;cm;1200,600;0,615,230,0,0,4", "v1;cm;1200,600;0,615,230,0,0,0,%E0%A4%A", good + "x".repeat(4000)]) {
    assert.equal(decode(bad), null, bad.slice(0, 60));
  }
  const many = `v1;cm;1200,600;${Array(LIMITS.items + 1).fill("0,100,100,0,0,0").join(";")}`;
  assert.equal(decode(many), null);
});
