import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

for (const side of ["left", "right"] as const) {
  test(`a ${side} dive meets the floor on its side and carries the arrival velocity into the slide`, () => {
    const velocity = { x: side === "left" ? 2 : -2, y: 1.5, z: 0 };
    const play = Sport.goalkeeperDive({ side, feet: "both", velocity, push: 0.3, settle: 1, friction: 0.6 });
    const [flight, slide] = play.binding?.groups?.arrival ?? [];
    assert.ok(flight?.type === "flight" && slide?.type === "glide");
    assert.equal(flight.props.launch, velocity);
    assert.deepEqual(flight.props.turns, { axis: "sagittal", somersaults: side === "left" ? 0.25 : -0.25 });
    assert.deepEqual(play.binding?.timing?.phases[1]?.length, { type: "operation", operation: flight });
    assert.deepEqual(slide.props.on, {
      type: "body", part: `${side}Side`, approach: "flight", start: "touchdown", end: "end", friction: 0.6,
    });
  });

  test(`a tackle turns the ${side} hip down before sliding`, () => {
    const play = Sport.slidingTackle({
      side, feet: "both", lean: 0.2, velocity: { x: 0, y: 1, z: 2.5 },
      push: 0.3, settle: 1, friction: 0.6,
    });
    const [flight, slide] = play.binding?.groups?.arrival ?? [];
    assert.ok(flight?.type === "flight" && slide?.type === "glide");
    assert.deepEqual(flight.props.turns, {
      axis: "transverse", somersaults: "hipFirst", twists: side === "left" ? 0.2 : -0.2,
    });
    assert.ok(slide.props.on.type === "body");
    assert.equal(slide.props.on.part, `${side}Hip`);
    assert.equal(slide.props.on.velocity, undefined);
  });
}

test("the high jump uses the mat height, clears the separate bar and loads the mat on the back", () => {
  const play = Sport.fosburyFlop({
    takeoffFoot: "right", push: 0.16, velocity: { x: 3.8, y: 4.6, z: 0.15 },
    twists: 0.5, arch: { trunk: { pitch: -15 } }, bar: "bar",
    mat: { type: "site", entity: "mat", site: "surface" }, frequency: 5, travel: 0.3, absorb: 0.45,
  });
  const [flight, clear, land] = play.binding?.groups?.jump ?? [];
  assert.ok(flight?.type === "flight" && clear?.type === "keepClear" && land?.type === "flightLand");
  assert.equal(flight.props.landingPlacement, "height");
  assert.deepEqual(flight.props.turns, { axis: "transverse", somersaults: -0.25, twists: 0.5 });
  assert.deepEqual(clear.props.obstacle, { type: "entity", entity: "bar" });
  assert.ok(clear.props.regions.includes("heelLeft") && clear.props.regions.includes("upperBack"));
  assert.equal(land.props.feet, "back");
  assert.deepEqual(land.props.on, { kind: "prop", subject: "mat", point: "surface", carries: false });
  assert.deepEqual(land.props.give, { type: "cushion", frequency: 5, travel: 0.3 });
});
