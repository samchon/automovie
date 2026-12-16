import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { stretch } from "./stretch";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function plan(params: IAutoMovieMotionHumanStretch.IParams): IAutoMovieMotionHumanPrepared {
  return requireMotionValue(stretch(motionActionContext<IAutoMovieMotionHumanStretch.IParams>(body, params)));
}

describe("stretch", (): void => {
  test("composes the one-part neck tilt and the two-part overhead lean under one smooth cut", (): void => {
    const neck: IAutoMovieMotionHumanPrepared = plan({ kind: "neckSide", hold: 2 });
    const overhead: IAutoMovieMotionHumanPrepared = plan({ kind: "overheadSide", hold: 2 });
    for (const [label, prepared] of [["neckSide", neck], ["overheadSide", overhead]] as const) {
      assert.equal(prepared.decisive, undefined, label);
      assert.equal(prepared.interrupts.any?.length, 1, label);
      assert.deepEqual(
        prepared.events.map((event: IAutoMovieMotionEvent): string => event.name),
        ["enter", "reachEnd", "release"],
        label,
      );
    }
    assert.deepEqual(neck.interrupts, overhead.interrupts);
    assert.equal(neck.end, overhead.end);
  });

  test("reports the depth's share it read on the stance", (): void => {
    const mild: IAutoMovieMotionHumanPrepared = plan({ kind: "overheadSide", hold: 1, depth: "mild" });
    const moderate: IAutoMovieMotionHumanPrepared = plan({ kind: "overheadSide", hold: 1, depth: "moderate" });
    const keys: (prepared: IAutoMovieMotionHumanPrepared) => string[] = (prepared: IAutoMovieMotionHumanPrepared): string[] =>
      prepared.defaults.map(({ key }: IAutoMovieMotionHumanDefault.IUse): string => key);
    assert.ok(keys(mild).includes("stretch.mild"));
    assert.ok(!keys(mild).includes("stretch.moderate"));
    assert.ok(keys(moderate).includes("stretch.moderate"));
  });

  test("publishes each default it read once, the arm angles only with the overhead arms", (): void => {
    function count(prepared: IAutoMovieMotionHumanPrepared, key: string): number {
      return prepared.defaults.filter((use: IAutoMovieMotionHumanDefault.IUse): boolean => use.key === key).length;
    }
    const neck: IAutoMovieMotionHumanPrepared = plan({ kind: "neckSide" });
    const overhead: IAutoMovieMotionHumanPrepared = plan({ kind: "overheadSide" });
    for (const prepared of [neck, overhead]) {
      assert.equal(count(prepared, "stretch.enter"), 1);
      assert.equal(count(prepared, "stretch.hold"), 1);
      assert.equal(count(prepared, "stretch.moderate"), 1);
    }
    for (const key of ["stretch.overheadShoulder", "stretch.overheadElbow"]) {
      assert.equal(count(neck, key), 0, key);
      assert.equal(count(overhead, key), 1, key);
    }
  });

  test("releases over the entry's seconds around the authored hold", (): void => {
    for (const kind of ["neckSide", "overheadSide"] as const) {
      const prepared: IAutoMovieMotionHumanPrepared = plan({ kind, hold: 2.5 });
      function at(name: string): number {
        return prepared.events.find((event: IAutoMovieMotionEvent): boolean => event.name === name)!.time;
      }
      assert.ok(nclose(at("release") - at("reachEnd"), 2.5), kind);
      assert.ok(nclose(prepared.end - at("release"), at("reachEnd") - at("enter")), kind);
    }
  });

  test("refuses a seated entry at the stance with no retained motion", (): void => {
    for (const kind of ["neckSide", "overheadSide"] as const) {
      const result: ReturnType<typeof stretch> = stretch(
        motionActionContext<IAutoMovieMotionHumanStretch.IParams>(body, { kind }, { base: { kind: "seated" } }),
      );
      assert.equal(result.success, false, kind);
      assert.equal(result.value, null, kind);
    }
  });

  test("prepares each occurrence independently from the shared plan", (): void => {
    const first: IAutoMovieMotionHumanPrepared = plan({ kind: "neckSide", hold: 1 });
    const second: IAutoMovieMotionHumanPrepared = plan({ kind: "neckSide", hold: 1 });
    assert.notEqual(first, second);
    assert.deepEqual(first.events, second.events);
    assert.deepEqual(first.interrupts, second.interrupts);
  });
});
