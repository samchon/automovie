import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../authoring/AutoMovieMotionHumanFlight";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";

/**
 * Keeper dives and tackles hand measured flights to a grounded slide.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture distinguishes a rightward keeper dive and a forward left-hip tackle.
 * @evidence contracts/development/testing.md#behavioral-verification Both templates pass their named arrival and the prepared approach into the ground slide command.
 * @evidence contracts/development/testing.md#independent-expectations The authored push and measured flight join at 0.75 s, and ground support owns the ending base.
 */
test("assigns the correct side arrival to a keeper dive and hip arrival to a tackle", async () => {
  const body = await humanFixtureBody("m-average");
  const dive: IAutoMovieMotionHumanDive.IGoalkeeperDive = {
    side: "right", feet: "left", push: 0.25,
    velocity: { x: -2, y: 1.8, z: 0 }, friction: 0.5, settle: 0.75,
  };
  const tackle: IAutoMovieMotionHumanDive.ISlidingTackle = {
    ...dive, side: "left", feet: "right", lean: 0.125,
    velocity: { x: 0, y: 1, z: 2 },
  };
  const takeoff = vi.spyOn(AutoMovieMotionHumanFlight, "takeoff").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const measure = vi.spyOn(AutoMovieMotionHumanFlight, "measureRotate").mockReturnValue({
    success: true, value: { duration: 0.5, momentum: 4, apex: 0.5 },
  });
  const rotate = vi.spyOn(AutoMovieMotionHumanFlight, "rotate").mockReturnValue({ success: true, value: prepareHumanPart({ ends: { kind: "airborne" } }) });
  const slide = vi.spyOn(AutoMovieMotionHumanBase, "slide").mockReturnValue({ success: true, value: prepareHumanPart({ ends: { kind: "lying" } }) });
  try {
    const dives = requireMotionValue(AutoMovieMotionHumanSport.goalkeeperDive(motionActionContext(body, dive)));
    assert.equal(takeoff.mock.lastCall?.[1].feet, "left");
    assert.equal(rotate.mock.lastCall?.[1].axis, "sagittal");
    assert.equal(rotate.mock.lastCall?.[1].somersaults, -0.25);
    assert.equal(slide.mock.lastCall?.[1].part, "rightSide");
    assert.equal(slide.mock.lastCall?.[1].approach, "flight");
    assert.equal(slide.mock.lastCall?.[1].velocity, undefined);
    const tackles = requireMotionValue(AutoMovieMotionHumanSport.slidingTackle(motionActionContext(body, tackle)));
    assert.equal(rotate.mock.lastCall?.[1].axis, "transverse");
    assert.equal(rotate.mock.lastCall?.[1].twists, 0.125);
    assert.equal(slide.mock.lastCall?.[1].part, "leftHip");
    for (const plan of [dives, tackles]) {
      assert.equal(plan.events.find(({ name }) => name === "touchdown")?.time, 0.75);
      assert.equal(plan.decisive, "touchdown");
      assert.equal(plan.ends?.kind, "lying");
    }
    const finding = readMotionFinding(AutoMovieMotionHumanSport.goalkeeperDive(
      motionActionContext(body, { ...dive, side: "left" }),
    ));
    assert.equal(finding.path, "velocity");
  } finally {
    takeoff.mockRestore();
    measure.mockRestore();
    rotate.mockRestore();
    slide.mockRestore();
  }
});
