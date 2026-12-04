import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanBaseAfter } from "../../internal/law/prepareHumanBaseAfter";

test("chooses the currently supported base at a cut", () => {
  const grounded: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "leftFoot",
    kind: "plant",
    support: { kind: "ground" },
  };
  const knees: IAutoMovieMotionHumanEntryState.ISupport = {
    ...grounded,
    part: "rightLowerLeg",
    kind: "bear",
  };
  const lying: IAutoMovieMotionHumanEntryState.ISupport = {
    ...grounded,
    part: "back",
    kind: "lie",
  };
  const sitting: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "seat",
    kind: "seat",
    support: { kind: "prop", subject: "bench" },
  };
  const entered: IAutoMovieMotionHumanBase = { kind: "standing" };
  const atCut: Omit<IAutoMovieMotionHumanBase.IAfterProps, "declared"> = {
    entered,
    ratio: 0.5,
    supports: [],
  };
  const seat: IAutoMovieMotionHumanBase = {
    kind: "seated",
    seat: {
      at: { x: 1, y: 0.5, z: 0 },
      yaw: 90,
    },
  };
  const inferred = prepareHumanBaseAfter({ declared: undefined });
  const declaredSeat = prepareHumanBaseAfter({ declared: seat });
  assert.ok(
    declaredSeat({
      ...atCut,
      supports: [knees, lying, sitting],
    }) === seat &&
    inferred({ ...atCut, supports: [knees, lying] }).kind ===
    "lying" &&
    inferred({ ...atCut, supports: [grounded, knees] }).kind ===
    "kneeling" &&
    inferred({ ...atCut, entered: seat, supports: [grounded] })
      .kind === "standing",
    "the current support owns the cut's base and keeps a matching declaration",
  );
  const crouch: IAutoMovieMotionHumanBase = { kind: "crouched" };
  const hanging: IAutoMovieMotionHumanBase = { kind: "hanging" };
  const declaredHang = prepareHumanBaseAfter({ declared: hanging });
  assert.ok(
    inferred({ ...atCut, entered: crouch, supports: [grounded] }) ===
    crouch &&
    declaredHang({
      ...atCut,
      supports: [grounded],
      ratio: 1,
    }) === hanging,
    "an undeclared foot contact retains unsupported base detail until the stated end",
  );
});
