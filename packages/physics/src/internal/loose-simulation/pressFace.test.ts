import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseContact } from "./ILooseContact";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseSunken } from "./ILooseSunken";
import { listLevels } from "./listLevels";
import { numberPressed } from "./numberPressed";
import { pressFace } from "./pressFace";
import { pressMatter } from "./pressMatter";
import { readSlip } from "./readSlip";

/** Two layers whose pressure rises in two parts, one below the other. */
const layers: readonly ILooseLayer[] = [
  { side: 0, pressed: { area: 2, rows: [{ force: 200, depth: 0.01 }, { force: 1_000, depth: 0.02 }], greatest: 0.02 } },
  { side: 1, pressed: { area: 1, rows: [{ force: 300, depth: 0.01 }], greatest: 0.05 } },
];

test("the points of a tilted face give its force and its moment", (): void => {
  const [long, wide, rise, start]: [number, number, number, number] = [0.6, 0.2, 0.05, -0.01];
  /** Depth over the length. The face leaves the layer at 0.12 metres. */
  function depthAt(x: number): number {
    return start + rise * (x / long);
  }
  function sunken(x: number, z: number): ILooseSunken {
    return { place: [x, -depthAt(x) / 2, z], normal: [0, -1, 0], depth: depthAt(x) };
  }
  const contacts: readonly ILooseContact[] = numberPressed(pressFace([sunken(0, 0), sunken(long, 0), sunken(long, wide), sunken(0, wide)], listLevels(layers)));
  let [force, moment, across, area, parts]: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const contact of contacts) {
    const { force: push } = pressMatter({ give: null, layers, sides: null }, 0, contact, contact.depth);
    force += push;
    moment += push * contact.place[0];
    across += push * contact.place[2];
    area += contact.area;
    parts += contact.part;
  }
  // The same by strips. The pressure of both layers comes from halving here.
  function pressureAt(depth: number): number {
    let [low, high]: [number, number] = [0, 1_000];
    for (let turn: number = 0; turn < 60; ++turn) {
      const pressure: number = (low + high) / 2;
      const first: number = pressure < 100 ? pressure / 1e4 : Math.min(0.02, 0.01 + (pressure - 100) / 4e4);
      if (first + pressure / 3e4 < depth) low = pressure;
      else high = pressure;
    }
    return low;
  }
  const strips: number = 20_000;
  let [whole, turned]: [number, number] = [0, 0];
  for (let k: number = 0; k < strips; ++k) {
    const x: number = ((k + 0.5) * long) / strips;
    const push: number = depthAt(x) > 0 ? (pressureAt(depthAt(x)) * wide * long) / strips : 0;
    whole += push;
    turned += push * x;
  }
  assert.ok(Math.abs(force - whole) < 1e-6 * whole, `force ${force} instead of ${whole}`);
  assert.ok(Math.abs(moment - turned) < 1e-6 * turned, `moment ${moment} instead of ${turned}`);
  assert.ok(Math.abs(across / force - wide / 2) < 1e-12);
  assert.ok(Math.abs(area - 0.48 * wide) < 1e-12);
  assert.ok(Math.abs(parts - 1) < 1e-12);
});

test("two layers share the depth so that both carry one pressure", (): void => {
  const point: Pick<ILooseContact, "area" | "part"> = { area: 0.5, part: 1 };
  // 50 pascals: 5 millimetres of the first layer and 1.67 of the second.
  const { force, give, first } = pressMatter({ give: null, layers, sides: null }, 0, point, 0.005 + 50 / 3e4);
  assert.ok(Math.abs(force - 25) < 1e-9);
  assert.ok(Math.abs(first - 0.005) < 1e-12);
  assert.ok(Math.abs(give - (1 / 1e4 + 1 / 3e4) / 0.5) < 1e-12);
  assert.equal(pressMatter({ give: null, layers: [layers[1]], sides: null }, 0, point, 0.004).first, 0, "a firm side gives nothing");
});

test("the slip of a layer is found again where a point stood, and between points it is a mean", (): void => {
  const spots = [0, 1].map((x) => ({ a: 0, b: 1, id: -3 - x, kind: "touches", slip: [x, 0, 2], foot: [x, 0, 0], sunk: 0, slides: false }) as const);
  assert.deepEqual(readSlip(spots, [1, 0, 0]), [1, 0, 2]);
  assert.deepEqual(readSlip(spots, [0.5, 0, 0]), [0.5, 0, 2]);
  assert.deepEqual(readSlip([], [0, 0, 0]), [0, 0, 0]);
});
