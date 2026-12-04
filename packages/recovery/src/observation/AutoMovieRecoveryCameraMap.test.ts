import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryFeasibleDiagnostics,
  IAutoMovieRecoveryFeasibleFit,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleModel,
  IAutoMovieRecoveryFeasibleProblem,
  IAutoMovieRecoveryFeasibleTrials,
  IAutoMovieRecoveryFeasibleTrialSelection,
  IAutoMovieRecoveryMapJointFit,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoverySqpArc,
  IAutoMovieRecoveryUntiltedEstimate,
  IAutoMovieSimplexAtom,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import {
  createRecoveryConflictingSceneFixture,
} from "../../../../test/src/support/recovery/createRecoveryConflictingSceneFixture";
import { createRecoverySceneInput } from "../../../../test/src/support/recovery/createRecoverySceneInput";
import { createRecoverySceneNumericalFixture } from "../../../../test/src/support/recovery/createRecoverySceneNumericalFixture";
import {
  recoveryStereoChart as chart,
} from "../../../../test/src/support/recovery/recoveryStereoChart";
import {
  assert,
  describe,
  test,
} from "../../../../test/src/support/unit";
import {
  AutoMovieRecoveryCameraMap,
  AutoMovieRecoveryFeasibleCapacityError,
} from "../index";

