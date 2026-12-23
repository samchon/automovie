import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanHand, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { capturePerformance } from "../../../../executable/cases/capturePerformance";
import { here } from "../../../../internal/test/here";
import { heldPose, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandFrame } from "./AutoMovieMotionHumanHandFrame";

const SIDES = ["right", "left"] as const satisfies readonly AutoMovieHumanSide[];
const SURFACES = ["palm", "handBack", "grip", "indexTip", "thumbTip"] as const satisfies readonly IAutoMovieMotionHumanHand.Surface[];

test("site spells a surface of either hand as the skeleton names it", (): void => {
  assert.deepEqual(
    SIDES.map((side) => [...SURFACES, "indexPad" as const].map((surface) => AutoMovieMotionHumanHandFrame.site(side, surface))),
    [
      ["palmRight", "handBackRight", "gripRight", "indexTipRight", "thumbTipRight", "indexPadRight"],
      ["palmLeft", "handBackLeft", "gripLeft", "indexTipLeft", "thumbTipLeft", "indexPadLeft"],
    ],
  );
});

test("prepareAt asks a film for the frame of that surface on that hand, +Y out of it and +Z along the fingers, on unlike people", (): void => {
  for (const body of UNLIKE_PEOPLE)
    for (const side of SIDES) {
      const frames = framesOf(body, side);
      const where = `${body} ${side}`;
      const palm = frames.palm;
      // The two hands hang on their own sides of a person who faces +Z.
      assert.equal(Math.sign(palm.at.x), side === "left" ? 1 : -1, where);
      // The palm looks away from the back of the hand, and the back looks away from the palm.
      const through: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(palm.at, frames.handBack.at);
      assert.ok(AutoMovieGeometryVector3.dot(through, palm.out) > 0, where);
      assert.ok(AutoMovieGeometryVector3.dot(through, frames.handBack.out) < 0, where);
      // What the hand grips lies before the palm, and the index tip lies along the fingers.
      assert.ok(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(frames.grip.at, palm.at), palm.out) > 0, where);
      assert.ok(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(frames.indexTip.at, palm.at), palm.along) > 0, where);
      // The thumb is the shorter way.
      assert.ok(
        AutoMovieGeometryVector3.distance(frames.thumbTip.at, palm.at) < AutoMovieGeometryVector3.distance(frames.indexTip.at, palm.at),
        where,
      );
    }
});

/** One surface's place, its outward normal and its forward direction in the world. */
interface IRead {
  at: IAutoMovieVector3;
  out: IAutoMovieVector3;
  along: IAutoMovieVector3;
}

/** Ask a prepared film of a standing person for every tried surface of one hand. */
function framesOf(body: (typeof UNLIKE_PEOPLE)[number], side: AutoMovieHumanSide): Record<(typeof SURFACES)[number], IRead> {
  const location = here();
  const { source } = capturePerformance({
    name: `hand-frame-${body}-${side}`,
    location,
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "stand", location, ...heldPose("stand", 0.2) }),
  });
  const film = motionSession().motion.author.prepare(source, {
    frames: SURFACES.map((surface) => AutoMovieMotionHumanHandFrame.prepareAt("a", side, surface)),
  });
  if (!film.success) assert.fail(JSON.stringify(film.errors));
  const read = readPerformance(film.value, 0.1).performers[0]!.frames.map(({ world }): IRead => ({
    at: world.translation,
    out: AutoMovieGeometryQuaternion.rotateVector(world.rotation, { x: 0, y: 1, z: 0 }),
    along: AutoMovieGeometryQuaternion.rotateVector(world.rotation, { x: 0, y: 0, z: 1 }),
  }));
  assert.equal(read.length, SURFACES.length);
  return Object.fromEntries(SURFACES.map((surface, i) => [surface, read[i]!])) as Record<(typeof SURFACES)[number], IRead>;
}
