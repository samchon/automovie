import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { prepareFlightSweep } from "./prepareFlightSweep";

/** A firm ball of radius 0.1 whose centre is its root, on a path that moves along X at 2 m/s. */
function prepare() {
  const seen: (readonly [number, "left" | "right" | undefined])[] = [];
  const way: IFlightWay = {
    start: 0,
    end: 1,
    read: (second: number, out: Float64Array, side?: "left" | "right") => {
      seen.push([second, side]);
      out.fill(0);
      out[0] = 2 * second;
      out[6] = 1;
      out[7] = 2;
    },
  } as unknown as IFlightWay;
  const body = {
    firm: true,
    read: (_second: number, out: Float64Array) => out.fill(0),
  };
  const given = { body, links: { balls: Float64Array.of(0, 0, 0, 0.1) }, ball: {} } as unknown as IFlightCase;
  return { seen, sweep: prepareFlightSweep(given, way, 0, 1) };
}

describe("prepareFlightSweep", (): void => {
  test.each([8, 16])("reads each second and side of the path once for %i candidate solids", (count): void => {
    const { seen, sweep } = prepare();
    const answers: { state: Float64Array; root: Float64Array }[] = [];
    for (let solid = 0; solid < count; ++solid)
      for (const [second, side] of [[1, "left"], [0.5, "left"], [0.5, "right"]] as const) {
        const state = new Float64Array(STATE);
        const root = sweep.read(second, side, state);
        answers.push({ state, root });
      }
    assert.deepEqual(seen, [[1, "left"], [0.5, "left"], [0.5, "right"]]);
    for (let at = 3; at < answers.length; ++at) {
      assert.deepEqual(answers[at]!.state, answers[at - 3]!.state);
      assert.equal(answers[at]!.root, answers[at - 3]!.root);
    }
    assert.equal(answers[0]!.state[0], 2);
    assert.equal(answers[1]!.state[0], 1);
  });

  test("gives its own copy of the state, which a caller may write", (): void => {
    const { sweep } = prepare();
    const first = new Float64Array(STATE);
    sweep.read(0.5, "left", first);
    first[0] = 99;
    const second = new Float64Array(STATE);
    sweep.read(0.5, "left", second);
    assert.equal(second[0], 1);
  });
});
