import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * How near a solved elbow keeps the arm's segment lengths, metres: the swivel
 * circle is exact, so only the sweep's refinement and its rounding remain.
 */
const LENGTH: number = 1e-6;

/**
 * `AutoMovieMotionHumanBend`'s searches: `solve` places an elbow on the circle
 * a wrist's place leaves it, the allowed place of least strain; `level` the
 * allowed place nearest the shoulder's height; `track` continues `solve`
 * through a primitive's span.
 *
 * The average man stands with his arms down; the left wrist is asked 0.15 m up
 * and 0.2 m forward of where it hangs.
 *
 * Scenarios:
 *
 * 1. The solved elbow keeps the upper arm's and the forearm's lengths, read on
 *    the posture's own shoulder by forward kinematics.
 * 2. It is the least strained: a place turned 30 degrees either way strains no
 *    less, and `strain` of the solved place is finite.
 * 3. The right arm asked the mirrored wrist gives the mirrored elbow.
 * 4. `level` keeps both lengths and stands no farther from the shoulder's
 *    height than `solve`'s place.
 * 5. A wrist 2 m ahead is refused with `reach` on `elbow` by `level`; `solve`
 *    with a fallback returns the fallback's hint, exactly `arm`'s.
 * 6. A track whose wrist rises from half the asked offset to all of it over
 *    1 s: unprepared, it reads `solve` itself; prepared, it reads the same
 *    elbows whether the seconds are read forward or backward, each keeping both
 *    lengths.
 * 7. The same request twice gives the same elbow to the bit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names segment lengths, least strain, mirror symmetry, the level hold, the refusal and fallback, the track's order independence and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner's solve, strain, turn, level, arm and track on the stored body.
 * @evidence contracts/development/testing.md#independent-expectations Segment lengths are read from forward kinematics of the rest arm, the mirror is a sign flip across the midline, the fallback is the preset's own closed form, and order independence compares a track with itself.
 */
export async function test_motions_authoring_bend_solve(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
  );
  const at = (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
    bones.get(bone)!.worldPosition;
  const shoulder: IAutoMovieVector3 = at("leftUpperArm");
  const wrist: IAutoMovieVector3 = at("leftHand");
  const upper: number = AutoMovieEngineVector3.distance(shoulder, at("leftLowerArm"));
  const forearm: number = AutoMovieEngineVector3.distance(at("leftLowerArm"), wrist);
  const keeps = (elbow: IAutoMovieVector3, point: IAutoMovieVector3): boolean =>
    nclose(AutoMovieEngineVector3.distance(shoulder, elbow), upper, LENGTH) &&
    nclose(AutoMovieEngineVector3.distance(elbow, point), forearm, LENGTH);
  const request: IAutoMovieMotionHumanBend.ISolve = {
    body,
    posture,
    side: "left",
    point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
  };

  // 1. The segment lengths.
  const elbow: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve(request);
  TestValidator.predicate("the elbow keeps both segments' lengths", keeps(elbow, request.point));

  // 2. Least strain.
  const least: number = AutoMovieMotionHumanBend.strain(request, elbow);
  TestValidator.predicate(
    "a turned place strains no less",
    Number.isFinite(least) &&
      [30, -30].every(
        (degrees: number): boolean =>
          AutoMovieMotionHumanBend.strain(
            request,
            AutoMovieMotionHumanBend.turn(request, elbow, degrees),
          ) >=
          least - 1e-9,
      ),
  );

  // 3. Mirror: the fixture's arms mirror across x = 0, so does the elbow.
  const mirrored: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve({
    ...request,
    side: "right",
    point: { ...request.point, x: -request.point.x },
  });
  TestValidator.predicate(
    "the mirrored wrist gives the mirrored elbow",
    // Each side's swivel is refined to the sweep's resolution on its own.
    vclose(mirrored, { ...elbow, x: -elbow.x }, 1e-4),
  );

  // 4. The level hold.
  const level: IAutoMovieVector3 = AutoMovieMotionHumanBend.level(request);
  TestValidator.predicate(
    "the level elbow keeps both lengths and stands nearer the shoulder's height",
    keeps(level, request.point) &&
      Math.abs(level.y - shoulder.y) <= Math.abs(elbow.y - shoulder.y) + LENGTH,
  );

  // 5. Beyond reach.
  const far: IAutoMovieMotionHumanBend.ISolve = {
    ...request,
    point: { x: wrist.x, y: wrist.y, z: wrist.z + 2 },
  };
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    (): IAutoMovieVector3 => AutoMovieMotionHumanBend.level(far),
  );
  TestValidator.predicate(
    "beyond reach the level hold refuses on the elbow",
    refusal !== null && refusal.kind === "reach" && refusal.axis === "elbow",
  );
  TestValidator.predicate(
    "with a fallback, solve returns the fallback's own hint",
    vclose(
      AutoMovieMotionHumanBend.solve({ ...far, fallback: "tucked" }),
      AutoMovieMotionHumanBend.arm(body, posture, "left", "tucked"),
      0,
    ),
  );

  // 6. The track: the wrist rises from half the asked offset to all of it, so
  // at every second it stands clear of the thigh the hanging hand rests by.
  const goal = (_p: IAutoMovieMotionHumanPosture, seconds: number): IAutoMovieMotionHumanBend.IWrist => {
    const share: number = 0.5 + 0.5 * seconds;
    return {
      point: { x: wrist.x, y: wrist.y + 0.15 * share, z: wrist.z + 0.2 * share },
    };
  };
  const props: IAutoMovieMotionHumanBend.ITrackProps = {
    body,
    side: "left",
    from: 0,
    to: 1,
    goal,
    fallback: "hang",
  };
  const cold: IAutoMovieMotionHumanBend.ITrack = AutoMovieMotionHumanBend.track(props);
  TestValidator.predicate(
    "an unprepared track reads solve itself",
    vclose(cold.elbow(posture, 1, goal(posture, 1)), elbow, 0),
  );
  const seconds: number[] = [0, 0.25, 0.5, 0.75, 1];
  const read = (order: readonly number[]): Map<number, IAutoMovieVector3> => {
    const track: IAutoMovieMotionHumanBend.ITrack = AutoMovieMotionHumanBend.track(props);
    track.prepare((): IAutoMovieMotionHumanPosture => posture);
    return new Map(
      order.map((s: number): [number, IAutoMovieVector3] => [
        s,
        track.elbow(posture, s, goal(posture, s)),
      ]),
    );
  };
  const forward: Map<number, IAutoMovieVector3> = read(seconds);
  const backward: Map<number, IAutoMovieVector3> = read([...seconds].reverse());
  TestValidator.predicate(
    "a prepared track reads the same elbows in any order, each keeping both lengths",
    seconds.every(
      (s: number): boolean =>
        vclose(forward.get(s)!, backward.get(s)!, 0) &&
        keeps(forward.get(s)!, goal(posture, s).point),
    ),
  );

  // 7. Determinism.
  TestValidator.predicate(
    "the same request twice gives the same elbow",
    JSON.stringify(AutoMovieMotionHumanBend.solve(request)) === JSON.stringify(elbow),
  );
}
