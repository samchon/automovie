import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The stock span cord declares geodesic tethers at its rest length, so a heavy
 * cord solved at one sweep a step never runs farther from what holds it than
 * the cord's length between them.
 *
 * Scenarios:
 *
 * 1. `AutoMovieMotionHumanObject.cord` on a 1 m span declares tethers of stretch 1
 *    along the cord.
 * 2. Hung between its two attachments 0.2 m apart under four gravities and solved
 *    with one sweep a step, every particle stays within its rest arc of the
 *    nearer attachment; the same cord without tethers sags past it.
 */
export function test_motions_perform_object_cord_tethers(): void {
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.cord(
    MODEL,
    "strap",
    {
      subject: "strap",
      owner: { subject: "bag", frame: FRAME },
      links: LINKS,
      mass: 0.5,
      solver: {
        fixedStepDuration: 1 / 60,
        gravity: { x: 0, y: -4 * G, z: 0 },
        drag: 0,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 0 },
        referenceSpeed: 4,
        maxSteps: STEPS,
      },
      friction: 0,
    },
  );
  const domain = prop.soft;
  if (domain === undefined || !("lattice" in domain))
    throw new Error("a model cord must declare a lattice");
  TestValidator.equals(
    "the cord declares rest-length tethers",
    domain.tethers,
    {
      distance: "geodesic",
      stretch: 1,
    },
  );

  const tethered: number = overrun(domain);
  const untethered: number = overrun({ ...domain, tethers: null });
  TestValidator.predicate(
    `the tethered cord stays within its rest arc of what holds it (${tethered} m)`,
    tethered <= 1e-9,
  );
  TestValidator.predicate(
    `the untethered cord sags past its rest arc (${untethered} m)`,
    untethered > 0.01,
  );
}

/** Standard gravity, m/s^2 (CGPM 1901). */
const G: number = 9.80665;

/** The cord's links. */
const LINKS: number = 10;

/** The solved steps. */
const STEPS: number = 120;

/** The owner's frame: 1.5 m up, unturned. */
const FRAME: IAutoMovieMotionHumanProp["frame"] = {
  position: { x: 0, y: 1.5, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A strap of 1 m between two attachments 0.2 m apart. */
const MODEL: IAutoMovieMotionHumanObject.ISpanModel = {
  span: (): IAutoMovieMotionHumanObject.ISpanEnds => ({
    from: { x: -0.1, y: 0, z: 0 },
    to: { x: 0.1, y: 0, z: 0 },
  }),
  spans: [{ id: "strap", radius: 0.005, length: 1 }],
};

/**
 * Solve the cord with both attachments held still and return the most any
 * particle runs past its rest arc from the nearer attachment, metres, over
 * every step.
 */
function overrun(domain: IAutoMovieSoftBodyDomain): number {
  const ends: readonly IAutoMovieVector3[] = [
    { x: -0.1, y: 1.5, z: 0 },
    { x: 0.1, y: 1.5, z: 0 },
  ];
  const boundaries: IAutoMovieSoftBodyBoundarySample[] = Array.from(
    { length: STEPS + 1 },
    (_: unknown, step: number): IAutoMovieSoftBodyBoundarySample => ({
      step,
      anchors: [
        { particle: 0, position: ends[0]! },
        { particle: LINKS, position: ends[1]! },
      ],
      capsules: [],
    }),
  );
  // The rest arc from the first attachment to every particle, along the cord.
  const arc: number[] = [0];
  for (let particle: number = 1; particle <= LINKS; ++particle)
    arc.push(
      arc[particle - 1]! +
        Math.hypot(
          domain.rest[particle * 3]! - domain.rest[particle * 3 - 3]!,
          domain.rest[particle * 3 + 1]! - domain.rest[particle * 3 - 2]!,
          domain.rest[particle * 3 + 2]! - domain.rest[particle * 3 - 1]!,
        ),
    );
  let worst: number = -Infinity;
  AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain)(
    STEPS,
    boundaries,
    {
      step: (
        _index: number,
        positions: Float64Array<ArrayBufferLike>,
      ): void => {
        for (let particle: number = 1; particle < LINKS; ++particle) {
          const reach: number[] = ends.map(
            (end: IAutoMovieVector3, at: number): number =>
              Math.hypot(
                positions[particle * 3]! - end.x,
                positions[particle * 3 + 1]! - end.y,
                positions[particle * 3 + 2]! - end.z,
              ) - (at === 0 ? arc[particle]! : arc[LINKS]! - arc[particle]!),
          );
          worst = Math.max(worst, Math.min(...reach));
        }
      },
    },
  );
  return worst;
}
