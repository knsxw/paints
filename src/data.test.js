import { test } from "node:test";
import assert from "node:assert/strict";
import { crop, prints, addLine } from "./data.js";
test("all nine crops stay inside the source and exclude gutters", () => {
  assert.equal(prints.length, 9);
  for (let i = 0; i < 9; i++) {
    const c = crop(i);
    assert.ok(c.x >= 6 && c.y >= 6);
    assert.ok(c.x + c.w <= 1737 && c.y + c.h <= 2329);
    assert.ok(c.w > 550 && c.h > 750);
  }
  assert.deepEqual(crop(0), { x: 6, y: 6, w: 563, h: 757 });
  assert.deepEqual(crop(8), { x: 1174, y: 1561, w: 563, h: 768 });
});
test("matching configurations merge quantities while different options stay separate", () => {
  const bag = [];
  addLine(bag, { id: 0, options: { Size: "A3", Paper: "Art Paper" }, qty: 2 });
  addLine(bag, { id: 0, options: { Size: "A3", Paper: "Art Paper" }, qty: 3 });
  assert.equal(bag.length, 1);
  assert.equal(bag[0].qty, 5);
  addLine(bag, {
    id: 0,
    options: { Size: "A3", Paper: "Fine Art Paper" },
    qty: 1,
  });
  assert.equal(bag.length, 2);
});
