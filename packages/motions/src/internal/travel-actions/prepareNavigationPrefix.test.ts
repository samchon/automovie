import { vclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanNavigation } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { prepareLocomotion } from "../step/prepareLocomotion";
import { prepareNavigationPrefix } from "./prepareNavigationPrefix";

/**
 * Fit the longest admitted part of a bent route to a shorter clock.
 *
 * Scenarios:
 *
 * 1. A gait of 0.75 m footfalls every 0.5 s fits five footfalls, 3.75 m, in
 *    2.5 s. The kept prefix turns the route's corner at 3 m and stops within
 *    one site tolerance short of 3.75 m.
 * 2. A trial the gait refuses is never kept, even when its schedule fits.
 * 3. A clock shorter than one footfall keeps no prefix.
 *
 * Each search measures at most ceil(log2(length / site)) trials.
 */
describe("prepareNavigationPrefix", () => {
  const SITE: number = AutoMovieCoreFilmTolerance.SITE;
  const corner: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  const path: AutoMovieMotionHumanNavigation.IPath = {
    origin: { x: 0, y: 0, z: 0 },
    waypoints: [corner, { x: 3, y: 0, z: 4 }],
  };
  const TRIALS: number = Math.ceil(Math.log2(7 / SITE));

  interface ITrial {
    readonly sequence: AutoMovieMotionHumanNavigation.IPath["waypoints"];
    readonly distance: number;
    readonly value: IAutoMovieMotionHumanStep.IPreparedLocomotion;
  }

  /** Measure each trial along its waypoints, refusing walks beyond `admitted` metres. */
  function gait(
    trials: ITrial[],
    admitted: number,
  ): (sequence: AutoMovieMotionHumanNavigation.IPath["waypoints"]) => ReturnType<typeof prepareLocomotion> {
    return (sequence) => {
      let from: IAutoMovieVector3 = path.origin;
      let distance: number = 0;
      for (const to of sequence) {
        distance += AutoMovieCoreVector3.distance(from, to);
        from = to;
      }
      const refused: boolean = distance > admitted;
      const value: IAutoMovieMotionHumanStep.IPreparedLocomotion = {
        end: refused ? 0 : 0.5 * Math.ceil(distance / 0.75),
        place: (): never => {
          throw new Error("A route trial is never placed.");
        },
      };
      trials.push({ sequence, distance, value });
      return refused
        ? {
            success: false,
            value,
            errors: [toHumanMotionError({
              kind: "reach",
              axis: "path",
              value: distance,
              reason: "the walk leaves the admitted floor",
              fix: "shorten the walk",
            }, 0)],
          }
        : { success: true, value };
    };
  }

  /** The trial whose schedule the search kept. */
  function kept(trials: readonly ITrial[], value: IAutoMovieMotionHumanStep.IPreparedLocomotion): ITrial {
    const trial: ITrial | undefined = trials.find((candidate: ITrial): boolean => candidate.value === value);
    assert.ok(trial !== undefined, "the kept schedule is a measured trial");
    return trial;
  }

  test("keeps the longest prefix of whole footfalls around the route's corner", () => {
    const trials: ITrial[] = [];
    const fitted = prepareNavigationPrefix(path, 2.5, gait(trials, Infinity));
    assert.ok(fitted !== undefined);
    assert.ok(trials.length <= TRIALS, `${trials.length} trials`);
    const { sequence, distance } = kept(trials, fitted.value);
    assert.ok(distance > 3.75 - SITE && distance <= 3.75, `${distance} m`);
    assert.equal(fitted.value.end, 2.5);
    assert.equal(sequence.length, 2);
    assert.deepEqual(sequence[0], corner);
    assert.ok(vclose(sequence[1]!, { x: 3, y: 0, z: 0.75 }, SITE));
  });

  test("keeps no refused trial, and nothing when one footfall overruns the clock", () => {
    const trials: ITrial[] = [];
    const fitted = prepareNavigationPrefix(path, 100, gait(trials, 3.5));
    assert.ok(fitted !== undefined);
    assert.ok(trials.length <= TRIALS, `${trials.length} trials`);
    assert.ok(trials.some(({ distance }: ITrial): boolean => distance > 3.5), "a fitting refusal was measured");
    const { distance } = kept(trials, fitted.value);
    assert.ok(distance > 3.5 - SITE && distance <= 3.5, `${distance} m`);

    const none: ITrial[] = [];
    assert.equal(prepareNavigationPrefix(path, 0.25, gait(none, Infinity)), undefined);
    assert.ok(none.length <= TRIALS, `${none.length} trials`);
  });
});
