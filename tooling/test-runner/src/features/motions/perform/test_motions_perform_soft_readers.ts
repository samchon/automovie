import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftAnchor,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import {
  readHumanSoftHeldAnchors,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/readHumanSoftHeldAnchors";
import {
  prepareHumanSoftParticlePositions,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/prepareHumanSoftParticlePositions";
import {
  prepareHumanSoftGripLoad,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/prepareHumanSoftGripLoad";
import {
  readHumanSoftSustainedForces,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/readHumanSoftSustainedForces";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { softPanel } from "../../../support/engine/softPanel";
import { prepareAt as humanForcePrepareAt } from "../../../../../../packages/motions/src/internal/force-exchange/human-force/prepareAt";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * How far an interpolated particle may stand from its closed form, metres: a
 * share of a metre difference, far above its rounding.
 */
const PARTICLE: number = 1e-12;

/** No offset. */
const ZERO = { x: 0, y: 0, z: 0 };

/**
 * `HumanPerformanceSoft` reads a soft prop's solve: `held` lists the hands its
 * domain anchors, `prepareAt` interpolates its particles between the two steps
 * about a second, `prepareLoad` holds each step's hand force, and `sustained`
 * gives one force record per anchored hand over the whole film and per other
 * hand grip over its window.
 *
 * A cloth solved in half-second steps moves its one particle from (0, 0, 0) to
 * (1, 2, 3) to (3, 4, 5), pulling the actor's left hand with 1 N then 2 N along
 * `+X`.
 *
 * Scenarios:
 *
 * 1. The cloth's domain anchors the actor's left hand and the other's right; a
 *    head bone or a scene node is no hand.
 * 2. At 0.25 s the particle is halfway, (0.5, 1, 1.5); at 1 s it is the last step;
 *    before the film and after its last step it is clamped.
 * 3. The left hand's load is 1 N over the first step and 2 N from the second on; a
 *    hand the cloth does not pull bears nothing.
 * 4. With explicit domain anchors, both hands have whole-film force records.
 *    Without them, the two hand grips use their own 0–1 s and 1–2 s spans. The
 *    worn span supplies no hand force.
 * 5. Reading an unknown prop reports the available domains. A declared domain with
 *    no solution refuses the read before any solve can run.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The prepared cloth separates anchored hand identity, interpolated positions, left-held step forces, sustained force spans and absent solutions.
 * @evidence contracts/development/testing.md#behavioral-verification Feeds recorded soft-solves and grip windows through the particle and load readers. The test checks held anchors, full position and force records, and missing or unprepared error text without starting a solve.
 * @evidence contracts/development/testing.md#independent-expectations In half-second steps the first midpoint is (0.5, 1, 1.5) and the second is (2, 3, 4). Force is 1 N before 0.5 s and 2 N from that boundary, while the unanchored side reads zero. A prepared span and separate hand grip preserve their declared times.
 */
export async function test_motions_perform_soft_readers(): Promise<void> {
  function anchor(
    id: string,
    particle: number,
    binding?: IAutoMovieSoftAnchor["binding"],
  ): IAutoMovieSoftAnchor {
    return {
      id,
      particle,
      position: null,
      ...(binding === undefined ? {} : { binding }),
    };
  }
  const domain = softPanel({
    columns: 2,
    rows: 4,
    overrides: {
      anchors: [
        anchor("a", 0, {
          kind: "actor-bone",
          actor: "actor",
          bone: "leftHand",
          offset: ZERO,
        }),
        anchor("b", 3, {
          kind: "actor-bone",
          actor: "actor",
          bone: "head",
          offset: ZERO,
        }),
        anchor("c", 5, { kind: "node", node: "pole", offset: ZERO }),
        anchor("d", 7, {
          kind: "actor-bone",
          actor: "other",
          bone: "rightHand",
          offset: ZERO,
        }),
        anchor("e", 6),
      ],
    },
  });
  const shell: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cloth",
    { affordances: [] },
    { at: ZERO, yaw: 0 },
  );
  // Stage the rigid shell before attaching the recorded soft domain.
  const { state } = await standingPerformanceState([shell]);
  const cloth: IAutoMovieMotionHumanProp = { ...shell, soft: domain };
  const unpreparedCloth: IAutoMovieMotionHumanPerformanceState.IPropState = {
    ...state.props[0]!,
    prop: cloth,
  };
  const solved: IAutoMovieMotionHumanPerformanceSoft.ISolved = {
    dt: 0.5,
    steps: [
      new Float64Array([0, 0, 0]),
      new Float64Array([1, 2, 3]),
      new Float64Array([3, 4, 5]),
    ],
    hands: [
      { person: "actor", side: "left" },
      { person: "other", side: "right" },
    ],
    loads: [
      [{ x: 1, y: 0, z: 0 }, undefined],
      [{ x: 2, y: 0, z: 0 }, undefined],
    ],
  };
  const clothState: IAutoMovieMotionHumanPerformanceState.IPropState = {
    ...unpreparedCloth,
    soft: solved,
    grips: [
      { subject: "actor", side: "left", start: 0, end: 1 },
      { subject: "other", side: "right", start: 1, end: 2 },
      { subject: "actor", side: "right", bone: "head", start: 0, end: 3 },
    ],
  };
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    props: [clothState],
  });

  // 1. Held hands.
  TestValidator.equals(
    "the anchored hands",
    readHumanSoftHeldAnchors(domain),
    [
      { particle: 0, person: "actor", side: "left" },
      { particle: 7, person: "other", side: "right" },
    ],
  );

  // 2. Particles.
  const at = prepareHumanSoftParticlePositions(self, "cloth");
  TestValidator.predicate(
    "interpolated particles",
    close(at(0.25), [0.5, 1, 1.5]) &&
      close(at(0.75), [2, 3, 4]) &&
      close(at(1), [3, 4, 5]) &&
      close(at(5), [3, 4, 5]) &&
      close(at(-1), [0, 0, 0]),
  );

  // 3. Loads.
  const load = prepareHumanSoftGripLoad(self, "cloth", "actor", "left");
  const unanchored = prepareHumanSoftGripLoad(
    self,
    "cloth",
    "actor",
    "right",
  );
  TestValidator.predicate(
    "a step's force held over it",
    load(0.2).x === 1 &&
      load(0.5).x === 2 &&
      load(9).x === 2 &&
      load(-1).x === 1 &&
      unanchored(0.2).x === 0,
  );

  // 4. Sustained forces.
  const forces = readHumanSoftSustainedForces(self);
  TestValidator.equals(
    "one force per anchored hand and other grip",
    forces.map((f) => [f.subject, f.at, f.start, f.end]),
    [
      ["actor", { type: "region", region: "palmLeft" }, 0, state.end],
      ["other", { type: "region", region: "palmRight" }, 0, state.end],
    ],
  );
  const gripped = readHumanSoftSustainedForces({
    ...self,
    props: [
      { ...clothState, prop: { ...cloth, soft: { ...domain, anchors: [] } } },
    ],
  });
  TestValidator.equals(
    "grips bear the cloth over their windows",
    gripped.map((f) => [f.subject, f.at, f.start, f.end]),
    [
      ["actor", { type: "region", region: "palmLeft" }, 0, 1],
      ["other", { type: "region", region: "palmRight" }, 1, 2],
    ],
  );
  TestValidator.predicate(
    "a force reads its hand's load",
    humanForcePrepareAt(forces[0]!)(0.6).x === 2,
  );

  let missing: boolean = false;
  try {
    prepareHumanSoftParticlePositions(self, "missing");
  } catch (error: unknown) {
    missing =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "prop" &&
      error.feasible?.kind === "alternatives" &&
      error.feasible.values.join() === "cloth";
  }
  TestValidator.predicate(
    "unknown prop reports the available domains",
    missing,
  );

  let unprepared: boolean = false;
  const outlastsBudget: number =
    (domain.solver.maxSteps + 1) * domain.solver.fixedStepDuration;
  try {
    prepareHumanSoftGripLoad(
      { ...state, end: outlastsBudget, props: [unpreparedCloth] },
      "cloth",
      "actor",
      "left",
    );
  } catch (error: unknown) {
    unprepared =
      error instanceof Error &&
      error.message === "Soft prop cloth has not been prepared";
  }
  TestValidator.predicate("reading does not start a new solve", unprepared);
}

/** Whether two rows agree within the particle bound. */
function close(actual: number[], expected: number[]): boolean {
  return (
    actual.length === expected.length &&
    actual.every(
      (v: number, i: number): boolean => Math.abs(v - expected[i]!) <= PARTICLE,
    )
  );
}
