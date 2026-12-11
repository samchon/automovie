import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieMotionHumanCrossing } from "../authoring/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanFlight } from "../authoring/AutoMovieMotionHumanFlight";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";

/**
 * The high jump owns the one-foot departure, bar and back-first mat reception.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The plan fixture names the last foot, bar and material mat and fixes the projected flight length.
 * @evidence contracts/development/testing.md#behavioral-verification Observes the public commands called by the template and the resulting action clock.
 * @evidence contracts/development/testing.md#independent-expectations The reception starts on the measured descent after the authored plant, and its command requires the back as the first part to touch.
 */
test("composes a one-foot Fosbury takeoff and a checked back landing", async () => {
  const body = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanSport.IFosburyFlop = {
    takeoffFoot: "right",
    push: 0.25,
    velocity: { x: 3, y: 3, z: 0 },
    twists: 0.5,
    bar: "bar",
    mat: { type: "site", entity: "mat", site: "top" },
    frequency: 5,
    travel: 0.3,
    absorb: 0.25,
  };
  const context = motionActionContext(body, params);
  const takeoff = vi.spyOn(AutoMovieMotionHumanFlight, "takeoff").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const measure = vi.spyOn(AutoMovieMotionHumanFlight, "measureRotate").mockReturnValue({
    success: true,
    value: { duration: 0.5, momentum: 4, apex: 0.5 },
  });
  const rotate = vi.spyOn(AutoMovieMotionHumanFlight, "rotate").mockReturnValue({ success: true, value: prepareHumanPart({ ends: { kind: "airborne" } }) });
  const landing = vi.spyOn(AutoMovieMotionHumanFlight, "landOnMat").mockImplementation(
    (_, props) => ({ success: true, value: prepareHumanPart({
      events: [{ name: "touchdown", time: props.phases.time(props.through) }],
      ends: { kind: "lying" },
    }) }),
  );
  const clear = vi.spyOn(AutoMovieMotionHumanCrossing, "clear").mockImplementation(() => {});
  try {
    const plan = requireMotionValue(AutoMovieMotionHumanSport.fosburyFlop(context));
    assert.equal(takeoff.mock.lastCall?.[1].feet, "right");
    assert.equal(measure.mock.lastCall?.[1].release, 0.25);
    assert.equal(rotate.mock.lastCall?.[1].landing, "body");
    assert.equal(rotate.mock.lastCall?.[1].somersaults, 0.25);
    assert.equal(rotate.mock.lastCall?.[1].landingPlacement, "height");
    assert.equal(rotate.mock.lastCall?.[1].land, params.mat);
    assert.equal(landing.mock.lastCall?.[1].land, "back");
    assert.deepEqual(clear.mock.lastCall?.[1], { obstacles: ["bar"], end: 0.75 });
    assert.equal(plan.events.find(({ name }) => name === "touchdown")?.time, 0.75);
    assert.equal(plan.decisive, "touchdown");
    assert.equal(plan.ends?.kind, "lying");
    assert.equal(plan.end, 1);
    const finding = readMotionFinding(AutoMovieMotionHumanSport.fosburyFlop({
      ...context, params: { ...params, push: 0 },
    }));
    assert.equal(finding.path, "push");
  } finally {
    takeoff.mockRestore();
    measure.mockRestore();
    rotate.mockRestore();
    landing.mockRestore();
    clear.mockRestore();
  }
});
