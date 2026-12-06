import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanCourt as Court,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Prepare the planted finish of a closeout on its bilateral contest clock.
 *
 * Scenarios:
 * 1. On the neutral animated stance, both feet keep their plants and both
 *    palms face forward with fingers up at their raised keys.
 * 2. With an aim point and half pace, the same keys and cuts occur on the
 *    doubled action clock.
 * 3. Zero pace is refused before the reach is fit.
 */
export async function test_motions_sport_court_high_hand_contest_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const beats = [
    ["ready", 0.34],
    ["strokeStart", 0.34],
    ["stroke", 0.89],
    ["strokeEnd", 1.11],
    ["relax", 1.35],
  ] as const;
  for (const [params, tempo] of [
    [{}, 1],
    [{ manner: { pace: 0.5 }, at: { x: 0, y: 1.8, z: 2 } }, 2],
  ] as const) {
    const motion: IAutoMovieMotionHumanPrepared = Court.highHandContest(
      motionActionContext(body, params, { offset: 3 }),
    );
    TestValidator.equals(
      "contest event order",
      motion.events.map(({ name }) => name),
      beats.map(([name]) => name),
    );
    beats.forEach(([name, time], index) => {
      TestValidator.predicate(
        name,
        nclose(motion.events[index]!.time, time * tempo),
      );
    });
    TestValidator.predicate("contest end", nclose(motion.end, 1.69 * tempo));
    TestValidator.equals("peak contest", motion.decisive, "stroke");
    TestValidator.equals(
      "no transfer or flight",
      [motion.holds, motion.launches, motion.flights],
      [[], [], 0],
    );
    for (const side of ["left", "right"] as const) {
      const limb = `${side}Arm` as const;
      const foot = `${side}Foot` as const;
      TestValidator.predicate(
        `${foot} stays planted`,
        motion.contacts.some(
          ({ part, kind, start, end, support }) =>
            part === foot &&
            kind === "plant" &&
            start === 0 &&
            end === 1 &&
            support.kind === "ground",
        ),
      );
      const track = motion.tracks.find(
        (candidate) => candidate.type === "limb" && candidate.limb === limb,
      );
      if (track?.type !== "limb") throw new Error(`Expected ${limb} track`);
      TestValidator.predicate(
        `${limb} contests and returns`,
        track.start === 0 && track.end === motion.end,
      );
      const palm =
        body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
      for (const [phase, seconds] of [beats[0], beats[2], beats[4]]) {
        const key: number = track.rotation.times.findIndex((time) =>
          nclose(time, seconds * tempo),
        );
        if (key < 0) throw new Error(`Expected ${limb} key at ${phase}`);
        const [x, y, z, w] = track.rotation.origins!.slice(
          4 * key,
          4 * key + 4,
        );
        const rotation: IAutoMovieQuaternion = { x: x!, y: y!, z: z!, w: w! };
        TestValidator.predicate(
          `${side} palm faces forward with fingers up at ${phase}`,
          AutoMovieEngineQuaternion.rotateVector(rotation, palm.normal).z >
            Math.SQRT1_2 &&
            AutoMovieEngineQuaternion.rotateVector(rotation, palm.forward!).y >
              Math.SQRT1_2,
        );
      }
    }
    for (const next of ["stand", "walk", "ballSport", "stageCatch"] as const) {
      TestValidator.equals(
        next,
        motion.interrupts[next]?.map(({ window }) => window),
        [{ start: next === "stageCatch" ? "stroke" : "relax", end: 1 }],
      );
    }
  }
  TestValidator.error("zero pace is inadmissible", () => {
    try {
      Court.highHandContest(motionActionContext(body, { manner: { pace: 0 } }));
    } catch (error) {
      if (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "manner.pace"
      )
        throw error;
    }
  });
}
