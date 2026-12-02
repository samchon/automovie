import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A called gait keeps its plant through the opening of a turn and then
 * follows a moving station in film time while its strikes follow the cue.
 *
 * Scenarios:
 *
 * 1. The station starts behind the walker and moves straight at 0.8 m/s. Its
 *    beats are slower than the gait's nominal half-second steps. The events
 *    are ordered, and the foot is planted at the start of the turn.
 * 2. Two reads a quarter second apart during travel show 0.2 m of progression.
 *    The root-only and complete readers agree in forward and shuffled reads.
 * 3. An opening just wider than the walker's chest admits the plan, and making
 *    it just narrower reports the actual reach refusal and feasible breadth.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A called gait uses the same film clock for cue placement, a planted opening and travelling along its station.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one gait with a stored body, a linear station and a beat cue. Samples the public prepared posture track and queries a slightly narrower doorway through the same gait entry.
 * @evidence contracts/development/testing.md#independent-expectations The station's declared speed fixes the travel difference. Ground height and the opening plant fix the world contact bounds. The measured chest breadth fixes the doorway boundary.
 */
export async function test_motions_actions_walk_opening_turn(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const offset: number = 4;
  const speed: number = 0.8;
  const distance: number = 3;
  const to: IAutoMovieVector3 = { x: 0, y: 0, z: -distance };
  const context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  > = {
    ...motionActionContext<Omit<IAutoMovieMotionHumanWalkParams, "pace">>(
      body,
      {
        to,
        station: {
          slot: 0,
          formation: {
            blocks: [
              {
                count: 1,
                layout: {
                  kind: "line",
                  files: 1,
                  ranks: 1,
                  spacing: { lateral: 1, depth: 1 },
                },
              },
            ],
            frame: {
              kind: "trajectory",
              samples: [
                { time: offset, x: 0, y: 0, z: 0 },
                { time: offset + distance / speed, ...to },
              ],
            },
          },
        },
        cadence: { cue: "pulse" },
      },
      { offset },
    ),
    attributes: { discipline: 1 },
    cue: () =>
      Array.from({ length: 20 }, (_, k) => ({
        name: "beat",
        time: offset + 0.73 + k * 0.55,
      })),
  };
  const gait: IAutoMovieMotionHumanWalkGait = {
    called: true,
    froude: speed ** 2 / (AutoMovieEngineGravity.STANDARD * body.measure.hipHeight),
    step: (): number => (speed * 0.5) / body.measure.hipHeight,
    swing: 0.8,
    lift: 0.05,
    arms: { shoulder: 0, elbow: 0, swing: 0 },
    lean: 0,
  };
  const breadth: number = body.measure.chestBreadth;
  function obstacle(width: number): IAutoMovieMotionHumanObstacle {
    return {
      subject: "doorway",
      footprint: [
        { x: -1, y: 0, z: -0.64 },
        { x: 1, y: 0, z: -0.64 },
        { x: 1, y: 0, z: -0.72 },
        { x: -1, y: 0, z: -0.72 },
      ],
      bottom: 0,
      top: body.measure.stature + 0.1,
      apertures: [
        {
          id: "opening",
          at: { x: 0, y: 0, z: -0.68 },
          across: { x: 1, y: 0, z: 0 },
          width,
          height: body.measure.stature + 0.05,
        },
      ],
    };
  }
  const part = AutoMovieMotionHumanStep.gait(
    { ...context, obstacles: () => [obstacle(breadth + 0.001)] },
    { gait },
  );
  const track = part.tracks.find((track) => track.type === "posture")!;
  const readRoot = track.prepareRead!(["root"]);
  const strikes: number[] = part.events
    .filter((event: IAutoMovieMotionEvent): boolean =>
      /HeelStrike\d+$/.test(event.name),
    )
    .map((event: IAutoMovieMotionEvent): number => event.ratio * part.end);
  TestValidator.predicate(
    "the heel strikes are ordered and reflect the slower cues",
    strikes.length >= 5 &&
      strikes.every((t, i) => i === 0 || t > strikes[i - 1]!) &&
      strikes.some((t, i) => i > 0 && t - strikes[i - 1]! > 0.51),
  );

  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  function plant(t: number): IAutoMovieVector3 {
    const posture: IAutoMovieMotionHumanPosture = track.read(t);
    const goal = posture.limbs.leftLeg!;
    const foot: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
      display(posture),
    )[AutoMovieEngineBoneIndex.leftFoot]!;
    return AutoMovieEngineVector3.add(
      foot.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, goal.contact!),
    );
  }
  const planted: IAutoMovieVector3 = plant(0.075);
  const opening: IAutoMovieVector3 = plant(0.15);
  TestValidator.predicate(
    "the opening plant stays on the floor",
    planted.y >= -AutoMovieEngineFilmTolerance.RIGID &&
      opening.y >= -AutoMovieEngineFilmTolerance.RIGID &&
      planted.y <= AutoMovieEngineFilmTolerance.SITE &&
      opening.y <= AutoMovieEngineFilmTolerance.SITE &&
      AutoMovieEngineVector3.distance(planted, opening) <=
        AutoMovieEngineFilmTolerance.SLIP,
  );
  const earlier: number = part.end - 1.4;
  const later: number = earlier + 0.25;
  const a: IAutoMovieVector3 = track.read(earlier).root;
  const b: IAutoMovieVector3 = track.read(later).root;
  TestValidator.predicate(
    "steady travel follows film time and survives shuffled reads",
    nclose(a.z - b.z, speed * 0.25, AutoMovieEngineFilmTolerance.REFINEMENT) &&
      vclose(readRoot(later).root, b, 1e-12) &&
      vclose(readRoot(earlier).root, a, 1e-12) &&
      vclose(track.read(later).root, b, 1e-12) &&
      vclose(track.read(-1).root, track.read(0).root, 1e-12) &&
      vclose(track.read(part.end + 1).root, track.read(part.end).root, 1e-12),
  );
  let refusal: unknown;
  try {
    AutoMovieMotionHumanStep.gait(
      { ...context, obstacles: () => [obstacle(breadth - 0.001)] },
      { gait },
    );
  } catch (error) {
    refusal = error;
  }
  TestValidator.predicate(
    "the nearest narrower opening reports a reach refusal",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "reach" &&
      refusal.axis === "path" &&
      refusal.feasible?.kind === "range" &&
      refusal.feasible.minimum === breadth,
  );
}
