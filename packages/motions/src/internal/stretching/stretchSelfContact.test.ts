import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { stretchSelfContact } from "./stretchSelfContact";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

type Kind = "crossBody" | "quadriceps" | "tree";

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function context(kind: Kind): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams> {
  return motionActionContext<IAutoMovieMotionHumanStretch.IParams>(body, { kind, side: "right" });
}

function stretch(
  kind: Kind,
  from: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams> = context(kind),
  side: AutoMovieHumanSide = "right",
): ReturnType<typeof stretchSelfContact> {
  return stretchSelfContact(from, { kind, side, enter: 1.5, hold: 2, share: 0.5, uses: [] });
}

describe("stretchSelfContact", () => {
  test("decides each pose at its reach and cuts a single-leg pose only once settled", () => {
    const plans: Readonly<Record<Kind, IAutoMovieMotionHumanPrepared>> = {
      crossBody: requireMotionValue(stretch("crossBody")),
      quadriceps: requireMotionValue(stretch("quadriceps")),
      tree: requireMotionValue(stretch("tree")),
    };
    for (const kind of ["crossBody", "quadriceps", "tree"] as const) {
      assert.equal(plans[kind].decisive, "reachEnd", kind);
      assert.equal(plans[kind].interrupts.any?.length, 1, kind);
    }
    // Both single-leg poses share the settled window; the two-foot pose differs.
    assert.deepEqual(plans.quadriceps.interrupts.any![0]!.window, plans.tree.interrupts.any![0]!.window);
    assert.notDeepEqual(plans.crossBody.interrupts.any![0]!.window, plans.tree.interrupts.any![0]!.window);
    for (const kind of ["quadriceps", "tree"] as const)
      for (const name of ["lift", "reachEnd", "release", "returned", "settled"])
        assert.ok(plans[kind].events.some((event) => event.name === name), `${kind} ${name}`);
  });

  test("prepares each occurrence independently from the shared plan", () => {
    const first: IAutoMovieMotionHumanPrepared = requireMotionValue(stretch("quadriceps"));
    const second: IAutoMovieMotionHumanPrepared = requireMotionValue(stretch("quadriceps"));
    assert.equal(first.end, second.end);
    assert.deepEqual(first.events, second.events);
    assert.deepEqual(first.interrupts, second.interrupts);
    assert.notEqual(first, second);
  });

  test("refuses an entry off two planted soles before any timing", () => {
    const planted: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams> = context("tree");
    const seated: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams> = {
      ...planted,
      entry: { ...planted.entry, base: { kind: "seated" } },
    };
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(stretch("tree", seated));
    assert.deepEqual([finding.kind, finding.axis], ["base", "entry"]);
  });
});
