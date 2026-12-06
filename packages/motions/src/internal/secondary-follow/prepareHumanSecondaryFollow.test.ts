import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSecondary,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanSecondaryFollow } from "./prepareHumanSecondaryFollow";

let context: IAutoMovieMotionHumanActionContext;
let props: IAutoMovieMotionHumanSecondary.IFollow;
before(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
  props = {
    phases: AutoMovieMotionHumanPhases.of(context, {
      approach: 0.6,
      hold: 0.8,
      release: 0.6,
    }),
    chain: ["leftHand"],
    driver: "leftLowerArm",
    frequency: 2,
    damping: 0.3,
    start: "contact",
    end: "end",
  };
});

test("drives each chain bone and reports exactly the defaults it read", () => {
  const given: IAutoMovieMotionHumanPreparedPart = prepareHumanSecondaryFollow(
    context,
    props,
  );
  assert.deepEqual(
    given.tracks.map((track: IAutoMovieMotionHumanPreparedTrack) => [
      track.type,
      track.type === "joint" ? track.bone : undefined,
    ]),
    [["joint", "leftHand"]],
  );
  assert.deepEqual(given.defaults, []);
  const defaulted: IAutoMovieMotionHumanPreparedPart =
    prepareHumanSecondaryFollow(context, {
      ...props,
      frequency: undefined,
      damping: undefined,
    });
  assert.deepEqual(
    defaulted.defaults.map(
      (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
    ),
    ["secondary.frequency", "secondary.damping"],
  );
  const half: IAutoMovieMotionHumanPreparedPart = prepareHumanSecondaryFollow(
    context,
    { ...props, damping: undefined },
  );
  assert.deepEqual(
    half.defaults.map(
      (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
    ),
    ["secondary.damping"],
  );
});

test("refuses a broken chain, a non-positive frequency and a negative damping", () => {
  assert.throws(
    () => prepareHumanSecondaryFollow(context, { ...props, chain: [] }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "chain",
  );
  assert.throws(
    () => prepareHumanSecondaryFollow(context, { ...props, frequency: 0 }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "frequency");
      assert.equal(error.value, 0);
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "Hz",
        open: "minimum",
      });
      return true;
    },
  );
  assert.throws(
    () => prepareHumanSecondaryFollow(context, { ...props, damping: -1 }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "damping");
      assert.equal(error.value, -1);
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "",
      });
      return true;
    },
  );
  // A damping of 0 is an undamped swing, admitted.
  prepareHumanSecondaryFollow(context, { ...props, damping: 0 });
});