describe("AutoMovieRecoveryCameraMap", (): void => {
  describe("scene admission and capacity", (): void => {
    test("accounts for curvature work before admitting the retained arrays", (): void => {
      // The camera and point dimensions determine the retained coefficients
      // before any curvature can be admitted.

      let charged: number = 0;
      function charge(work: number): void {
        charged += work;
      }
      const roomy = AutoMovieRecoveryCameraMap.admitMapCurvature(
        6,
        2,
        4,
        100,
        100000,
        100000,
        charge,
      );
      assert.equal(roomy.eligible, true, "eligible");
      assert.equal(roomy.retainedEntries, 10060, "retained");
      assert.equal(roomy.work, 718976, "work");
      assert.equal(charged, 512, "charged");
      const tight = AutoMovieRecoveryCameraMap.admitMapCurvature(
        6,
        2,
        4,
        100,
        5000,
        100000,
        charge,
      );
      assert.equal(tight.eligible, false, "not eligible");
      assert.equal(tight.retainedEntries, 356, "fixed only");
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.admitMapCurvature(
            6,
            2,
            4,
            0,
            100000,
            100000,
            charge,
          ),
        "a zero base",
      );
    });

    test("charges the scene's reduced linear storage at its inclusive limit", (): void => {
      // Five reduced camera columns need 16 * 25 + 64 fixed entries. One
      // observation and one point add 16 * 9 and 12 * 9 entries.

      function budget(entries: number): IAutoMovieRecoveryCameraSceneBudget {
        return {
          maxPixels: 1,
          maxDescriptorPairs: 1,
          maxTracks: 1,
          maxObservations: 1,
          maxResectionTrials: 1,
          minimumResectionTrials: 1,
          maxLocalRefinements: 1,
          maxRefinementIterations: 1,
          maxLinearEntries: 1,
          maxSingularSweeps: 1,
          maxViews: 2,
          maxCameraAttempts: 1,
          maxTotalResectionTrials: 1,
          maxTriangulations: 1,
          maxJointFits: 1,
          maxLinearWork: 1,
          maxResidentLinearEntries: entries,
        };
      }
      function refusal(call: () => void): string | null {
        try {
          call();
          return null;
        } catch (error) {
          return error instanceof Error ? error.name : null;
        }
      }
      assert.deepStrictEqual(
        [
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(716),
              2,
              1,
              1,
            ),
          ),
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(715),
              2,
              1,
              1,
            ),
          ),
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(726),
              2,
              1,
              1,
              10,
            ),
          ),
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(725),
              2,
              1,
              1,
              10,
            ),
          ),
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(1_000_000),
              1,
              1,
              1,
            ),
          ),
        ],
        [
          null,
          "RecoverySceneBudget",
          null,
          "RecoverySceneBudget",
          "RecoverySceneBudget",
        ],
        "the slots",
      );
      assert.deepStrictEqual(
        [464, 463].map((amount: number): string | null =>
          refusal((): void =>
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget(amount),
              2,
              0,
              0,
              0,
            ),
          ),
        ),
        [null, "RecoverySceneBudget"],
        "zero populations consume only base slots",
      );
      for (const count of [-1]) {
        for (const [
          label,
          cameras,
          observations,
          landmarks,
          transient,
          capacity,
        ] of [
          ["cameras", count, 0, 0, 0, 10_000],
          ["observations", 2, count, 0, 0, 10_000],
          ["landmarks", 2, 0, count, 0, 10_000],
          ["transient slots", 2, 0, 0, count, 10_000],
          ["capacity", 2, 0, 0, 0, count],
        ] as const)
          assert.equal(
            refusal((): void =>
              AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
                budget(capacity),
                cameras,
                observations,
                landmarks,
                transient,
              ),
            ),
            "RecoverySceneBudget",
            `negative ${label} (${count}) refuses`,
          );
      }
      assert.equal(
        refusal((): void =>
          AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
            budget(Number.MAX_SAFE_INTEGER),
            Number.MAX_SAFE_INTEGER,
            0,
            0,
          ),
        ),
        "RecoverySceneBudget",
        "safe inputs with an unsafe derived total refuse",
      );
    });

    test("registers cameras unlocked by newly registered landmarks", (): void => {
      const fixture: ReturnType<typeof createRecoverySceneNumericalFixture> =
        createRecoverySceneNumericalFixture();
      const before: string = JSON.stringify({
        features: fixture.features,
        pairs: fixture.pairs,
        poses: fixture.poses,
      });
      const result: ReturnType<typeof AutoMovieRecoveryCameraMap.createCameraScene> =
        AutoMovieRecoveryCameraMap.createCameraScene(
          fixture.input,
          fixture.features,
          AutoMovieRecoveryCameraMap.admitCameraScene(fixture.input),
          fixture.pairs,
          fixture.comparisons,
          (): void => {},
        );
      assert.equal(
        result.status === "accepted-sparse-component" &&
          result.stopReason === "all-registered" &&
          result.registeredViews.length === 5 &&
          result.unregisteredViews.length === 0 &&
          result.landmarks.length === 72 &&
          result.revision === 3,
        true,
        "visibility chain completes one qualified component",
      );
      assert.equal(
        result.attempts
          .map(
            (attempt: (typeof result.attempts)[number]): number =>
              attempt.viewIndex,
          )
          .join(",") === "2,3,4" &&
          result.attempts.every(
            (attempt: (typeof result.attempts)[number]): boolean =>
              attempt.outcome === "accepted" && attempt.candidates === 24,
          ),
        true,
        "registration follows only existing-map support",
      );
      assert.equal(
        result.poses.every(
          (pose: (typeof result.poses)[number], at: number): boolean =>
            pose !== null &&
            pose.rotation.every((value: number, axis: number): boolean =>
              nclose(value, fixture.poses[at]!.rotation[axis]!, 1e-5),
            ) &&
            pose.translation.every((value: number, axis: number): boolean =>
              nclose(value, fixture.poses[at]!.translation[axis]!, 1e-5),
            ),
        ),
        true,
        "all prescribed cameras share the seed gauge",
      );
      for (const landmark of result.landmarks) {
        const first: (typeof landmark.observations)[number] =
          landmark.observations[0]!;
        const identity: number =
          fixture.identities[first.viewIndex]![first.featureIndex]!;
        assert.equal(
          landmark.point.every((value: number, axis: number): boolean =>
            nclose(value, fixture.points[identity]![axis]!, 1e-4),
          ) &&
            landmark.observations.every(
              (observation: (typeof landmark.observations)[number]): boolean =>
                fixture.identities[observation.viewIndex]![
                  observation.featureIndex
                ] === identity,
            ),
          true,
          "prescribed point with unchanged material-index seam",
        );
        assert.equal(
          landmark.supportingViews.every((view: number): boolean =>
            landmark.observations.some(
              (observation: (typeof landmark.observations)[number]): boolean =>
                observation.viewIndex === view,
            ),
          ) && landmark.acuteParallaxDegrees >= 1,
          true,
          "support comes from actual retained images",
        );
      }
      assert.equal(
        result.landmarks.some(
          (landmark: (typeof result.landmarks)[number]): boolean =>
            landmark.observations.every(
              (observation: (typeof landmark.observations)[number]): boolean =>
                observation.viewIndex >= 2,
            ),
        ),
        true,
        "later new points do not require seed visibility",
      );
      assert.equal(
        result.joint?.observationCount === 216 &&
          result.work.cameraAttempts === 3 &&
          result.work.jointFits >= 4 &&
          result.work.triangulations >= 72 &&
          before ===
            JSON.stringify({
              features: fixture.features,
              pairs: fixture.pairs,
              poses: fixture.poses,
            }),
        true,
        "population and unchanged input ownership remain explicit",
      );
    });

    test("withholds conflicting late-image tracks from the seed", (): void => {
      const fixture: ReturnType<typeof createRecoveryConflictingSceneFixture> =
        createRecoveryConflictingSceneFixture();
      const result: ReturnType<typeof AutoMovieRecoveryCameraMap.createCameraScene> =
        AutoMovieRecoveryCameraMap.createCameraScene(
          fixture.input,
          fixture.features,
          AutoMovieRecoveryCameraMap.admitCameraScene(fixture.input),
          fixture.pairs,
          fixture.comparisons,
          (): void => {},
        );
      assert.equal(
        result.seed.matches.length === 23 &&
          result.conflictingTracks === 1 &&
          result.status === "accepted-sparse-component" &&
          result.stopReason === "all-registered" &&
          result.landmarks.length === 70,
        true,
        "global identity policy precedes seed geometry",
      );
      assert.equal(
        result.landmarks.every(
          (landmark: (typeof result.landmarks)[number]): boolean =>
            landmark.observations.every(
              (observation: (typeof landmark.observations)[number]): boolean => {
                const identity: number =
                  fixture.identities[observation.viewIndex]![
                    observation.featureIndex
                  ]!;
                return identity !== 0 && identity !== 48;
              },
            ),
        ),
        true,
        "neither merged identity leaks into accepted points",
      );
    });

    test("preserves scene checkpoints and defaults through explicit routing", (): void => {
      const fixture: ReturnType<typeof createRecoverySceneNumericalFixture> =
        createRecoverySceneNumericalFixture();
      const charts: ReturnType<typeof AutoMovieRecoveryCameraMap.admitCameraScene> =
        AutoMovieRecoveryCameraMap.admitCameraScene(fixture.input);
      function request(): IAutoMovieRecoveryFeasibleJointOptions {
        return {
          directionBudget: {
            maxIterations: 10000,
            maxEntries: 25000,
            maxWork: 10000000000,
          },
          maxResidentLinearEntries: 250000,
          sqpAcceleration: true,
          adaptiveRegularization: true,
          laggedLagrangianMetric: true,
        };
      }
      const before: string = JSON.stringify({
        features: fixture.features,
        pairs: fixture.pairs,
        poses: fixture.poses,
      });
      const routed: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createCameraScene
      > = AutoMovieRecoveryCameraMap.createCameraScene(
        fixture.input,
        fixture.features,
        charts,
        fixture.pairs,
        fixture.comparisons,
        (): void => {},
        request(),
      );
      assert.equal(
        routed.status === "accepted-sparse-component" &&
          routed.seed.success &&
          routed.seed.refusalReasons.length === 0 &&
          routed.seed.consensus.inliers >=
            fixture.input.seedPolicy.minimumInliers &&
          routed.seed.pose.gauge === "first-camera-unit-baseline" &&
          routed.seed.pose.metricScale === "unknown" &&
          routed.stopReason === "no-qualified-growth" &&
          routed.registeredViews.join(",") === "0,1,2" &&
          routed.landmarks.length === 48 &&
          routed.joint?.converged === true &&
          routed.joint.curvature !== undefined &&
          routed.joint.regularization !== undefined &&
          routed.joint.feasible?.normalKktQualified === true &&
          routed.joint.feasible.lastDirection?.certified === true &&
          routed.attempts[0]!.outcome === "accepted" &&
          routed.attempts[0]!.joint?.curvature !== undefined &&
          routed.attempts[0]!.joint?.feasible?.normalKktQualified === true &&
          routed.attempts.some(
            (attempt: (typeof routed.attempts)[number]): boolean =>
              attempt.outcome === "joint-refused" &&
              attempt.reasons.includes("camera-feasible-capacity: resident"),
          ) &&
          routed.budget.maxResidentLinearEntries === 250000,
        true,
        "explicit method uses both checkpoints without bypassing the original ceiling",
      );
      const boundedOptions: IAutoMovieRecoveryFeasibleJointOptions = {
        ...request(),
        maxResidentLinearEntries: 90000,
      };
      const boundedInput: typeof fixture.input = {
        ...fixture.input,
        budget: { ...fixture.input.budget },
      };
      let mutated: boolean = false;
      const bounded: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createCameraScene
      > = AutoMovieRecoveryCameraMap.createCameraScene(
        boundedInput,
        fixture.features,
        charts,
        fixture.pairs,
        fixture.comparisons,
        (): void => {
          if (!mutated) {
            mutated = true;
            boundedOptions.directionBudget.maxEntries = 1;
            boundedOptions.maxResidentLinearEntries = 1;
            boundedOptions.laggedLagrangianMetric = false;
            boundedInput.budget.maxJointFits = 1;
            boundedInput.budget.maxResidentLinearEntries = 1;
            boundedInput.budget.maxLinearWork = 1;
          }
        },
        boundedOptions,
      );
      assert.equal(
        bounded.status === "seed-only" &&
          bounded.registeredViews.join(",") === "0,1" &&
          bounded.landmarks.length === 24 &&
          bounded.poses
            .slice(2)
            .every(
              (pose: (typeof bounded.poses)[number]): boolean => pose === null,
            ) &&
          bounded.joint?.converged === true &&
          bounded.joint.curvature !== undefined &&
          bounded.joint.regularization !== undefined &&
          bounded.joint.feasible?.normalKktQualified === true &&
          bounded.joint.feasible.lastDirection?.certified === true &&
          bounded.attempts.length === 1 &&
          bounded.attempts[0]!.outcome === "joint-refused" &&
          bounded.attempts[0]!.reasons.includes(
            "camera-feasible-capacity: resident",
          ) &&
          bounded.budget.maxJointFits === 32 &&
          bounded.budget.maxResidentLinearEntries === 250000 &&
          bounded.budget.maxLinearWork === 10000000000 &&
          bounded.work.jointFits === 2 &&
          bounded.work.triangulations >= 48 &&
          bounded.work.linearWork > 256,
        true,
        "candidate capacity refuses the entire proposal and keeps the owned method",
      );
      assert.equal(
        bounded.landmarks.every(
          (landmark: (typeof bounded.landmarks)[number]): boolean => {
            const observation: (typeof landmark.observations)[number] =
              landmark.observations[0]!;
            const id: number =
              fixture.identities[observation.viewIndex]![observation.featureIndex]!;
            return (
              landmark.observations.length === 2 &&
              landmark.point.every((value: number, axis: number): boolean =>
                nclose(value, fixture.points[id]![axis]!, 1e-4),
              )
            );
          },
        ) &&
          before ===
            JSON.stringify({
              features: fixture.features,
              pairs: fixture.pairs,
              poses: fixture.poses,
            }),
        true,
        "every accepted point retains prescribed identity and geometry after rollback",
      );
      const tiny: ReturnType<typeof AutoMovieRecoveryCameraMap.createCameraScene> =
        AutoMovieRecoveryCameraMap.createCameraScene(
          fixture.input,
          fixture.features,
          charts,
          fixture.pairs,
          fixture.comparisons,
          (): void => {},
          { ...request(), maxResidentLinearEntries: 1 },
        );
      assert.equal(
        tiny.stopReason === "seed-refused" &&
          tiny.registeredViews.length === 0 &&
          tiny.landmarks.length === 0 &&
          tiny.refusalReasons.includes("camera-feasible-capacity: resident") &&
          tiny.work.jointFits === 1 &&
          tiny.work.triangulations === 24 &&
          tiny.work.linearWork > 256,
        true,
        "seed capacity returns no unqualified checkpoint and preserves consumed work",
      );
      const exhausted: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createCameraScene
      > = AutoMovieRecoveryCameraMap.createCameraScene(
        {
          ...fixture.input,
          budget: { ...fixture.input.budget, maxLinearWork: 256 },
        },
        fixture.features,
        charts,
        fixture.pairs,
        fixture.comparisons,
        (): void => {},
        {
          ...request(),
          directionBudget: {
            maxIterations: 10000,
            maxEntries: 25000,
            maxWork: 256,
          },
        },
      );
      assert.equal(
        exhausted.stopReason === "budget-exhausted" &&
          exhausted.work.linearWork === 256 &&
          exhausted.landmarks.length === 0,
        true,
        "aggregate exhaustion remains distinct from fit capacity",
      );
      const marker: Error = new Error(
        "camera-map: callback is not a geometric refusal",
      );
      let caught: unknown = null;
      try {
        AutoMovieRecoveryCameraMap.createCameraScene(
          fixture.input,
          fixture.features,
          charts,
          fixture.pairs,
          fixture.comparisons,
          (phase: string): void => {
            if (phase === "scene-seed-component") throw marker;
          },
          request(),
        );
      } catch (error: unknown) {
        caught = error;
      }
      assert.equal(
        caught === marker,
        true,
        "callback identity propagates before transaction classification",
      );
    });

    test("retains a completed seed receipt after reporting work refuses", (): void => {
      const budget: IAutoMovieRecoveryCameraSceneBudget = {
        maxPixels: 1,
        maxDescriptorPairs: 1,
        maxTracks: 1,
        maxObservations: 1,
        maxResectionTrials: 1,
        minimumResectionTrials: 1,
        maxLocalRefinements: 1,
        maxRefinementIterations: 100,
        maxLinearEntries: 1,
        maxSingularSweeps: 1,
        maxViews: 3,
        maxCameraAttempts: 1,
        maxTotalResectionTrials: 1,
        maxTriangulations: 1,
        maxJointFits: 1,
        maxLinearWork: 96,
        maxResidentLinearEntries: 1,
      };
      function makeWork(): IAutoMovieRecoverySceneWork {
        return {
          cameraAttempts: 0,
          resectionTrials: 0,
          triangulations: 0,
          triangulationRefusals: 0,
          jointFits: 0,
          jointIterationAttempts: 0,
          linearWork: 0,
        };
      }
      const first: IAutoMovieRecoveryMapJointFit = Object.freeze({
        converged: false,
        termination: "iteration-budget",
        iterations: 1,
        acceptedSteps: 1,
        observationCount: 48,
        initialCost: 1,
        finalCost: 0.5,
        initialSquaredError: 2,
        finalSquaredError: 1,
        minimumCameraDesignRatio: 0.1,
        minimumPointDesignRatio: 0.2,
      });
      const second: IAutoMovieRecoveryMapJointFit = Object.freeze({
        ...first,
        converged: true,
        termination: "pixel-kkt",
        observationCount: 50,
        iterations: 2,
        acceptedSteps: 2,
        finalCost: 0.25,
      });
      const before: string = JSON.stringify({ first, second });
      const target: Pick<
        IAutoMovieRecoveryCameraSceneEstimate,
        "refusedSeedJoint"
      > = {};
      const work: IAutoMovieRecoverySceneWork = makeWork();
      const observer: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createSceneSeedReportObserver
      > = AutoMovieRecoveryCameraMap.createSceneSeedReportObserver(
        target,
        work,
        budget,
      );
      assert.equal(
        work.linearWork === 32 && target.refusedSeedJoint === undefined,
        true,
        "setup precedes any report or paired observation",
      );
      observer(24, 48, null);
      assert.equal(
        work.linearWork === 96 && target.refusedSeedJoint === undefined,
        true,
        "before-fit prepayment cannot fabricate a completed report",
      );
      observer(24, 48, first);
      assert.equal(
        target.refusedSeedJoint === first && work.linearWork === 96,
        true,
        "post-fit reference transfer needs no remaining budget",
      );
      let caught: unknown = null;
      try {
        observer(25, 50, first);
      } catch (error: unknown) {
        caught = error;
      }
      assert.equal(
        caught instanceof Error &&
          caught.name === "RecoverySceneBudget" &&
          target.refusedSeedJoint === first &&
          work.linearWork === 96,
        true,
        "next precharge refusal preserves the earlier completed report",
      );
      const repeated: Pick<
        IAutoMovieRecoveryCameraSceneEstimate,
        "refusedSeedJoint"
      > = {};
      const repeatedWork: IAutoMovieRecoverySceneWork = makeWork();
      const repeatedObserver: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createSceneSeedReportObserver
      > = AutoMovieRecoveryCameraMap.createSceneSeedReportObserver(
        repeated,
        repeatedWork,
        {
          ...budget,
          maxLinearWork: 160,
        },
      );
      repeatedObserver(24, 48, null);
      repeatedObserver(24, 48, first);
      repeatedObserver(25, 50, first);
      assert.equal(
        repeatedWork.linearWork === 160 && repeated.refusedSeedJoint === first,
        true,
        "a nonnull previous report still enters the before phase",
      );
      repeatedObserver(25, 50, second);
      assert.equal(
        repeated.refusedSeedJoint === second &&
          Object.keys(repeated).join(",") === "refusedSeedJoint" &&
          repeatedWork.linearWork === 160 &&
          before === JSON.stringify({ first, second }),
        true,
        "only the latest completed reference transfers without input mutation",
      );
      const setupTarget: Pick<
        IAutoMovieRecoveryCameraSceneEstimate,
        "refusedSeedJoint"
      > = {};
      const setupWork: IAutoMovieRecoverySceneWork = makeWork();
      caught = null;
      try {
        AutoMovieRecoveryCameraMap.createSceneSeedReportObserver(
          setupTarget,
          setupWork,
          {
            ...budget,
            maxLinearWork: 31,
          },
        );
      } catch (error: unknown) {
        caught = error;
      }
      assert.equal(
        caught instanceof Error &&
          caught.name === "RecoverySceneBudget" &&
          setupWork.linearWork === 0 &&
          setupTarget.refusedSeedJoint === undefined,
        true,
        "failed setup acquires neither report nor consumed work",
      );
      const pairTarget: Pick<
        IAutoMovieRecoveryCameraSceneEstimate,
        "refusedSeedJoint"
      > = {};
      const pairWork: IAutoMovieRecoverySceneWork = makeWork();
      const pairObserver: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createSceneSeedReportObserver
      > = AutoMovieRecoveryCameraMap.createSceneSeedReportObserver(
        pairTarget,
        pairWork,
        {
          ...budget,
          maxLinearWork: 95,
        },
      );
      caught = null;
      try {
        pairObserver(24, 48, null);
      } catch (error: unknown) {
        caught = error;
      }
      assert.equal(
        caught instanceof Error &&
          caught.name === "RecoverySceneBudget" &&
          pairWork.linearWork === 32 &&
          pairTarget.refusedSeedJoint === undefined,
        true,
        "failed first-pair admission leaves only the prepaid setup prefix",
      );
    });

    test("reserves report storage inside both scene and fit limits", (): void => {
      // Each retained report and its pending slot reserve 512 entries; the fit
      // keeps its own independent reserve.

      assert.deepStrictEqual(
        AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(4096, 2048, 1),
        { sceneEntries: 3072, fitEntries: 1536, reservedEntries: 1024 },
        "the fit's own limit",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(1600, 4096, 0),
        { sceneEntries: 1088, fitEntries: 1088, reservedEntries: 512 },
        "the scene's remainder",
      );
      let reason: string | null = null;
      try {
        AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(2048, 2048, 3);
      } catch (error) {
        if (error instanceof AutoMovieRecoveryFeasibleCapacityError) reason = error.reason;
      }
      assert.equal(reason, "resident", "everything reserved");
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(0, 2048, 0),
        "a zero scene",
      );
    });

    test("charges each work category atomically within exact safe limits", (): void => {
      const budget: IAutoMovieRecoveryCameraSceneBudget = {
        maxPixels: 1,
        maxDescriptorPairs: 1,
        maxTracks: 1,
        maxObservations: 1,
        maxResectionTrials: 1,
        minimumResectionTrials: 1,
        maxLocalRefinements: 1,
        maxRefinementIterations: 4,
        maxLinearEntries: 1,
        maxSingularSweeps: 1,
        maxViews: 1,
        maxCameraAttempts: 2,
        maxTotalResectionTrials: 1,
        maxTriangulations: 1,
        maxJointFits: 3,
        maxLinearWork: 1,
        maxResidentLinearEntries: 1,
      };
      const work: IAutoMovieRecoverySceneWork = {
        cameraAttempts: 0,
        resectionTrials: 0,
        triangulations: 0,
        triangulationRefusals: 0,
        jointFits: 0,
        jointIterationAttempts: 0,
        linearWork: 0,
      };
      function refused(
        kind: "cameraAttempts" | "jointIterationAttempts",
        amount: number,
      ): string | null {
        try {
          AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, kind, amount);
          return null;
        } catch (error) {
          return error instanceof Error ? error.name : null;
        }
      }
      AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "cameraAttempts", 2);
      assert.deepStrictEqual(
        [refused("cameraAttempts", 1), work.cameraAttempts],
        ["RecoverySceneBudget", 2],
        "past the camera limit",
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        budget,
        "jointIterationAttempts",
        12,
      );
      assert.deepStrictEqual(
        [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
        ["RecoverySceneBudget", 12],
        "past the iteration limit",
      );
      work.cameraAttempts = 0;
      assert.equal(
        refused("cameraAttempts", -1),
        "RecoverySceneBudget",
        "a negative amount",
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "cameraAttempts", 0);
      assert.equal(work.cameraAttempts, 0, "zero work is admissible");

      work.jointIterationAttempts = 0;
      budget.maxJointFits = Number.MAX_SAFE_INTEGER;
      budget.maxRefinementIterations = 2;
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        budget,
        "jointIterationAttempts",
        1,
      );
      assert.equal(work.jointIterationAttempts, 1, "first safe iteration");
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        budget,
        "jointIterationAttempts",
        Number.MAX_SAFE_INTEGER - 1,
      );
      assert.deepStrictEqual(
        [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
        ["RecoverySceneBudget", Number.MAX_SAFE_INTEGER],
        "refuse the first unrepresentable counter without spending",
      );
      assert.deepStrictEqual(
        [refused("jointIterationAttempts", 0), work.jointIterationAttempts],
        [null, Number.MAX_SAFE_INTEGER],
        "zero charge is admitted at the exact safe cap",
      );

      work.jointIterationAttempts = 0;
      budget.maxJointFits = 0;
      assert.deepStrictEqual(
        [
          refused("jointIterationAttempts", 0),
          refused("jointIterationAttempts", 1),
          work.jointIterationAttempts,
        ],
        [null, "RecoverySceneBudget", 0],
        "zero effective limit admits only zero work",
      );
      for (const value of [-1])
        for (const [fits, iterations] of [
          [value, 1],
          [1, value],
        ] as const) {
          budget.maxJointFits = fits;
          budget.maxRefinementIterations = iterations;
          assert.deepStrictEqual(
            [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
            ["RecoverySceneBudget", 0],
            `negative fit and iteration caps (${fits}, ${iterations}) refuse atomically`,
          );
        }
      budget.maxJointFits = -1;
      budget.maxRefinementIterations = -1;
      assert.deepStrictEqual(
        [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
        ["RecoverySceneBudget", 0],
        "two negative factors cannot authorize work",
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "cameraAttempts", 1);
      assert.equal(work.cameraAttempts, 1, "other categories use their own caps");
    });
  });

  describe("camera charts, poses and projection", (): void => {
    test("inverts the skewed calibration and refuses unresolvable pixel increments", (): void => {
      /**
       * Every reciprocal, product and sum in this skewed chart is a small dyadic
       * fraction.
       */
      const EXACT_DYADIC_TOLERANCE: number = 0;

      const view: IAutoMovieRecoveryCameraView = {
        id: "analytic skewed chart",
        sourceSha256: "0".repeat(64),
        pixelProvenance: "synthetic resident chart",
        width: 2,
        height: 2,
        rgb8: new Uint8Array(12),
        camera: {
          type: "pinhole",
          calibration: "supplied-intrinsics",
          distortion: "caller-corrected",
          focalPx: [4, 8],
          skewPx: 2,
          principalPointPx: [2, -1],
          uncertaintyPx: null,
        },
      };
      const chart: ReturnType<typeof AutoMovieRecoveryCameraMap.createCameraChart> =
        AutoMovieRecoveryCameraMap.createCameraChart(view);
      assert.equal(
        chart.matrix.length === 9 &&
          chart.matrix.every((value: number, index: number): boolean =>
            nclose(
              value,
              [4, 2, 2, 0, 8, -1, 0, 0, 1][index]!,
              EXACT_DYADIC_TOLERANCE,
            ),
          ),
        true,
        "core K entries",
      );
      assert.equal(
        chart.inverse.length === 9 &&
          chart.inverse.every((value: number, index: number): boolean =>
            nclose(
              value,
              [1 / 4, -1 / 16, -9 / 16, 0, 1 / 8, 1 / 8, 0, 0, 1][index]!,
              EXACT_DYADIC_TOLERANCE,
            ),
          ),
        true,
        "inverse skew and offsets",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.createCameraChart({
            ...view,
            camera: { ...view.camera, principalPointPx: [2 ** 60, 0] },
          }),
        "rounded-away pixel increment",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.createCameraChart({
            ...view,
            camera: { ...view.camera, focalPx: [0, 8] },
          }),
        "zero focal length",
      );
    });

    test("builds an oriented tangent basis for a unit translation", (): void => {
      // At positive z, the least-aligned axis is x and its oriented companion
      // is y. These values are exact.

      const axisTangent = AutoMovieRecoveryCameraMap.createMapTangent([0, 0, 1]);
      const expectedTangent: readonly (readonly [number, number, number])[] = [
        [1, 0, 0],
        [0, 1, 0],
      ];
      assert.equal(
        axisTangent.length === expectedTangent.length &&
          axisTangent.every((row, at) =>
            row.every((value, column) =>
              nclose(value, expectedTangent[at]![column]!, 0),
            ),
          ),
        true,
        "the tangent at +Z",
      );
      const t: [number, number, number] = [0.6, 0, 0.8];
      const tangent: [number, number, number][] =
        AutoMovieRecoveryCameraMap.createMapTangent(t);
      const a: [number, number, number] = tangent[0]!;
      const b: [number, number, number] = tangent[1]!;
      function dot(p: readonly number[], q: readonly number[]): number {
        return p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
      }
      assert.equal(
        nclose(dot(a, a), 1, 1e-15) &&
          nclose(dot(b, b), 1, 1e-15) &&
          nclose(dot(a, t), 0, 1e-15) &&
          nclose(dot(b, t), 0, 1e-15) &&
          nclose(dot(a, b), 0, 1e-15),
        true,
        "an orthonormal tangent basis",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.createMapTangent([0, 0, 2]),
        "a non-unit translation",
      );
    });

    test("distinguishes rotational and translational image derivatives", (): void => {
      const model: ReturnType<typeof AutoMovieRecoveryCameraMap.createPoseModel> =
        AutoMovieRecoveryCameraMap.createPoseModel(
          chart.pose,
          chart.first,
          chart.second,
        );
      /**
       * Exact integer numerators over 128, from K2⁻ᵀ E K1⁻¹ for each basis
       * direction.
       */
      const expected: readonly number[][] = [
        [0, 0, 0, 0, 0, -8, 32, 0, -56],
        [0, 0, 0, -2, 0, 4, 2, 0, -132],
        [0, 0, 0, 0, -1, -1, 0, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, -16, -16],
        [0, 0, 16, 0, 0, 0, 0, 16, 64],
        [-4, 0, 8, 0, -1, -1, -12, 1, 25],
      ];
      const tangent = model.tangent;
      const expectedTangent: readonly (readonly [number, number, number])[] = [
        [0, 1, 0],
        [0, 0, 1],
      ];
      assert.equal(
        tangent.length === expectedTangent.length &&
          tangent.every((row, at) =>
            row.every((value, column) =>
              nclose(value, expectedTangent[at]![column]!, 0),
            ),
          ),
        true,
        "translation tangent basis",
      );
      /** Products and sums of the chart's small dyadic fractions round exactly. */
      const exactDyadicTolerance: number = 0;
      const matrices: number[][] = [model.matrix, ...model.derivatives];
      assert.equal(
        matrices.length === expected.length &&
          matrices.every(
            (matrix: number[], index: number): boolean =>
              matrix.length === 9 &&
              matrix.every((entry: number, at: number): boolean =>
                nclose(128 * entry, expected[index]![at]!, exactDyadicTolerance),
              ),
          ),
        true,
        "matrix and all five derivatives",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.createPoseModel(
            { ...chart.pose, translation: [2, 0, 0] },
            chart.first,
            chart.second,
          ),
        "non-unit translation",
      );
    });

    test("projects tangent derivatives and declines a zero translation", (): void => {
      // The z component is the only component parallel to the authored
      // translation.

      const projected = AutoMovieRecoveryCameraMap.differentiateMapTangent(
        [0, 0, 2],
        [
          [1, 0, 1],
          [0, 1, 0],
        ],
      );
      const expectedProjection: readonly (readonly [number, number, number])[] = [
        [1, 0, 0],
        [0, 1, 0],
      ];
      assert.equal(
        projected !== null &&
          projected.length === expectedProjection.length &&
          projected.every((row, at) =>
            row.every((value, column) =>
              nclose(value, expectedProjection[at]![column]!, 0),
            ),
          ),
        true,
        "projected rows",
      );
      assert.equal(
        AutoMovieRecoveryCameraMap.differentiateMapTangent(
          [0, 0, 0],
          [
            [1, 0, 0],
            [0, 1, 0],
          ],
        ),
        null,
        "a zero translation",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.differentiateMapTangent([0, 0, 1], [[1, 0, 0]]),
        "a one-row tangent",
      );
    });

    test("recognizes only the camera solver's declared numerical errors", (): void => {
      assert.equal(
        [
          "camera-pose: degenerate",
          "singular-matrix: rank 2",
          "matrix3: zero",
        ].every((message: string): boolean =>
          AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(new Error(message)),
        ),
        true,
        "declared refusals",
      );
      assert.equal(
        !AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(new RangeError("camera-pose: x")) &&
          !AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(new Error("unexpected")),
        true,
        "other failures",
      );
    });

    test("recognizes the exact fixed first camera gauge", (): void => {
      const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      assert.equal(
        AutoMovieRecoveryCameraMap.isMapIdentityGauge({
          rotation: identity,
          translation: [0, 0, 0],
        }),
        true,
        "the identity gauge",
      );
      assert.equal(
        !AutoMovieRecoveryCameraMap.isMapIdentityGauge({
          rotation: [1, 0, 0, 0, 0.5, 0, 0, 0, 1],
          translation: [0, 0, 0],
        }),
        true,
        "a scaled rotation",
      );
      assert.equal(
        !AutoMovieRecoveryCameraMap.isMapIdentityGauge({ rotation: identity, translation: [0, 0, 1] }),
        true,
        "a translated pose",
      );
    });

    test("linearizes paired Sampson residuals along all five pose directions", (): void => {
      const F: number[] = [0, 0, 0, 0, 0, -1, 0, 1, 0];
      const zero: number[] = new Array<number>(9).fill(0);
      const e33: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 1];
      const model = {
        matrix: F,
        derivatives: [F, e33, zero, zero, zero],
        tangent: [],
      };
      const linear: ReturnType<typeof AutoMovieRecoveryCameraMap.linearizePoseResiduals> =
        AutoMovieRecoveryCameraMap.linearizePoseResiduals(
          model,
          [[0, 0]],
          [[0, 1]],
        );
      assert.equal(
        nclose(linear.residuals[0]!, -1 / Math.SQRT2, 1e-12),
        true,
        "the residual",
      );
      const row: number[] = linear.jacobian[0]!;
      assert.equal(nclose(row[0]!, 0, 1e-12), true, "the scale derivative");
      assert.equal(
        nclose(row[1]!, 1 / Math.SQRT2, 1e-12),
        true,
        "the E33 derivative",
      );
      assert.equal(
        [2, 3, 4].every((at: number): boolean => nclose(row[at]!, 0, 1e-12)),
        true,
        "the zero derivatives",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.linearizePoseResiduals(model, [[0, 0]], []),
        "unpaired points",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.linearizePoseResiduals(
            { ...model, derivatives: [F, e33, zero, zero] },
            [[0, 0]],
            [[0, 1]],
          ),
        "four derivatives",
      );
    });

    test("projects a point and differentiates camera and world coordinates", (): void => {
      const intrinsic: number[] = [100, 0, 50, 0, 200, 60, 0, 0, 1];
      const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const projection: ReturnType<
        typeof AutoMovieRecoveryCameraMap.projectMapPoint
      > = AutoMovieRecoveryCameraMap.projectMapPoint(
        { rotation: identity, translation: [0, 0, 2] },
        [1, 2, 0],
        intrinsic,
      );
      function close(actual: readonly number[], expected: number[]): boolean {
        return (
          actual.length === expected.length &&
          actual.every((value: number, at: number): boolean =>
            nclose(value, expected[at]!, 1e-12),
          )
        );
      }
      assert.equal(projection !== null, true, "a projection exists");
      assert.equal(close(projection!.pixel, [100, 260]), true, "the pixel");
      assert.equal(
        nclose(projection!.depth, 2, 0),
        true,
        "the depth",
      );
      assert.equal(
        close(projection!.pointJacobian[0]!, [50, 0, -25]) &&
          close(projection!.pointJacobian[1]!, [0, 100, -100]),
        true,
        "the point rows",
      );
      assert.equal(
        close(projection!.cameraJacobian[0]!, [-50, 25, -100, 50, 0, -25]) &&
          close(projection!.cameraJacobian[1]!, [-200, 100, 100, 0, 100, -100]),
        true,
        "the camera rows",
      );
      assert.equal(
        AutoMovieRecoveryCameraMap.projectMapPoint(
          { rotation: identity, translation: [0, 0, -1] },
          [0, 0, 0],
          intrinsic,
        ),
        null,
        "a point behind the camera",
      );
      const invalid: [() => unknown, string][] = [
        [
          (): unknown =>
            AutoMovieRecoveryCameraMap.projectMapPoint(
              { rotation: identity, translation: [0, 0, 2] },
              [1, 2, 0],
              [Number.MAX_VALUE, Number.MAX_VALUE, ...intrinsic.slice(2)],
            ),
          "camera-map: nonrepresentable projection derivative",
        ],
        [
          (): unknown =>
            AutoMovieRecoveryCameraMap.projectMapPoint(
              { rotation: identity, translation: [Number.MAX_VALUE, 0, 2] },
              [Number.MAX_VALUE, 2, 0],
              intrinsic,
            ),
          "camera-map: nonrepresentable camera coordinates",
        ],
      ];
      assert.deepStrictEqual(
        invalid.map(([call, diagnostic]): boolean => throwsError(call, diagnostic)),
        [true, true],
        "invalid projections refuse before publishing results",
      );
    });

    test("applies a left rotation and additive translation to a world pose", (): void => {
      const pose: IAutoMovieRecoveryMapPose = {
        rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        translation: [0, 0, 0],
      };
      const stepped: IAutoMovieRecoveryMapPose =
        AutoMovieRecoveryCameraMap.stepMapPose(pose, [0, 0, Math.PI / 2, 1, 2, 3]);
      const expected: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
      assert.equal(
        stepped.rotation.every((value: number, at: number): boolean =>
          nclose(value, expected[at]!, 1e-12),
        ),
        true,
        "a quarter turn about z",
      );
      const translation = stepped.translation;
      const expectedTranslation: readonly number[] = [1, 2, 3];
      assert.equal(
        translation.length === expectedTranslation.length &&
          translation.every((value, at) =>
            nclose(value, expectedTranslation[at]!, 0),
          ),
        true,
        "the translation",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.stepMapPose(pose, [0, 0, 0, 0, 0]),
        "a five-coordinate step",
      );
    });

    test("preserves the seed radius while updating its unit pose chart", (): void => {
      const pose: IAutoMovieRecoveryMapPose = {
        rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        translation: [0, 0, 1],
      };
      const basis: [number, number, number][] = [
        [1, 0, 0],
        [0, 1, 0],
      ];
      const stepped: IAutoMovieRecoveryMapPose = AutoMovieRecoveryCameraMap.stepMapSeedPose(
        pose,
        basis,
        [0, 0, Math.PI / 2, 3, 4],
      );
      const norm: number = Math.sqrt(26);
      const place: number[] = [3 / norm, 4 / norm, 1 / norm];
      assert.equal(
        stepped.translation.every((value: number, at: number): boolean =>
          nclose(value, place[at]!, 1e-12),
        ),
        true,
        "the unit translation",
      );
      assert.equal(
        nclose(stepped.rotation[1]!, -1, 1e-12) &&
          nclose(stepped.rotation[3]!, 1, 1e-12),
        true,
        "the quarter turn",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.stepMapSeedPose(
            { ...pose, translation: [0, 0, 2] },
            basis,
            [0, 0, 1, 0, 0],
          ),
        "a nonunit translation",
      );
    });

    test("applies a left rotation and renormalizes relative translation", (): void => {
      const rotation: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const basis: [number, number, number][] = [
        [1, 0, 0],
        [0, 1, 0],
      ];
      const stepped: ReturnType<
        typeof AutoMovieRecoveryCameraMap.stepRelativePose
      > = AutoMovieRecoveryCameraMap.stepRelativePose(
        { rotation, translation: [0, 0, 1] },
        basis,
        [0, 0, Math.PI / 2, 3, 4],
      );
      const turn: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
      const norm: number = Math.sqrt(26);
      const place: number[] = [3 / norm, 4 / norm, 1 / norm];
      assert.equal(
        stepped.rotation.every((value: number, at: number): boolean =>
          nclose(value, turn[at]!, 1e-12),
        ),
        true,
        "a quarter turn about z",
      );
      assert.equal(
        stepped.translation.every((value: number, at: number): boolean =>
          nclose(value, place[at]!, 1e-12),
        ),
        true,
        "the renormalized translation",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.stepRelativePose(
            { rotation, translation: [0, 0, 1] },
            basis,
            [0, 0, 1, 0],
          ),
        "a four-coordinate step",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.stepRelativePose(
            { rotation, translation: [1, 0, 0] },
            [
              [-1, 0, 0],
              [0, 1, 0],
            ],
            [0, 0, Math.PI / 2, 1, 0],
          ),
        "a cancelled translation",
      );
      const large: ReturnType<typeof AutoMovieRecoveryCameraMap.stepRelativePose> =
        AutoMovieRecoveryCameraMap.stepRelativePose(
          { rotation, translation: [0, 0, 1] },
          basis,
          [0, 0, 0, Number.MAX_VALUE, Number.MAX_VALUE],
        );
      assert.equal(
        nclose(large.translation[0], Math.SQRT1_2, 1e-15) &&
          nclose(large.translation[1], Math.SQRT1_2, 1e-15) &&
          nclose(Math.hypot(...large.translation), 1, 1e-15),
        true,
        "finite equal tangent components retain their unit diagonal",
      );
    });
  });

  describe("sparse linear models", (): void => {
    test("compresses an independent design and refuses unsupported solves", (): void => {
      /**
       * Orthogonal columns take one QR reduction and fewer than 64 rounded products
       * of magnitude at most 32.
       */
      const ORTHOGONAL_ROUNDING: number = 64 * 32 * Number.EPSILON;

      const design: number[][] = [
        [2, 0],
        [0, 4],
        [2, 0],
        [0, 4],
      ];
      const right: number[] = [6, 20, 6, 20];
      const factor: ReturnType<typeof AutoMovieRecoveryCameraMap.factorMapDesign> =
        AutoMovieRecoveryCameraMap.factorMapDesign(
          design,
          right,
          chart.minimumRatio,
          chart.budget,
        );
      assert.deepStrictEqual(
        [factor.rows.length, factor.solveRows.length],
        [4, 2],
        "original and compressed row counts",
      );
      assert.equal(
        nclose(factor.scales[0]!, Math.sqrt(8), ORTHOGONAL_ROUNDING) &&
          nclose(factor.scales[1]!, Math.sqrt(32), ORTHOGONAL_ROUNDING) &&
          nclose(factor.designRatio, 1, ORTHOGONAL_ROUNDING),
        true,
        "original column norms and normalized rank",
      );
      for (const damping of [0, 3]) {
        const result: ReturnType<typeof AutoMovieRecoveryCameraMap.solveMapDesign> =
          AutoMovieRecoveryCameraMap.solveMapDesign(
            design,
            right,
            chart.minimumRatio,
            damping,
            chart.budget,
          );
        assert.equal(
          nclose(result.step[0]!, 3 / (1 + damping), ORTHOGONAL_ROUNDING) &&
            nclose(result.step[1]!, 5 / (1 + damping), ORTHOGONAL_ROUNDING) &&
            nclose(result.gradient, 20 * Math.SQRT2, ORTHOGONAL_ROUNDING) &&
            nclose(result.designRatio, 1, ORTHOGONAL_ROUNDING),
          true,
          "scaled damping shrinks the identifiable original step",
        );
      }
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.solveMapDesign(
            [
              [1, 2],
              [2, 4],
            ],
            [1, 2],
            chart.minimumRatio,
            3,
            chart.budget,
          ),
        "damping cannot repair original collinearity",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.factorMapDesign(
            design,
            right,
            chart.minimumRatio,
            {
              ...chart.budget,
              maxLinearEntries: 11,
            },
          ),
        "exhausted linear budget",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.solveMapDesign(
            design,
            right,
            chart.minimumRatio,
            -1,
            chart.budget,
          ),
        "negative damping",
      );
    });

    test("preserves coupled quadratic lengths and offsets through whitening", (): void => {
      /**
       * The original 2-by-2 coupled block has determinant 16. Allow 128 roundoffs at
       * magnitude 32 through QR and whitening, doubled for the final squared norm.
       */
      const METRIC_ROUNDING: number = 8192 * Number.EPSILON;

      const block: Parameters<typeof AutoMovieRecoveryCameraMap.factorMapMetric>[0][number] = {
        pointRows: [
          [2, 0, 0],
          [0, 4, 0],
          [0, 0, 8],
          [0, 0, 0],
        ],
        cameraRows: [[1], [0], [0], [2]],
        right: [0, 0, 0, 0],
      };
      for (const damping of [0, 1]) {
        const measured: ReturnType<typeof AutoMovieRecoveryCameraMap.factorMapMetric> =
          AutoMovieRecoveryCameraMap.factorMapMetric(
            [block],
            chart.minimumRatio,
            damping,
            chart.budget,
          );
        const row: ReturnType<typeof measured.metric.whiten> =
          measured.metric.whiten({
            indices: [0, 1, 2, 3],
            values: [2, 4, 8, 16],
            offset: 7,
          });
        const squared: number = row.values.reduce(
          (sum: number, value: number): number => sum + value ** 2,
          0,
        );
        assert.equal(row.offset, 7, "the covector offset survives whitening");
        assert.equal(
          nclose(squared, damping === 0 ? 12 : 116 / 19, METRIC_ROUNDING),
          true,
          "original physical inverse metric norm",
        );
      }
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.factorMapMetric(
            [{ ...block, cameraRows: [[1], [0], [0], [0]] }],
            chart.minimumRatio,
            1,
            chart.budget,
          ),
        "point elimination removes all camera evidence",
      );
    });

    test("predicts the Gauss-Newton change including silent rows", (): void => {
      // The linear term is 3, and the only changing row contributes 2 * 2 / 2.
      // The predicted change is -5.

      type Blocks = Parameters<
        typeof AutoMovieRecoveryCameraMap.predictMapDecrease
      >[0];
      const oneRow: Blocks = [
        { cameraRows: [[1]], pointRows: [[0, 0, 1]], right: [0] },
      ];
      const silentRow: Blocks = [
        {
          cameraRows: [[1], [0]],
          pointRows: [[0, 0, 1], [1, 0, 0]],
          right: [0, 0],
        },
      ];
      const gradient: readonly number[] = [1, 0, 0, 2];
      const increment: readonly number[] = [1, 0, 0, 1];
      for (const [label, rows] of [
        ["one row", oneRow],
        ["a silent row", silentRow],
      ] as const) {
        const prediction = AutoMovieRecoveryCameraMap.predictMapDecrease(
          rows,
          gradient,
          increment,
        );
        assert.ok(prediction !== null && nclose(prediction, -5, 0), label);
      }
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.predictMapDecrease(oneRow, gradient, [1, 0, 0]),
        /matching physical coordinates/,
      );
    });

    test("eliminates variable-width landmarks without changing the original design", (): void => {
      const budget = createRecoverySceneInput(1, 1).budget;
      let state: number = 31;
      function random(): number {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 0x100000000 - 0.5;
      }
      const cameraWidth: number = 17;
      const blocks: Parameters<
        typeof AutoMovieRecoveryCameraMap.solveMapJointStep
      >[0] = Array.from(
        { length: 8 },
        (): Parameters<
          typeof AutoMovieRecoveryCameraMap.solveMapJointStep
        >[0][number] => ({
          pointRows: Array.from({ length: 8 }, (): number[] =>
            Array.from({ length: 3 }, random),
          ),
          cameraRows: Array.from({ length: 8 }, (): number[] =>
            Array.from({ length: cameraWidth }, random),
          ),
          right: Array.from({ length: 8 }, random),
        }),
      );
      for (const damping of [0, 0.03]) {
        const actual: ReturnType<
          typeof AutoMovieRecoveryCameraMap.solveMapJointStep
        > = AutoMovieRecoveryCameraMap.solveMapJointStep(
          blocks,
          1e-8,
          damping,
          budget,
        );
        const width: number = cameraWidth + 3 * blocks.length;
        const rows: number[][] = [],
          right: number[] = [];
        for (let point: number = 0; point < blocks.length; point++)
          for (let row: number = 0; row < blocks[point]!.right.length; row++) {
            const values: number[] = new Array<number>(width).fill(0);
            for (let column: number = 0; column < cameraWidth; column++)
              values[column] = blocks[point]!.cameraRows[row]![column]!;
            for (let column: number = 0; column < 3; column++)
              values[cameraWidth + 3 * point + column] =
                blocks[point]!.pointRows[row]![column]!;
            rows.push(values);
            right.push(blocks[point]!.right[row]!);
          }
        const scales: number[] = Array.from(
          { length: width },
          (_: unknown, column: number): number =>
            rows.reduce(
              (norm: number, row: number[]): number =>
                Math.hypot(norm, row[column]!),
              0,
            ),
        );
        const normalized: number[][] = rows.map((row: number[]): number[] =>
          row.map((value: number, at: number): number => value / scales[at]!),
        );
        if (damping > 0)
          for (let row: number = 0; row < width; row++) {
            normalized.push(
              Array.from({ length: width }, (_: unknown, column: number): number =>
                row === column ? Math.sqrt(damping) : 0,
              ),
            );
            right.push(0);
          }
        const factors: ReturnType<
          typeof AutoMovieEngineMath.decomposeSingularMatrix
        > = AutoMovieEngineMath.decomposeSingularMatrix(normalized, {
          maxEntries: budget.maxLinearEntries,
          maxSweeps: 128,
          orthogonalityTolerance: 1e-12,
        });
        const expected: number[] = new Array<number>(width).fill(0);
        for (let component: number = 0; component < width; component++) {
          const coefficient: number =
            right.reduce(
              (sum: number, value: number, at: number): number =>
                sum + value * factors.leftColumns[component]![at]!,
              0,
            ) / factors.singularValues[component]!;
          for (let column: number = 0; column < width; column++)
            expected[column] +=
              (coefficient * factors.rightColumns[component]![column]!) /
              scales[column]!;
        }
        const observed: number[] = [
          ...actual.cameraStep,
          ...actual.pointSteps.flat(),
        ];
        assert.equal(
          expected.every((value: number, at: number): boolean =>
            nclose(value, observed[at]!, 1e-7),
          ),
          true,
          "general-width block and camera QR equal full original solve",
        );
      }
      const missing: Parameters<
        typeof AutoMovieRecoveryCameraMap.solveMapJointStep
      >[0] = blocks.map(
        (block: (typeof blocks)[number]): (typeof blocks)[number] => ({
          ...block,
          cameraRows: block.cameraRows.map((row: number[]): number[] =>
            row.map((value: number, column: number): number =>
              column === 16 ? 0 : value,
            ),
          ),
        }),
      );
      for (const action of [
        (): unknown =>
          AutoMovieRecoveryCameraMap.solveMapJointStep(missing, 1e-8, 1, budget),
        (): unknown =>
          AutoMovieRecoveryCameraMap.solveMapJointStep(blocks, 1e-8, 1, {
            ...budget,
            maxLinearEntries: 1000,
          }),
      ]) {
        let refused: boolean = false;
        try {
          action();
        } catch {
          refused = true;
        }
        assert.equal(
          refused,
          true,
          "unobservable or over-budget steps refuse before damping",
        );
      }
    });

    test("whitens camera-first coordinates with the point-first factor", (): void => {
      /** The triangular rows and every scale and pivot are small dyadic numbers. */
      const EXACT_DYADIC_TOLERANCE: number = 0;

      const camera: number[][] = [
        [2, 1],
        [0, 4],
      ];
      const point: number[][] = [
        [2, 1, 0, 1, 0],
        [0, 4, 2, 0, 1],
        [0, 0, 8, 2, 3],
      ];
      const metric: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createMapTriangularMetric
      > = AutoMovieRecoveryCameraMap.createMapTriangularMetric(
        [point],
        camera,
        [[2, 4, 8]],
        [2, 4],
      );
      const whitened: number[] = [5, 8, 9, 8, 8];
      const physical: number[] = [70, 276, 36, 164, 640];
      function same(
        actual: readonly number[],
        expected: readonly number[],
      ): boolean {
        return (
          actual.length === expected.length &&
          actual.every((value: number, index: number): boolean =>
            nclose(value, expected[index]!, EXACT_DYADIC_TOLERANCE),
          )
        );
      }
      assert.equal(
        same(metric.toPhysicalCovector(whitened), physical),
        true,
        "transpose action and original scales",
      );
      const row: ReturnType<typeof metric.whiten> = metric.whiten({
        indices: [0, 1, 2, 3, 4],
        values: physical,
        offset: 7,
      });
      assert.deepStrictEqual(
        [row.indices, row.offset],
        [[0, 1, 2, 3, 4], 7],
        "whitened index order and offset",
      );
      assert.equal(same(row.values, whitened), true, "transpose substitution");
      assert.equal(
        same(metric.unwhiten(whitened), [3 / 4, 1 / 2, 95 / 64, 25 / 64, -1 / 64]),
        true,
        "reverse substitution in physical order",
      );
      assert.throws(
        (): unknown =>
          metric.unwhiten([1, 2]),
        "wrong step width",
      );

      const singular: ReturnType<
        typeof AutoMovieRecoveryCameraMap.createMapTriangularMetric
      > = AutoMovieRecoveryCameraMap.createMapTriangularMetric(
        [point],
        [
          [0, 1],
          [0, 4],
        ],
        [[2, 4, 8]],
        [2, 4],
      );
      const input: Parameters<typeof singular.whiten>[0] = {
        indices: [0],
        values: [2],
        offset: 0,
      };
      assert.equal(singular.tryWhiten(input), null, "unresolved pivot can decline");
      assert.throws(
        (): unknown =>
          singular.whiten(input),
        "unresolved pivot can refuse",
      );
    });

    test("scales damping from agreement and retains it without a prediction", (): void => {
      const full: ReturnType<typeof AutoMovieRecoveryCameraMap.updateRegularization> =
        AutoMovieRecoveryCameraMap.updateRegularization(3, 4, 4);
      assert.equal(full.reason, "accepted-agreement", "agreement accepted");
      assert.equal(
        nclose(full.factor!, 1 / 3, 1e-15) && nclose(full.damping, 1, 1e-15),
        true,
        "full agreement",
      );
      const half: ReturnType<typeof AutoMovieRecoveryCameraMap.updateRegularization> =
        AutoMovieRecoveryCameraMap.updateRegularization(3, 1, 2);
      assert.equal(
        nclose(half.ratio!, 0.5, 1e-15) &&
          nclose(half.factor!, 1, 1e-15) &&
          nclose(half.damping, 3, 1e-15),
        true,
        "half agreement",
      );
      const poor: ReturnType<typeof AutoMovieRecoveryCameraMap.updateRegularization> =
        AutoMovieRecoveryCameraMap.updateRegularization(3, 0.25, 1);
      assert.equal(
        nclose(poor.factor!, 9 / 8, 1e-15) && nclose(poor.damping, 27 / 8, 1e-15),
        true,
        "poor agreement",
      );
      const missing: ReturnType<typeof AutoMovieRecoveryCameraMap.updateRegularization> =
        AutoMovieRecoveryCameraMap.updateRegularization(3, 1, null);
      assert.equal(missing.supported, false, "no prediction");
      assert.equal(missing.damping, 3, "damping kept");
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.updateRegularization(0, 1, 1),
        "zero damping",
      );
    });

    test("requires paired sparse values and increasing in-range indices", (): void => {
      AutoMovieRecoveryCameraMap.validateMapMetricRow(
        { indices: [0, 2], values: [0, -1], offset: -0.5 },
        3,
      );
      for (const indices of [[1, 1], [2, 0], [3]])
        assert.throws(
          (): void =>
            AutoMovieRecoveryCameraMap.validateMapMetricRow(
              { indices, values: indices.map((): number => 1), offset: 0 },
              3,
            ),
          `indices ${indices.join(", ")}`,
        );
      assert.throws(
        (): void =>
          AutoMovieRecoveryCameraMap.validateMapMetricRow(
            { indices: [0, 1], values: [1], offset: 0 },
            3,
          ),
        "unpaired values",
      );
      assert.throws(
        (): void =>
          AutoMovieRecoveryCameraMap.validateMapMetricRow(
            { indices: [], values: [], offset: 0 },
            0,
          ),
        "a zero width",
      );
    });

    test("requires positive scales for camera columns and three point coordinates", (): void => {
      AutoMovieRecoveryCameraMap.validateMapMetricScales({
        cameraScales: [1, 2],
        pointScales: [[1, 1, 1]],
      });
      const refused: [string, number[], number[][]][] = [
        ["no camera scale", [], [[1, 1, 1]]],
        ["a zero camera scale", [0], [[1, 1, 1]]],
        ["a negative point scale", [1], [[1, -1, 1]]],
        ["a two-scale point", [1], [[1, 1]]],
      ];
      for (const [name, camera, points] of refused)
        assert.throws(
          (): void =>
            AutoMovieRecoveryCameraMap.validateMapMetricScales({
              cameraScales: camera,
              pointScales: points,
            }),
          name,
        );
    });
  });

  describe("constrained refinement", (): void => {
    test("bounds the inward margin by blend size and multiplier price", (): void => {
      // A safe tightening is bounded by both the mixed step's power law and
      // the descent available to pay the multipliers.

      const rows: IAutoMovieSimplexAtom[] = [
        { indices: [0], values: [-1], offset: 0 },
        { indices: [0], values: [3], offset: 1 },
      ];
      const ceiling: number = 0.5 ** 2.5;
      const capped = AutoMovieRecoveryCameraMap.chooseSqpTightening(
        rows,
        [1],
        [2],
        [0.5],
        0.25,
        0.5,
      );
      assert.equal(capped.reason, "objective-cap", "the reason");
      assert.equal(
        capped.value !== null && nclose(capped.value, 1 / 24, 1e-15),
        true,
        "the capped value",
      );
      assert.equal(capped.multiplierPrice === 6, true, "the price");
      assert.equal(
        capped.ceiling !== null && nclose(capped.ceiling, ceiling, 1e-15),
        true,
        "the ceiling",
      );
      const free = AutoMovieRecoveryCameraMap.chooseSqpTightening(
        rows,
        [1],
        [0],
        [0.5],
        0.25,
        0.5,
      );
      assert.equal(free.reason, "zero-multiplier-price", "a free margin");
      assert.equal(
        free.value !== null && nclose(free.value, ceiling, 1e-15),
        true,
        "the ceiling is the value",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.chooseSqpTightening(
            rows,
            [1],
            [2],
            [0.5],
            1,
            0.5,
          ),
        "an sqpNorm of one",
      );
    });

    test("copies admitted sparse estimates under exact work charges", (): void => {
      const charged: number[] = [];
      function charge(work: number): void {
        charged.push(work);
      }
      assert.equal(
        AutoMovieRecoveryCameraMap.copyUntiltedEstimate(null, 2, 4, charge),
        null,
        "no estimate",
      );
      const estimate: IAutoMovieRecoveryUntiltedEstimate = {
        width: 2,
        rowCount: 4,
        selected: [1, 3],
        multipliers: [0.5, 0],
      };
      const copy: IAutoMovieRecoveryUntiltedEstimate | null =
        AutoMovieRecoveryCameraMap.copyUntiltedEstimate(estimate, 2, 4, charge);
      assert.equal(
        JSON.stringify(copy) === JSON.stringify(estimate) &&
          copy?.selected !== estimate.selected,
        true,
        "an equal new copy",
      );
      assert.deepStrictEqual(charged, [64, 192], "the charges");
      for (const [name, wrong, width] of [
        ["out of order", { ...estimate, selected: [3, 1] }, 2],
        ["a negative multiplier", { ...estimate, multipliers: [0.5, -1] }, 2],
        ["a changed width", estimate, 3],
      ] as const)
        assert.throws(
          (): unknown =>
            AutoMovieRecoveryCameraMap.copyUntiltedEstimate(
              wrong,
              width,
              4,
              (): void => {},
            ),
          name,
        );
    });

    test("preserves feasible diagnostics in memory and after JSON transport", (): void => {
      const fit: IAutoMovieRecoveryFeasibleFit<readonly number[]> = {
        state: Object.freeze([137]),
        converged: false,
        termination: "iteration-budget",
        iterations: 100,
        acceptedSteps: 25,
        initialCost: 20,
        finalCost: 19,
        tolerance: 0.25,
        objectiveMultiplier: Infinity,
        stationarity: 4,
        stationarityScale: -Infinity,
        complementarity: null,
        normalKktQualified: false,
        directionWork: Infinity,
        lastDirection: {
          termination: "iteration-budget",
          gamma: 1,
          objective: 2,
          gap: 3,
          maximumViolation: Infinity,
          complementarity: -Infinity,
          arithmeticAllowance: 6,
          simplexResidual: 7,
          stationarityResidual: 8,
          stationarityAllowance: 9,
          returnedRowsQualified: true,
          reconstructionRowsQualified: false,
          aggregateAllowance: 12,
          minimumPriceAllowance: 13,
          gapAllowance: 14,
          gapUpperBound: 15,
          exactGapTargetMet: false,
          roundoffLimited: true,
          certified: false,
          iterations: 19,
          work: 20,
        },
        lastSqp: {
          qualified: false,
          reason: "working-rank-unresolved",
          selectedRows: 3,
          coordinates: 4,
          designRatio: Infinity,
          maximumViolation: 7,
          equalityResidual: -Infinity,
          stationarityResidual: 8,
          stationarityScale: 9,
          equalityBeforeRefinement: 10,
          refinementAttempted: true,
          nominalMixWeight: 12,
          numericalMixAttempted: true,
          numericalMixSupported: false,
          mixWeight: 15,
          correctionAttempted: true,
          correctionSupported: false,
          correctionTightening: {
            ceiling: 1,
            value: Infinity,
            descent: 2,
            multiplierPrice: null,
            reason: "objective-cap",
          },
          correctionFailure: "target-unresolved",
          work: 20,
        },
        trials: {
          baseline: 1,
          nominal: 2,
          numerical: 3,
          corrected: 4,
          half: 5,
          qualifiedUnselected: 6,
          infeasible: 7,
          nondecreasing: 8,
          armijo: 9,
          lastFailure: "armijo",
          work: 10,
        },
      };
      Object.freeze(fit.lastDirection);
      Object.freeze(fit.lastSqp!.correctionTightening);
      Object.freeze(fit.lastSqp);
      Object.freeze(fit.trials);
      Object.freeze(fit);
      const expected: IAutoMovieRecoveryFeasibleDiagnostics = {
        tolerance: 0.25,
        objectiveMultiplier: "+Infinity",
        stationarity: 4,
        stationarityScale: "-Infinity",
        complementarity: null,
        normalKktQualified: false,
        directionWork: "+Infinity",
        lastDirection: {
          termination: "iteration-budget",
          gamma: 1,
          objective: 2,
          gap: 3,
          maximumViolation: "+Infinity",
          complementarity: "-Infinity",
          arithmeticAllowance: 6,
          simplexResidual: 7,
          stationarityResidual: 8,
          stationarityAllowance: 9,
          returnedRowsQualified: true,
          reconstructionRowsQualified: false,
          aggregateAllowance: 12,
          minimumPriceAllowance: 13,
          gapAllowance: 14,
          gapUpperBound: 15,
          exactGapTargetMet: false,
          roundoffLimited: true,
          certified: false,
          iterations: 19,
          work: 20,
        },
        lastSqp: {
          qualified: false,
          reason: "working-rank-unresolved",
          selectedRows: 3,
          coordinates: 4,
          designRatio: "+Infinity",
          maximumViolation: 7,
          equalityResidual: "-Infinity",
          stationarityResidual: 8,
          stationarityScale: 9,
          equalityBeforeRefinement: 10,
          refinementAttempted: true,
          nominalMixWeight: 12,
          numericalMixAttempted: true,
          numericalMixSupported: false,
          mixWeight: 15,
          correctionAttempted: true,
          correctionSupported: false,
          correctionTightening: {
            ceiling: 1,
            value: "+Infinity",
            descent: 2,
            multiplierPrice: null,
            reason: "objective-cap",
          },
          correctionFailure: "target-unresolved",
          work: 20,
        },
        trials: {
          baseline: 1,
          nominal: 2,
          numerical: 3,
          corrected: 4,
          half: 5,
          qualifiedUnselected: 6,
          infeasible: 7,
          nondecreasing: 8,
          armijo: 9,
          lastFailure: "armijo",
          work: 10,
        },
      };
      const actual: IAutoMovieRecoveryFeasibleDiagnostics =
        AutoMovieRecoveryCameraMap.createFeasibleDiagnostics(fit);
      const serialized: string = JSON.stringify(actual);
      assert.equal(
        serialized === JSON.stringify(expected) &&
          JSON.stringify(JSON.parse(serialized)) === JSON.stringify(expected),
        true,
        "all fixed values and JSON categories match the authored contract",
      );
      function distinct(a: object | null, b: object | null): boolean {
        return a !== b;
      }
      assert.equal(
        distinct(actual, fit) &&
          distinct(actual.lastDirection, fit.lastDirection) &&
          distinct(actual.lastSqp, fit.lastSqp) &&
          distinct(
            actual.lastSqp!.correctionTightening,
            fit.lastSqp!.correctionTightening,
          ) &&
          distinct(actual.trials, fit.trials) &&
          !serialized.includes("137") &&
          fit.objectiveMultiplier === Infinity &&
          fit.stationarityScale === -Infinity &&
          fit.state[0] === 137,
        true,
        "encoded records own their fields without state or raw aliases",
      );
      const unavailable: IAutoMovieRecoveryFeasibleDiagnostics =
        AutoMovieRecoveryCameraMap.createFeasibleDiagnostics({
          ...fit,
          objectiveMultiplier: null,
          stationarity: null,
          stationarityScale: null,
          complementarity: null,
          lastDirection: null,
          lastSqp: null,
        });
      const undetermined: IAutoMovieRecoveryFeasibleDiagnostics =
        AutoMovieRecoveryCameraMap.createFeasibleDiagnostics({
          ...fit,
          stationarity: NaN,
        });
      assert.equal(
        unavailable.objectiveMultiplier === null &&
          unavailable.stationarity === null &&
          unavailable.stationarityScale === null &&
          unavailable.complementarity === null &&
          unavailable.lastDirection === null &&
          unavailable.lastSqp === null &&
          unavailable.trials.lastFailure === "armijo" &&
          JSON.parse(JSON.stringify(undetermined)).stationarity === "NaN",
        true,
        "unavailable values remain distinct from computed nonfinite values",
      );
    });

    test("selects the least admissible blend after an unsafe nominal step", (): void => {
      const objective: IAutoMovieSimplexAtom = {
        indices: [0],
        values: [-1],
        offset: 0,
      };
      const easy = AutoMovieRecoveryCameraMap.mixFeasibleSqpStep(
        [objective, { indices: [0], values: [1], offset: 2 }],
        [1],
        [1],
        0.5,
      );
      assert.deepStrictEqual(easy.step, [1], "the nominal step");
      assert.equal(
        nclose(easy.weight, 0.5, 0),
        true,
        "the nominal weight",
      );
      assert.equal(easy.numericalAttempted, false, "no numerical attempt");

      const hard = AutoMovieRecoveryCameraMap.mixFeasibleSqpStep(
        [
          { indices: [0, 1], values: [-1, -1], offset: 0 },
          { indices: [0], values: [1], offset: 1 },
        ],
        [2, 0],
        [0, 1],
        0.25,
      );
      assert.equal(hard.numericalAttempted, true, "a numerical attempt");
      assert.equal(hard.numericalSupported, true, "a supported step");
      assert.equal(
        hard.weight > 0.5 && nclose(hard.weight, 0.5, 1e-9),
        true,
        "the weight just above one half",
      );
      assert.equal(
        hard.step !== null && hard.step[0]! <= 1 && nclose(hard.step[0]!, 1, 1e-9),
        true,
        "the step meets the row",
      );
    });

    test("reports the chosen affine estimate before committing its update", (): void => {
      let argumentsCount: number = 0,
        notifications: number = 0,
        evaluations: number = 0;
      let estimateState: number = 0,
        estimateWidth: number = 0,
        estimateRows: number = 0;
      let selectedCount: number = 0,
        multiplierCount: number = 0;
      const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
        initial: 0,
        evaluate: (x: number): number => {
          evaluations++;
          return (x - 0.1) ** 2 / 2;
        },
        linearize: (x: number): IAutoMovieRecoveryFeasibleModel => ({
          width: 1,
          rows: [
            { indices: [0], values: [x - 0.1], offset: 0 },
            { indices: [0], values: [1], offset: 1 - x },
          ],
          physicalRows: [
            { indices: [0], values: [x - 0.1], offset: 0 },
            { indices: [0], values: [1], offset: 1 - x },
          ],
          fromMetric: (u: readonly number[]): number[] => u.slice(),
          toPhysicalCovector: (u: readonly number[]): number[] => u.slice(),
        }),
        retract: (x: number, u: readonly number[]): number => x + u[0]!,
        requestUntiltedEstimate: true,
        accepted: (
          ...args: [
            number,
            readonly number[],
            number,
            number,
            (IAutoMovieRecoveryUntiltedEstimate | null)?,
          ]
        ): void => {
          argumentsCount = args.length;
          notifications++;
          const current: IAutoMovieRecoveryUntiltedEstimate | null | undefined =
            args[4];
          estimateState = current === undefined ? 0 : current === null ? 1 : 2;
          estimateWidth = current?.width ?? 0;
          estimateRows = current?.rowCount ?? 0;
          selectedCount = current?.selected.length ?? 0;
          multiplierCount = current?.multipliers.length ?? 0;
        },
      };
      const direction: Parameters<typeof AutoMovieRecoveryCameraMap.refineFeasibleState>[3] = {
        maxIterations: 10000,
        maxEntries: 10000,
        maxWork: 10000000,
      };
      const auxiliary: NonNullable<
        Parameters<typeof AutoMovieRecoveryCameraMap.refineFeasibleState>[6]
      > = {
        maxEntries: 10000,
        maxResidentEntries: 100000,
        retainedEntries: 0,
        maxSweeps: 64,
        minimumSingularRatio: 1e-8,
        maxWork: 10000000,
      };
      const qualified: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          { ...problem, constraintValues: (): number[] => [] },
          2,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      assert.equal(
        qualified.acceptedSteps === 1 &&
          notifications === 1 &&
          argumentsCount === 5 &&
          estimateState === 2 &&
          estimateWidth === 1 &&
          estimateRows === 2 &&
          selectedCount === 0 &&
          multiplierCount === 0 &&
          nclose(qualified.state, 0.1, 1e-12),
        true,
        "selected tie keeps a qualified empty original estimate",
      );
      notifications = 0;
      const mixNull: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          {
            ...problem,
            evaluate: (x: number): number => (x - 2) ** 2 / 2,
            linearize: (x: number): IAutoMovieRecoveryFeasibleModel => ({
              width: 1,
              rows: [
                { indices: [0], values: [x - 2], offset: 0 },
                { indices: [0], values: [1], offset: 10 - x },
              ],
              physicalRows: [
                { indices: [0], values: [x - 2], offset: 0 },
                { indices: [0], values: [1], offset: 10 - x },
              ],
              fromMetric: (u: readonly number[]): number[] => u.slice(),
              toPhysicalCovector: (u: readonly number[]): number[] => u.slice(),
            }),
            constraintValues: (): number[] => [],
          },
          2,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      assert.equal(
        mixNull.acceptedSteps === 1 &&
          mixNull.trials.baseline === 1 &&
          mixNull.trials.nominal === 0 &&
          mixNull.lastSqp?.qualified === true &&
          notifications === 1 &&
          estimateState === 2 &&
          selectedCount === 0 &&
          multiplierCount === 0,
        true,
        "complete affine estimate survives unavailable mixed direction",
      );
      notifications = 0;
      const requested: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          problem,
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      assert.equal(
        requested.acceptedSteps === 1 &&
          notifications === 1 &&
          argumentsCount === 5 &&
          estimateState === 1,
        true,
        "remaining-one estimate is unavailable rather than invented zero",
      );
      const absent: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          { ...problem, requestUntiltedEstimate: undefined },
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      assert.equal(
        argumentsCount === 4 &&
          estimateState === 0 &&
          nclose(requested.state, absent.state, 1e-15) &&
          requested.directionWork === absent.directionWork + 32 &&
          requested.trials.work === absent.trials.work,
        true,
        "absent request preserves four arguments and numerical work",
      );
      notifications = 0;
      const initial: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          { ...problem, initial: 0.1 },
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      const refused: ReturnType<typeof AutoMovieRecoveryCameraMap.refineFeasibleState<number>> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          {
            ...problem,
            evaluate: (x: number): number | null => (x === 0 ? 0.005 : null),
          },
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      evaluations = 0;
      let missingOwner: boolean = false;
      try {
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          { ...problem, accepted: undefined },
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      } catch {
        missingOwner = true;
      }
      assert.equal(
        initial.converged &&
          initial.iterations === 0 &&
          refused.acceptedSteps === 0 &&
          notifications === 0 &&
          missingOwner &&
          evaluations === 0,
        true,
        "no selection has no borrowed handoff",
      );
      const marker: Error = new Error("estimate-precommit");
      let checkpointed: boolean = false,
        wrapperError: boolean = false,
        callbackError: boolean = false;
      try {
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          problem,
          1,
          1e-8,
          direction,
          (): void => {
            checkpointed = true;
          },
          (work: number): void => {
            if (checkpointed && work === 32) throw marker;
          },
          auxiliary,
        );
      } catch (error: unknown) {
        wrapperError = error === marker;
      }
      try {
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          {
            ...problem,
            accepted: (): void => {
              throw marker;
            },
          },
          1,
          1e-8,
          direction,
          (): void => {},
          (): void => {},
          auxiliary,
        );
      } catch (error: unknown) {
        callbackError = error === marker;
      }
      assert.equal(
        wrapperError && callbackError && notifications === 0,
        true,
        "precommit original errors are propagated",
      );
    });

    test("distinguishes constrained optima, outward stalling and curvature", (): void => {
      interface IRecoveryFeasibleObservation {
        /** Combined work callbacks, without inventing elapsed or CPU units. */
        work: number;

        /** Actual nonlinear trial callbacks, accepted and rejected combined. */
        checkpoints: number;
      }

      interface IRecoveryFeasibleSpecification {
        /** Authored feasible physical starting coordinates. */
        start: number[];

        /** Every complete residual block, including explicit repeated measurements. */
        residuals: (state: readonly number[]) => number[][];

        /** Physical residual Jacobians in the same block/component order. */
        derivatives: (state: readonly number[]) => number[][][];
      }

      const specifications: IRecoveryFeasibleSpecification[] = [
        {
          start: [1.5],
          residuals: (s: readonly number[]): number[][] => [
            [s[0]!],
            ...[0, 1, 2].map((): number[] => [s[0]! - 3]),
          ],
          derivatives: (): number[][][] => [[[1]], [[1]], [[1]], [[1]]],
        },
        {
          start: [0, 0],
          residuals: (s: readonly number[]): number[][] => [
            [s[0]! + 2],
            ...[0, 1, 2].map((): number[] => [s[0]! - 1]),
            [s[1]! - 1],
          ],
          derivatives: (): number[][][] => [
            [[1, 0]],
            [[1, 0]],
            [[1, 0]],
            [[1, 0]],
            [[0, 1]],
          ],
        },
        {
          start: [2, 0],
          residuals: (s: readonly number[]): number[][] => [
            [s[0]!, s[1]!],
            ...[0, 1, 2].map((): number[] => [s[0]! - 3]),
            [s[1]! - 1],
          ],
          derivatives: (): number[][][] => [
            [
              [1, 0],
              [0, 1],
            ],
            [[1, 0]],
            [[1, 0]],
            [[1, 0]],
            [[0, 1]],
          ],
        },
      ];
      const observed: IRecoveryFeasibleObservation[] = [];
      const notifications: number[] = new Array<number>(6).fill(0);
      const notificationChecks: boolean[] = [];
      const notify =
        (
          at: number,
        ): NonNullable<IAutoMovieRecoveryFeasibleProblem<number[]>["accepted"]> =>
        (
          base: number[],
          increment: readonly number[],
          oldCost: number,
          newCost: number,
        ): void => {
          notifications[at]!++;
          function objective(q: readonly number[]): number {
            return specifications[at % 3]!.residuals(q).reduce(
              (sum: number, row: number[]): number => {
                const norm: number = Math.hypot(...row);
                return sum + norm * (norm / (Math.hypot(1, norm) + 1));
              },
              0,
            );
          }
          notificationChecks.push(
            increment.length === base.length &&
              nclose(oldCost, objective(base), 1e-12) &&
              nclose(
                newCost,
                objective(
                  base.map(
                    (value: number, axis: number): number =>
                      value + increment[axis]!,
                  ),
                ),
                1e-12,
              ),
          );
        };
      const problems: IAutoMovieRecoveryFeasibleProblem<number[]>[] =
        specifications.map(
          (
            specification: (typeof specifications)[number],
          ): IAutoMovieRecoveryFeasibleProblem<number[]> => ({
            initial: specification.start.slice(),
            evaluate: (state: number[]): number | null => {
              const residuals: number[][] = specification.residuals(state);
              if (
                residuals.some((row: number[]): boolean => Math.hypot(...row) > 2)
              )
                return null;
              return residuals.reduce((sum: number, row: number[]): number => {
                const norm: number = Math.hypot(...row);
                return sum + norm * (norm / (Math.hypot(1, norm) + 1));
              }, 0);
            },
            linearize: (state: number[]): IAutoMovieRecoveryFeasibleModel => {
              const residuals: number[][] = specification.residuals(state);
              const derivatives: number[][][] = specification.derivatives(state);
              const gradient: number[] = new Array<number>(state.length).fill(0);
              const constraints: IAutoMovieSimplexAtom[] = residuals.map(
                (row: number[], at: number): IAutoMovieSimplexAtom => {
                  const norm: number = Math.hypot(...row);
                  const derivative: number[] = new Array<number>(state.length).fill(
                    0,
                  );
                  for (let axis: number = 0; axis < state.length; axis++)
                    for (
                      let component: number = 0;
                      component < row.length;
                      component++
                    ) {
                      const product: number =
                        row[component]! * derivatives[at]![component]![axis]!;
                      gradient[axis]! += product / Math.hypot(1, norm);
                      derivative[axis]! += product / 2;
                    }
                  return {
                    indices: state.map((_: number, axis: number): number => axis),
                    values: derivative,
                    offset: 1 - (norm * norm) / 4,
                  };
                },
              );
              const rows: IAutoMovieSimplexAtom[] = [
                {
                  indices: state.map((_: number, axis: number): number => axis),
                  values: gradient,
                  offset: 0,
                },
                ...constraints,
              ];
              return {
                rows,
                physicalRows: rows,
                width: state.length,
                fromMetric: (step: readonly number[]): number[] => step.slice(),
                toPhysicalCovector: (value: readonly number[]): number[] =>
                  value.slice(),
              };
            },
            retract: (state: number[], step: readonly number[]): number[] =>
              state.map(
                (value: number, axis: number): number => value + step[axis]!,
              ),
            constraintValues: (
              state: number[],
              selected: readonly number[],
            ): number[] => {
              const residuals: number[][] = specification.residuals(state);
              return selected.map(
                (row: number): number =>
                  Math.hypot(...residuals[row - 1]!) ** 2 / 4 - 1,
              );
            },
          }),
        );
      const results: IAutoMovieRecoveryFeasibleFit<number[]>[] = problems.map(
        (
          problem: IAutoMovieRecoveryFeasibleProblem<number[]>,
          at: number,
        ): IAutoMovieRecoveryFeasibleFit<number[]> => {
          const row: (typeof observed)[number] = {
            work: 0,
            checkpoints: 0,
          };
          observed.push(row);
          return AutoMovieRecoveryCameraMap.refineFeasibleState(
            { ...problem, accepted: notify(at) },
            100,
            1e-8,
            { maxIterations: 10000, maxEntries: 10000, maxWork: 10000000 },
            (): void => {
              row.checkpoints++;
            },
            (work: number): void => {
              row.work += work;
            },
          );
        },
      );
      const accelerated: IAutoMovieRecoveryFeasibleFit<number[]>[] = problems.map(
        (
          problem: IAutoMovieRecoveryFeasibleProblem<number[]>,
          at: number,
        ): IAutoMovieRecoveryFeasibleFit<number[]> => {
          const row: IRecoveryFeasibleObservation = { work: 0, checkpoints: 0 };
          observed.push(row);
          return AutoMovieRecoveryCameraMap.refineFeasibleState(
            { ...problem, accepted: notify(3 + at) },
            100,
            1e-8,
            { maxIterations: 10000, maxEntries: 10000, maxWork: 10000000 },
            (): void => {
              row.checkpoints++;
            },
            (work: number): void => {
              row.work += work;
            },
            {
              maxSweeps: 64,
              minimumSingularRatio: 1e-8,
              maxEntries: 10000,
              maxResidentEntries: 10000,
              retainedEntries: 0,
              maxWork: 10000000,
            },
          );
        },
      );
      let lower: number = 0,
        upper: number = Math.PI / 6;
      for (let iteration: number = 0; iteration < 80; iteration++) {
        const theta: number = (lower + upper) / 2;
        const x: number = 2 * Math.cos(theta),
          y: number = 2 * Math.sin(theta);
        const derivative: number =
          (-3 * y * (x - 3)) / Math.hypot(1, x - 3) +
          (x * (y - 1)) / Math.hypot(1, y - 1);
        if (derivative < 0) lower = theta;
        else upper = theta;
      }
      const expected: number[][] = [
        [2],
        [0, 1],
        [2 * Math.cos((lower + upper) / 2), 2 * Math.sin((lower + upper) / 2)],
      ];
      const normalChecks: boolean[] = [...results, ...accelerated].map(
        (result: IAutoMovieRecoveryFeasibleFit<number[]>, at: number): boolean =>
          result.converged &&
          result.normalKktQualified &&
          result.termination === "kkt" &&
          result.state.every((value: number, axis: number): boolean =>
            nclose(value, expected[at % 3]![axis]!, 1e-5),
          ) &&
          problems[at % 3]!.evaluate(result.state) !== null &&
          result.finalCost < result.initialCost &&
          result.stationarity !== null &&
          result.complementarity !== null &&
          result.complementarity <= 1e-8 &&
          result.iterations === observed[at]!.checkpoints &&
          result.acceptedSteps === notifications[at] &&
          result.directionWork + result.trials.work === observed[at]!.work &&
          result.trials.baseline +
            result.trials.nominal +
            result.trials.numerical +
            result.trials.corrected +
            result.trials.half ===
            result.iterations &&
          result.trials.qualifiedUnselected +
            result.trials.infeasible +
            result.trials.nondecreasing +
            result.trials.armijo ===
            result.iterations - result.acceptedSteps,
      );
      const abnormalRows: IAutoMovieSimplexAtom[] = [
        { indices: [0], values: [-1], offset: 0 },
        { indices: [], values: [], offset: 0 },
      ];
      const abnormal: IAutoMovieRecoveryFeasibleFit<number[]> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          {
            initial: [0],
            evaluate: (s: number[]): number | null => (s[0] === 0 ? -s[0]! : null),
            linearize: (): IAutoMovieRecoveryFeasibleModel => ({
              rows: abnormalRows,
              physicalRows: abnormalRows,
              width: 1,
              fromMetric: (step: readonly number[]): number[] => step.slice(),
            }),
            retract: (s: number[], d: readonly number[]): number[] => [
              s[0]! + d[0]!,
            ],
          },
          100,
          1e-8,
          { maxIterations: 100, maxEntries: 1000, maxWork: 10000 },
          (): void => {},
          (): void => {},
        );
      const exhausted: IAutoMovieRecoveryFeasibleFit<number[]> =
        AutoMovieRecoveryCameraMap.refineFeasibleState(
          problems[2]!,
          1,
          1e-8,
          { maxIterations: 10000, maxEntries: 10000, maxWork: 10000000 },
          (): void => {},
          (): void => {},
        );
      const incompleteCheck: boolean =
        !abnormal.converged &&
        abnormal.termination === "abnormal-or-stalled" &&
        !abnormal.normalKktQualified &&
        abnormal.acceptedSteps === 0 &&
        abnormal.stationarity === null &&
        !exhausted.converged &&
        exhausted.termination === "iteration-budget";
      const tangentCheck: boolean = [0.25, 0.5, 1].every(
        (step: number): boolean =>
          problems[1]!.evaluate([step, step]) === null &&
          problems[2]!.evaluate([2, step]) === null,
      );
      assert.equal(
        normalChecks.every((value: boolean): boolean => value) &&
          incompleteCheck &&
          tangentCheck &&
          notificationChecks.every((value: boolean): boolean => value) &&
          accelerated[2]!.trials.corrected > 0,
        true,
        `complete analytic cases: ${JSON.stringify({ normal: results, accelerated, abnormal, exhausted })}`,
      );
    });

    test("keeps cost and feasibility gates around curvature corrections", (): void => {
      const initial: number[] = [2, 0];
      const original: string = JSON.stringify(initial);
      const marker: Error = new Error("selected-constraint-callback");
      const records: IAutoMovieRecoveryFeasibleFit<number[]>[] = [];
      const trials: number[] = [];
      const limits: number[] = [];
      let originalError: boolean = false;
      for (const limit of [2, 3])
        for (const kind of ["outside", "cost", "unsupported", "throw"]) {
          let count: number = 0;
          const problem: IAutoMovieRecoveryFeasibleProblem<number[]> = {
            initial,
            evaluate: (state: number[]): number | null => {
              if (
                (state[0]! ** 2 + state[1]! ** 2) / 4 > 1 ||
                (kind === "outside" && 10000 * state[1]! ** 2 > 0.001)
              )
                return null;
              return -0.01 * state[1]! + (kind === "cost" ? 2 * state[1]! ** 2 : 0);
            },
            linearize: (
              state: number[],
            ): ReturnType<
              IAutoMovieRecoveryFeasibleProblem<number[]>["linearize"]
            > => {
              const rows: ReturnType<
                IAutoMovieRecoveryFeasibleProblem<number[]>["linearize"]
              >["rows"] = [
                {
                  indices: [0, 1],
                  values: [0, -0.01 + (kind === "cost" ? 4 * state[1]! : 0)],
                  offset: 0,
                },
                {
                  indices: [0, 1],
                  values: [state[0]! / 2, state[1]! / 2],
                  offset: 1 - (state[0]! ** 2 + state[1]! ** 2) / 4,
                },
                ...(kind === "outside"
                  ? [
                      {
                        indices: [1],
                        values: [20000 * state[1]!],
                        offset: 0.001 - 10000 * state[1]! ** 2,
                      },
                    ]
                  : []),
              ];
              return {
                width: 2,
                rows,
                physicalRows: rows,
                fromMetric: (value: readonly number[]): number[] => value.slice(),
                toPhysicalCovector: (value: readonly number[]): number[] =>
                  value.slice(),
              };
            },
            retract: (state: number[], step: readonly number[]): number[] => [
              state[0]! + step[0]!,
              state[1]! + step[1]!,
            ],
            constraintValues: (
              state: number[],
              selected: readonly number[],
            ): number[] | null => {
              if (kind === "throw") throw marker;
              if (kind === "unsupported") return null;
              return selected.map((row: number): number =>
                row === 1
                  ? (state[0]! ** 2 + state[1]! ** 2) / 4 - 1
                  : 10000 * state[1]! ** 2 - 0.001,
              );
            },
          };
          try {
            const fit: IAutoMovieRecoveryFeasibleFit<number[]> =
              AutoMovieRecoveryCameraMap.refineFeasibleState(
                problem,
                limit,
                1e-8,
                { maxIterations: 10000, maxEntries: 10000, maxWork: 10000000 },
                (): void => {
                  count++;
                },
                (): void => {},
                {
                  maxSweeps: 64,
                  minimumSingularRatio: 1e-8,
                  maxEntries: 10000,
                  maxResidentEntries: 10000,
                  retainedEntries: 0,
                  maxWork: 10000000,
                },
              );
            records.push(fit);
            trials.push(count);
            limits.push(limit);
          } catch (error: unknown) {
            if (kind !== "throw" || limit !== 3) throw error;
            originalError = error === marker && count === 2;
          }
        }
      assert.equal(
        records.length === 7 &&
          originalError &&
          JSON.stringify(initial) === original &&
          records.every(
            (fit: IAutoMovieRecoveryFeasibleFit<number[]>, at: number): boolean =>
              !fit.converged &&
              fit.iterations === limits[at] &&
              trials[at] === limits[at] &&
              fit.termination === "iteration-budget",
          ) &&
          [0, 1, 4, 5].every(
            (at: number): boolean =>
              records[at]!.acceptedSteps === 0 && records[at]!.state === initial,
          ) &&
          records[0]!.trials.infeasible === 2 &&
          records[0]!.trials.corrected === 0 &&
          records[4]!.trials.infeasible === 3 &&
          records[4]!.trials.corrected === 1 &&
          records[4]!.lastSqp?.correctionSupported === true &&
          records[1]!.trials.infeasible === 1 &&
          records[1]!.trials.nondecreasing === 1 &&
          records[1]!.trials.armijo === 0 &&
          records[5]!.trials.infeasible === 1 &&
          records[5]!.trials.nondecreasing === 2 &&
          records[5]!.trials.armijo === 0 &&
          [2, 3, 6].every(
            (at: number): boolean =>
              records[at]!.acceptedSteps >= 1 &&
              records[at]!.state[0]! ** 2 + records[at]!.state[1]! ** 2 <= 4,
          ) &&
          records[2]!.trials.baseline === 1 &&
          records[2]!.trials.nominal === 1 &&
          records[2]!.acceptedSteps === 1 &&
          records[6]!.acceptedSteps === 2 &&
          records[6]!.lastSqp?.reason === "trial-constraint-values-unavailable",
        true,
        `complete original gates and actual trials: ${JSON.stringify(records)}`,
      );
    });

    test("distinguishes fixed inward tilt from physical-norm SQP rates", (): void => {
      const checks: boolean[] = [];
      const records: IAutoMovieRecoveryFeasibleFit<number>[][] = [];
      for (const pair of [
        [1, 1],
        [9, 1],
        [9, 0.25],
      ]) {
        const a: number = pair[0]!,
          h: number = pair[1]!,
          root: number = Math.sqrt(h);
        const fits: IAutoMovieRecoveryFeasibleFit<number>[] = [];
        for (const accelerated of [false, true]) {
          const states: number[] = [],
            evaluations: number[] = [];
          let trials: number = 0,
            measurements: number = 0;
          const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
            initial: -0.5,
            evaluate: (state: number): number | null => {
              evaluations.push(state);
              return state <= 0 ? -a * state : null;
            },
            linearize: (
              state: number,
            ): ReturnType<
              IAutoMovieRecoveryFeasibleProblem<number>["linearize"]
            > => {
              states.push(state);
              return {
                width: 1,
                rows: [
                  { indices: [0], values: [-a / root], offset: 0 },
                  { indices: [0], values: [1 / root], offset: -state },
                ],
                physicalRows: [
                  { indices: [0], values: [-a], offset: 0 },
                  { indices: [0], values: [1], offset: -state },
                ],
                fromMetric: (value: readonly number[]): number[] => [
                  value[0]! / root,
                ],
                toPhysicalCovector: (value: readonly number[]): number[] => [
                  value[0]! * root,
                ],
              };
            },
            retract: (state: number, step: readonly number[]): number =>
              state + step[0]!,
            constraintValues: (
              state: number,
              selected: readonly number[],
            ): number[] => {
              measurements++;
              return selected.map((): number => state);
            },
          };
          const fit: IAutoMovieRecoveryFeasibleFit<number> =
            AutoMovieRecoveryCameraMap.refineFeasibleState(
              problem,
              100,
              1e-8,
              { maxIterations: 10000, maxEntries: 10000, maxWork: 10000000 },
              (): void => {
                trials++;
              },
              (): void => {},
              accelerated
                ? {
                    maxSweeps: 64,
                    minimumSingularRatio: 1e-8,
                    maxEntries: 10000,
                    maxResidentEntries: 10000,
                    retainedEntries: 0,
                    maxWork: 10000000,
                  }
                : undefined,
            );
          fits.push(fit);
          checks.push(
            fit.iterations === fit.acceptedSteps + fit.trials.qualifiedUnselected &&
              trials === fit.iterations &&
              measurements === 0 &&
              evaluations.length === fit.iterations + 1 &&
              evaluations.every((value: number): boolean => value <= 0) &&
              states.length === fit.acceptedSteps + 1 &&
              states.every((value: number): boolean => value <= 0) &&
              states.slice(1).every((state: number, at: number): boolean => {
                const s: number = -states[at]!;
                const expected: number = accelerated
                  ? -(a / (1 + a)) * s ** 3
                  : -(a / (1 + a)) * s;
                const allowance: number = 64 * Number.EPSILON * (1 + a + h);
                const baseline: number = -(a / (1 + a)) * s;
                return (
                  h * s < a &&
                  (h * s) / (1 + a) < a &&
                  (nclose(state, expected, allowance) ||
                    (accelerated &&
                      Math.abs(expected) <= allowance &&
                      state >= baseline - allowance &&
                      state <= expected + allowance))
                );
              }),
          );
          if (accelerated)
            checks.push(
              fit.converged &&
                fit.normalKktQualified &&
                fit.termination === "kkt" &&
                fit.iterations < 26 &&
                fit.stationarity! <= 1e-8 * a &&
                fit.complementarity! <= 1e-8,
            );
          else
            checks.push(
              a === 1
                ? fit.converged && fit.iterations === 26
                : !fit.converged &&
                    fit.termination === "iteration-budget" &&
                    fit.iterations === 100,
            );
        }
        records.push(fits);
      }
      assert.equal(
        checks.every((value: boolean): boolean => value),
        true,
        `physical boundary rates: ${JSON.stringify(records)}`,
      );
    });

    test("retains actual trial ordering, cost, increments and qualification", (): void => {
      interface IRecoveryFeasibleTrialObservation {
        /** One selected or explicitly unaccepted state from the source selector. */
        selected: IAutoMovieRecoveryFeasibleTrialSelection<number>;

        /** Mutually exclusive actual paths and outcomes. */
        trials: IAutoMovieRecoveryFeasibleTrials;

        /** Actual evaluated states, including failures and qualified unselected ones. */
        states: number[];

        /** Checkpoints reached immediately before actual evaluations. */
        checkpoints: number;

        /** Source work charges, without measuring host latency. */
        work: number;

        /** Actual requests to the one-use authored curvature action. */
        corrections: number;

        /** Exact arrays borrowed by retractions, retained only by this bounded resident test. */
        increments: (readonly number[])[];

        /** Original baseline and accelerated input directions stayed unchanged. */
        directionsUnchanged: boolean;
      }

      const marker: Error = new Error("actual-candidate-core");
      function run(
        baseline: number,
        mixed: number | null,
        correction: number | null,
        remaining: number,
        mode: string = "ordinary",
        scale: number = 1,
      ): IRecoveryFeasibleTrialObservation {
        const states: number[] = [];
        const increments: (readonly number[])[] = [];
        const baselineVector: number[] = [baseline];
        let checkpoints: number = 0,
          work: number = 0,
          corrections: number = 0,
          retractions: number = 0;
        const trials: IAutoMovieRecoveryFeasibleTrials = {
          baseline: 0,
          nominal: 0,
          numerical: 0,
          corrected: 0,
          half: 0,
          qualifiedUnselected: 0,
          infeasible: 0,
          nondecreasing: 0,
          armijo: 0,
          lastFailure: null,
          work: 0,
        };
        function costAt(x: number): number {
          return (
            scale * x * x +
            (mode === "half-armijo"
              ? (((15 / 16 - 1e-4) * 256) / 81) * (x - 1) ** 2 * (x + 0.5) ** 2
              : 0)
          );
        }
        const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
          initial: 1,
          evaluate: (x: number): number | null => {
            states.push(x);
            if (mode === "evaluate-throw" && states.length === 2) throw marker;
            if (
              (mode === "negative-gate" && x < 0) ||
              (mode === "half-gate" && x > 0.5 && x < 0.75)
            )
              return null;
            return costAt(x);
          },
          linearize: (): never => {
            throw new Error("selector must reuse the caller's current model");
          },
          retract: (x: number, step: readonly number[]): number => {
            increments.push(step);
            retractions++;
            if (mode === "retract-throw" && retractions === 2) throw marker;
            return x + step[0]!;
          },
          constraintValues: (): number[] | null => {
            if (mode === "measure-throw") throw marker;
            return mode === "unsupported" ? null : [0];
          },
        };
        const arc: IAutoMovieRecoverySqpArc | null =
          mixed === null
            ? null
            : {
                step: [mixed],
                sqpStep: null,
                multipliers: [],
                selected: [1],
                correct:
                  correction === null
                    ? null
                    : (): number[] => {
                        if (++corrections > 1)
                          throw new Error(
                            "one curvature action per model required",
                          );
                        return [correction!];
                      },
                report: {
                  qualified: true,
                  reason: "authored-selection-only",
                  selectedRows: 1,
                  coordinates: 1,
                  designRatio: 1,
                  maximumViolation: 0,
                  equalityResidual: 0,
                  stationarityResidual: 0,
                  stationarityScale: 1,
                  mixWeight: 0.5,
                  equalityBeforeRefinement: 0,
                  refinementAttempted: false,
                  nominalMixWeight: 0.5,
                  numericalMixAttempted: false,
                  numericalMixSupported: false,
                  correctionAttempted: false,
                  correctionSupported: false,
                  correctionTightening: null,
                  correctionFailure: null,
                  work: 0,
                },
              };
        const directionsBefore: string = JSON.stringify({
          baselineVector,
          mixed: arc?.step,
        });
        const selected: IAutoMovieRecoveryFeasibleTrialSelection<number> =
          AutoMovieRecoveryCameraMap.selectFeasibleTrial(
            problem,
            1,
            costAt(1),
            baselineVector,
            2 * scale * baseline,
            arc,
            mixed === null ? 0 : 2 * scale * mixed,
            remaining,
            trials,
            (): void => {
              if (++checkpoints === 2 && mode === "checkpoint-throw") throw marker;
            },
            (amount: number): void => {
              if (mode === "charge-throw" && work > 256) throw marker;
              work += amount;
            },
          );
        return {
          selected,
          trials,
          states,
          checkpoints,
          work,
          corrections,
          increments,
          directionsUnchanged:
            directionsBefore ===
            JSON.stringify({ baselineVector, mixed: arc?.step }),
        };
      }
      const observations: IRecoveryFeasibleTrialObservation[] = [];
      const checks: boolean[] = [];
      for (let remaining: number = 1; remaining <= 4; remaining++) {
        const row: IRecoveryFeasibleTrialObservation = run(
          -0.5,
          -2,
          0.5,
          remaining,
        );
        observations.push(row);
        checks.push(
          row.selected.accepted &&
            row.selected.iterations === remaining &&
            row.selected.state === (remaining < 4 ? 0.5 : 0.125) &&
            row.corrections === (remaining < 3 ? 0 : 1) &&
            row.trials.qualifiedUnselected === Math.max(0, remaining - 2) &&
            row.trials.nondecreasing === (remaining < 2 ? 0 : 1),
        );
      }
      const overshoot: IRecoveryFeasibleTrialObservation = run(
        -0.25,
        -1.5,
        null,
        3,
        "ordinary",
        0.75,
      );
      const full: IRecoveryFeasibleTrialObservation = run(
        -0.25,
        -1,
        null,
        3,
        "ordinary",
        0.5,
      );
      const tie: IRecoveryFeasibleTrialObservation = run(-0.5, -1.5, null, 2);
      const gate: IRecoveryFeasibleTrialObservation = run(
        -0.5,
        -1.25,
        null,
        3,
        "negative-gate",
      );
      const armijo: IRecoveryFeasibleTrialObservation = run(
        -1e-6,
        -1.9999,
        null,
        2,
      );
      const halfGate: IRecoveryFeasibleTrialObservation = run(
        -0.5,
        -0.75,
        0.5,
        3,
        "half-gate",
      );
      const halfArmijo: IRecoveryFeasibleTrialObservation = run(
        -0.5,
        -1.5,
        0.5,
        3,
        "half-armijo",
      );
      const fallback: IRecoveryFeasibleTrialObservation = run(-4, -5, 0.1, 5);
      const unsupported: IRecoveryFeasibleTrialObservation = run(
        -0.5,
        -2,
        0.5,
        4,
        "unsupported",
      );
      const unsupportedFallback: IRecoveryFeasibleTrialObservation = run(
        -4,
        -5,
        0.1,
        4,
        "unsupported",
      );
      const baseline: IRecoveryFeasibleTrialObservation = run(-0.5, null, null, 1);
      observations.push(
        overshoot,
        full,
        tie,
        gate,
        armijo,
        halfGate,
        halfArmijo,
        fallback,
        unsupported,
        unsupportedFallback,
        baseline,
      );
      checks.push(
        overshoot.selected.state === 0.25 &&
          overshoot.selected.cost === 3 / 64 &&
          overshoot.trials.half === 1 &&
          full.selected.state === 0 &&
          full.selected.cost === 0 &&
          full.trials.qualifiedUnselected === 2 &&
          tie.selected.state === 0.5 &&
          tie.trials.qualifiedUnselected === 1 &&
          gate.selected.state === 0.5 &&
          gate.trials.infeasible === 1 &&
          gate.trials.half === 0 &&
          armijo.selected.state === 1 - 1e-6 &&
          armijo.trials.armijo === 1 &&
          halfGate.selected.state === 0.25 &&
          halfGate.trials.infeasible === 1 &&
          halfGate.corrections === 0 &&
          halfArmijo.selected.state === -0.5 &&
          halfArmijo.trials.armijo === 1 &&
          halfArmijo.corrections === 0 &&
          fallback.selected.state === 0 &&
          fallback.selected.iterations === 5 &&
          fallback.trials.baseline === 3 &&
          fallback.trials.nondecreasing === 4 &&
          fallback.corrections === 1 &&
          unsupported.selected.state === 0.5 &&
          unsupported.corrections === 0 &&
          unsupported.trials.half === 0 &&
          unsupportedFallback.selected.state === 0 &&
          unsupportedFallback.selected.iterations === 4 &&
          unsupportedFallback.corrections === 0 &&
          baseline.selected.state === 0.5 &&
          baseline.selected.iterations === 1,
      );
      for (const mode of [
        "measure-throw",
        "retract-throw",
        "evaluate-throw",
        "checkpoint-throw",
        "charge-throw",
      ]) {
        let original: boolean = false;
        try {
          run(-0.5, -2, 0.5, 4, mode);
        } catch (error: unknown) {
          original = error === marker;
        }
        checks.push(original);
      }
      for (const row of observations)
        checks.push(
          row.selected.accepted &&
            !row.selected.stalled &&
            row.checkpoints === row.selected.iterations &&
            row.states.length === row.selected.iterations &&
            row.work === row.trials.work &&
            row.directionsUnchanged &&
            row.selected.increment ===
              row.increments[row.states.indexOf(row.selected.state)] &&
            row.selected.increment !== null &&
            nclose(row.selected.increment[0]!, row.selected.state - 1, 1e-15) &&
            row.trials.baseline +
              row.trials.nominal +
              row.trials.numerical +
              row.trials.corrected +
              row.trials.half ===
              row.selected.iterations &&
            1 +
              row.trials.qualifiedUnselected +
              row.trials.infeasible +
              row.trials.nondecreasing +
              row.trials.armijo ===
              row.selected.iterations &&
            nclose(
              row.selected.cost,
              row.selected.state ** 2 *
                (row === overshoot ? 0.75 : row === full ? 0.5 : 1),
              1e-12,
            ),
        );
      const exhausted: IRecoveryFeasibleTrialObservation = run(-4, null, null, 1);
      const stalled: IRecoveryFeasibleTrialObservation = run(
        -Number.MIN_VALUE,
        null,
        null,
        2,
      );
      let invalidHorizon: boolean = false;
      try {
        run(-0.5, null, null, 0);
      } catch (error: unknown) {
        invalidHorizon = error instanceof Error;
      }
      checks.push(
        !exhausted.selected.accepted &&
          exhausted.selected.increment === null &&
          exhausted.selected.state === 1 &&
          exhausted.selected.iterations === 1 &&
          exhausted.trials.nondecreasing === 1 &&
          !exhausted.selected.stalled &&
          !stalled.selected.accepted &&
          stalled.selected.increment === null &&
          stalled.selected.state === 1 &&
          stalled.selected.iterations === 1 &&
          stalled.selected.stalled &&
          invalidHorizon,
      );
      // At the same normal solution, a cheaper full mixture can retain a larger
      // v-gradient than baseline. Cost protection alone is not a KKT-rate theorem.
      const e: number = 1e-3,
        s: number = 1.5 * e,
        denominator: number = 4 + s * s;
      const tilted: number[] = [(-s * s) / denominator, (-2 * s) / denominator];
      const rho: number = s * s;
      const mixture: number[] = [
        rho * tilted[0]!,
        (1 - rho) * -s + rho * tilted[1]!,
      ];
      const sideTrials: IAutoMovieRecoveryFeasibleTrials = {
        baseline: 0,
        nominal: 0,
        numerical: 0,
        corrected: 0,
        half: 0,
        qualifiedUnselected: 0,
        infeasible: 0,
        nondecreasing: 0,
        armijo: 0,
        lastFailure: null,
        work: 0,
      };
      function sideCost(x: readonly number[]): number {
        return 0.5 * (x[0]! - 1) ** 2 + 0.75 * x[1]! ** 2;
      }
      const sideArc: IAutoMovieRecoverySqpArc = {
        step: mixture,
        sqpStep: null,
        multipliers: [],
        selected: [1],
        correct: null,
        report: {
          qualified: true,
          reason: "authored-cost-rate-limit",
          selectedRows: 1,
          coordinates: 2,
          designRatio: 1,
          maximumViolation: 0,
          equalityResidual: 0,
          stationarityResidual: 0,
          stationarityScale: 1,
          mixWeight: rho,
          equalityBeforeRefinement: 0,
          refinementAttempted: false,
          nominalMixWeight: rho,
          numericalMixAttempted: false,
          numericalMixSupported: false,
          correctionAttempted: false,
          correctionSupported: false,
          correctionTightening: null,
          correctionFailure: null,
          work: 0,
        },
      };
      const sideInitial: number[] = [0, e];
      const side: IAutoMovieRecoveryFeasibleTrialSelection<number[]> =
        AutoMovieRecoveryCameraMap.selectFeasibleTrial(
          {
            initial: sideInitial,
            evaluate: (x: number[]): number | null =>
              x[0]! <= 0 ? sideCost(x) : null,
            linearize: (): never => {
              throw new Error("same-model comparison required");
            },
            retract: (x: number[], p: readonly number[]): number[] =>
              x.map((value: number, at: number): number => value + p[at]!),
          },
          sideInitial,
          sideCost(sideInitial),
          tilted,
          -tilted[0]! + s * tilted[1]!,
          sideArc,
          -mixture[0]! + s * mixture[1]!,
          2,
          sideTrials,
          (): void => {},
          (): void => {},
        );
      const tiltedState: number[] = [tilted[0]!, e + tilted[1]!];
      checks.push(
        side.accepted &&
          side.iterations === 2 &&
          side.cost < sideCost(tiltedState) &&
          Math.abs(1.5 * side.state[1]!) > Math.abs(1.5 * tiltedState[1]!) &&
          sideTrials.qualifiedUnselected === 1 &&
          sideInitial[0] === 0 &&
          sideInitial[1] === e,
      );
      assert.equal(
        checks.every((value: boolean): boolean => value),
        true,
        `same-base actual selection: ${JSON.stringify({ observations, side, sideTrials, checks })}`,
      );
    });

    test("solves the simplex dual and refuses an objective offset", (): void => {
      // The independent one-dimensional simplex solution gives the known
      // primal direction without reusing the solver.

      const rows: IAutoMovieSimplexAtom[] = [
        { indices: [0], values: [-1], offset: 0 },
        { indices: [0], values: [1], offset: 1 },
      ];
      const budget = { maxIterations: 10000, maxEntries: 100000, maxWork: 1e8 };
      const direction: ReturnType<typeof AutoMovieRecoveryCameraMap.solveFeasibleDirection> =
        AutoMovieRecoveryCameraMap.solveFeasibleDirection(1, rows, 1e-16, budget);
      assert.equal(
        direction.step.length === 1 && nclose(direction.step[0]!, 0.5, 1e-6),
        true,
        "the step",
      );
      assert.equal(
        direction.multipliers.length === 2 &&
          nclose(direction.multipliers[0]!, 0.75, 1e-6) &&
          nclose(direction.multipliers[1]!, 0.25, 1e-6),
        true,
        "the multipliers",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraMap.solveFeasibleDirection(
            1,
            [{ indices: [0], values: [-1], offset: 1 }, rows[1]!],
            1e-16,
            budget,
          ),
        "an objective with an offset",
      );
    });
  });
});
