import type { IAutoMovieMark, IAutoMoviePhysicalFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { prepareMarkFilmProduction } from "./prepareMarkFilmProduction";

type IPerformance = NonNullable<IAutoMovieRenderFilmProduction["performance"]>;

/** A point mark at film second `t`. */
function mark(t: number): IAutoMovieMark {
  return { path: `custom/${t}`, kind: "custom", label: "", color: 0xffffff, shape: { type: "points", points: [t, 0, 0] }, flagged: false, anchor: null };
}

/** A performance with no bodies, receipts or supports, whose frame must not be read. */
const IDLE: IPerformance = {
  bodies: [],
  frame: (): IAutoMoviePhysicalFrame => {
    throw new Error("The physical frame is read only for a skeleton mark");
  },
  contacts: [],
  supports: { wrenches: [], interval: 0.1 },
  metresPerNewton: 0.001,
};

const NOTHING = (): boolean => false;

describe("prepareMarkFilmProduction", (): void => {
  test("draws only the production's own marks without a performance, as a fresh list per second", (): void => {
    const read = prepareMarkFilmProduction({ marks: (t: number): readonly IAutoMovieMark[] => [mark(t)] })(NOTHING);
    assert.deepEqual(read(2), [mark(2)]);
    assert.notEqual(read(2), read(2));
    assert.deepEqual(prepareMarkFilmProduction({})(NOTHING)(1), []);
  });

  test("leaves the physical marks out when no physical kind is asked, never reading the frame", (): void => {
    const read = prepareMarkFilmProduction({ marks: (t: number): readonly IAutoMovieMark[] => [mark(t)], performance: IDLE })(NOTHING);
    assert.deepEqual(read(0.5), [mark(0.5)]);
  });

  test("adds nothing for asked contacts and supports when the performance holds none", (): void => {
    const asked = (kind: string): boolean => ["contact", "support/allocated", "support/shortfall"].includes(kind);
    const read = prepareMarkFilmProduction({ performance: IDLE })(asked);
    assert.deepEqual([read(0), read(1)], [[], []]);
    // Live readers are read again at each sample, with the same empty result.
    const live = prepareMarkFilmProduction({
      performance: { ...IDLE, contacts: () => [], supports: () => ({ wrenches: [], interval: 0.1 }) },
    })(asked);
    assert.deepEqual(live(0), []);
  });
});
