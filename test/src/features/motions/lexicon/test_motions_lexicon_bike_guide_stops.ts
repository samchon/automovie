import { AutoMovieArchetypeBicycle } from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRide,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { fittedBicycle } from "../../internal/fittedBicycle";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/** The film's frame rate. */
const RATE: number = 24;

/**
 * An athlete wheeling a bicycle by hand stops with it: while the bicycle
 * stands through a pause, the athlete's feet stay planted and no foot lands.
 *
 * The bicycle rolls along +Z, read through the public `bikeGuide` law
 * (`AutoMovieMotionHumanRide.bikeGuide`): 1 m by 1 s, a pause from 1 s to
 * 2 s, on to 2 m by 3 s, a 0.2 s pause, and 2.5 m at 3.6 s. An m-average
 * athlete walks it on its left.
 *
 * Scenarios:
 *
 * 1. Each foot stays within the film's slip bound
 *    (`AutoMovieEngineFilmTolerance.SLIP`, 5 mm) of where it stands at the
 *    first frame of the long pause, at every 24 Hz frame up to its end.
 * 2. No step (`step{k}`) lands inside the long pause, and the hand takes the
 *    grip (`take`) before the first step lands.
 * 3. The take passes the motion audit.
 */
export async function test_motions_lexicon_bike_guide_stops(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bicycle: ReturnType<typeof AutoMovieArchetypeBicycle.create> =
    fittedBicycle(body, 1);
  const duration: number = 3.6;
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "bike-guide-stops",
      laws: [AutoMovieMotionHumanRide.bikeGuide],
      props: [
        AutoMovieMotionHumanObject.prop(
          "bike",
          bicycle,
          { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          (seconds: number): IAutoMovieRigidTransform => ({
            position: { x: 0, y: 0, z: along(seconds) },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          }),
        ),
      ],
      performers: [
        {
          subject: "athlete",
          body,
          at: { x: 0.6, y: 0, z: -0.2 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("athlete").registered(
        "bikeGuide",
        { on: "bike", side: "left", duration },
        "guide",
      ).node,
    });

  // 1. The feet stand while the bicycle does.
  const first: number = Math.ceil(1 * RATE);
  const last: number = Math.floor(2 * RATE) - 1;
  for (const foot of ["leftFoot", "rightFoot"] as const) {
    const planted: IAutoMovieVector3 = place(film, foot, first / RATE);
    let worst: number = 0;
    for (let frame: number = first; frame <= last; ++frame)
      worst = Math.max(
        worst,
        AutoMovieEngineVector3.distance(
          place(film, foot, frame / RATE),
          planted,
        ),
      );
    TestValidator.predicate(
      `the ${foot} stands through the long pause, worst slip ${(worst * 1000).toFixed(2)} mm`,
      worst <= AutoMovieEngineFilmTolerance.SLIP,
    );
  }

  // 2. No landing while the bicycle stands; the grip comes first.
  const guide: IAutoMovieMotionHumanSegment = film
    .segments("athlete")
    .find(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.id === "guide",
    )!;
  const at = (event: IAutoMovieMotionEvent): number =>
    guide.start + event.share * guide.plan.duration;
  const landings: number[] = guide.plan.events
    .filter((event: IAutoMovieMotionEvent): boolean =>
      /^step\d+$/u.test(event.name),
    )
    .map(at);
  TestValidator.predicate(
    `no step lands inside the long pause: ${landings.map((t: number): string => t.toFixed(3)).join(", ")}`,
    landings.length !== 0 &&
      landings.every((t: number): boolean => t <= first / RATE || t >= 2),
  );
  const take: IAutoMovieMotionEvent | undefined = guide.plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "take",
  );
  TestValidator.predicate(
    "the hand takes the grip before the first step lands",
    take !== undefined && at(take) <= Math.min(...landings),
  );

  // 3. The whole take.
  assertTakeClean("bicycle wheeled with two pauses", film);
}

/** The bicycle's distance along +Z at a film second, metres. */
function along(seconds: number): number {
  if (seconds <= 1) return Math.max(0, seconds);
  if (seconds <= 2) return 1;
  if (seconds <= 3) return seconds - 1;
  if (seconds <= 3.2) return 2;
  if (seconds <= 3.6) return 2 + (seconds - 3.2) * 1.25;
  return 2.5;
}

/** A foot bone's displayed world position at a film second. */
function place(
  film: AutoMovieMotionHumanPerformance,
  bone: AutoMovieHumanoidBone,
  seconds: number,
): IAutoMovieVector3 {
  return film.bones("athlete", seconds).get(bone)!.worldPosition;
}
