import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryLinkedTrack,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoverySceneNumericalFixture } from "../test/recovery/createRecoverySceneNumericalFixture";
import { admitRecoveryCameraScene } from "../camera-estimation/admitRecoveryCameraScene";
import { linkRecoveryCameraTracks } from "../image-descriptors/linkRecoveryCameraTracks";
import { completeRecoverySceneCheckpoint } from "./completeRecoverySceneCheckpoint";

describe("completeRecoverySceneCheckpoint", (): void => {
  // With the generating poses of views 0-2 the 48 points seen twice among
  // them are proposed and fit; points 48-71 have one registered view.
  const fixture = createRecoverySceneNumericalFixture();
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
  const tracks: IAutoMovieRecoveryLinkedTrack[] =
    requireRecoveryValue(linkRecoveryCameraTracks(fixture.features, fixture.pairs, fixture.input.budget)).tracks;
  const poses: (IAutoMovieRecoveryMapPose | null)[] = fixture.poses.map((pose: IAutoMovieRecoveryMapPose, at: number) => (at < 3 ? pose : null));
  function ledger(): IAutoMovieRecoverySceneWork {
    return { cameraAttempts: 0, resectionTrials: 0, triangulations: 0, triangulationRefusals: 0, jointFits: 0, jointIterations: 0 };
  }

  test("accepts the exact component and keeps its generating poses", (): void => {
    const proposals: [number, number][] = [];
    const work: IAutoMovieRecoverySceneWork = ledger();
    const checkpoint: ReturnType<typeof completeRecoverySceneCheckpoint> = completeRecoverySceneCheckpoint(
      poses,
      [],
      tracks,
      charts,
      fixture.input.policy,
      fixture.input.budget,
      work,
      (): undefined => undefined,
      (points: number, observations: number): undefined => {
        proposals.push([points, observations]);
      },
    );
    assert.ok(checkpoint.success);
    const result: IAutoMovieRecoverySceneCheckpoint = checkpoint.value;
    assert.deepEqual([result.accepted, result.reasons, result.landmarks.length], [true, [], 48]);
    assert.deepEqual(proposals[0], [48, 120], "the first proposal holds every triangulated observation");
    result.poses.forEach((pose: IAutoMovieRecoveryMapPose | null, at: number): void => {
      const truth: IAutoMovieRecoveryMapPose | null = poses[at];
      assert.ok(
        truth === null
          ? pose === null
          : pose !== null &&
              pose.rotation.every((value: number, axis: number): boolean => Math.abs(value - truth.rotation[axis]) <= 1e-6) &&
              pose.translation.every((value: number, axis: number): boolean => Math.abs(value - truth.translation[axis]) <= 1e-6),
        `camera ${at}`,
      );
    });
    assert.ok(result.maximumReprojectionErrorPx !== null && result.maximumReprojectionErrorPx <= 1e-6, `${result.maximumReprojectionErrorPx}`);
    assert.ok(work.jointFits >= 1, "at least one joint fit");
    assert.ok(work.jointIterations >= result.joint!.iterations, "the iterations of every fit");
    const [first] = poses;
    assert.ok(first !== null);
    assert.ok(first.translation.every((value: number): boolean => value === 0), "the input poses are not mutated");
  });

  test("holds the gauge on any two registered views", (): void => {
    // The same cameras seen from view 2, with view 1 at the unit baseline.
    const origin: IAutoMovieRecoveryMapPose = fixture.poses[2]!;
    const back: number[] = AutoMovieGeometryMatrix3.transpose(origin.rotation);
    function turn(pose: IAutoMovieRecoveryMapPose, length: number): IAutoMovieRecoveryMapPose {
      const rotation: number[] = AutoMovieGeometryMatrix3.multiply(pose.rotation, back);
      const moved: [number, number, number] = AutoMovieGeometryMatrix3.apply(rotation, origin.translation);
      return { rotation, translation: [0, 1, 2].map((at: number): number => (pose.translation[at]! - moved[at]!) / length) as [number, number, number] };
    }
    const length: number = Math.hypot(...turn(fixture.poses[1]!, 1).translation);
    const turned: (IAutoMovieRecoveryMapPose | null)[] = fixture.poses.map((pose: IAutoMovieRecoveryMapPose, at: number) =>
      at === 2 ? { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 0] } : at < 3 ? turn(pose, length) : null,
    );
    const checkpoint: ReturnType<typeof completeRecoverySceneCheckpoint> = completeRecoverySceneCheckpoint(
      turned, [], tracks, charts, fixture.input.policy, fixture.input.budget, ledger(),
      (): undefined => undefined, undefined, undefined, undefined, [2, 1],
    );
    assert.ok(checkpoint.success, JSON.stringify(checkpoint.success ? null : checkpoint.errors));
    checkpoint.value.poses.forEach((pose: IAutoMovieRecoveryMapPose | null, at: number): void =>
      assert.ok(
        pose === null
          ? turned[at] === null
          : [...pose.rotation, ...pose.translation].every(
              (value: number, axis: number): boolean => Math.abs(value - [...turned[at]!.rotation, ...turned[at]!.translation][axis]!) <= 1e-6,
            ),
        `camera ${at}`,
      ),
    );
  });

  test("hands the tracks without a point to the observer and measures a refused proposal", (): void => {
    // No two rays of this scene meet at 1.5 radians, so nothing is left to fit.
    const refused: string[][] = [];
    assert.throws(
      () => completeRecoverySceneCheckpoint(
        poses, [], tracks, charts, { ...fixture.input.policy, minimumPointParallaxRadians: 1.5 }, fixture.input.budget, ledger(),
        (): undefined => undefined,
        (_points, _observations, _report, without): undefined => {
          refused.push(without.map(({ reasons }): string => reasons.join()));
        },
      ),
      { termination: "missingEvidence" },
    );
    assert.deepEqual(refused, [new Array<string>(48).fill("low-point-parallax")]);
    // One iteration does not converge from moved cameras, but the fit is measured.
    const moved: (IAutoMovieRecoveryMapPose | null)[] = poses.map((pose, at: number) =>
      pose !== null && at === 2 ? { ...pose, translation: [pose.translation[0], pose.translation[1], pose.translation[2] + 0.001] } : pose,
    );
    const cut: ReturnType<typeof completeRecoverySceneCheckpoint> = completeRecoverySceneCheckpoint(
      moved, [], tracks, charts, fixture.input.policy, { ...fixture.input.budget, maxRefinementIterations: 1 }, ledger(), (): undefined => undefined,
    );
    assert.ok(!cut.success && cut.value !== null);
    assert.deepEqual(cut.value.reasons, ["joint-not-converged"]);
    assert.ok(cut.value.maximumReprojectionErrorPx !== null && cut.value.maximumReprojectionErrorPx > 0);
    assert.ok(cut.value.minimumPointParallaxRadians !== null && cut.value.minimumPointParallaxRadians > 0);
  });

  test("ends before a joint fit that a spent total no longer allows", (): void => {
    const work: IAutoMovieRecoverySceneWork = { ...ledger(), jointFits: 3 };
    const ended: ReturnType<typeof completeRecoverySceneCheckpoint> = completeRecoverySceneCheckpoint(
      poses, [], tracks, charts, fixture.input.policy, { ...fixture.input.budget, maxJointFits: 3 }, work, (): undefined => undefined,
    );
    assert.ok(!ended.success && ended.value !== null);
    assert.deepEqual(
      [ended.errors.map(({ kind }): string => kind), ended.value.joint, ended.value.maximumReprojectionErrorPx, work.jointFits],
      [["scene-budget"], null, null, 3],
    );
  });

  test("refuses anchors that are not two registered views", (): void => {
    for (const anchors of [[0, 3], [1, 1]] as const)
      assert.throws(
        () => completeRecoverySceneCheckpoint(
          poses, [], tracks, charts, fixture.input.policy, fixture.input.budget, ledger(),
          (): undefined => undefined, undefined, undefined, undefined, anchors,
        ),
        /two registered views must anchor the gauge/u,
      );
  });
});
