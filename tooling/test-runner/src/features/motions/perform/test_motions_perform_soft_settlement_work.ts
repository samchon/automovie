import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceBones,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanSoftParticlePositions,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/prepareHumanSoftParticlePositions";
import {
  prepareHumanSoftGripLoad,
} from "../../../../../../packages/motions/src/internal/soft-prop-display/prepareHumanSoftGripLoad";
import {
  solveHumanPerformanceSoft,
} from "../../../../../../packages/motions/src/internal/soft-prop-boundary/solveHumanPerformanceSoft";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { nclose } from "../../../support/numeric/nclose";
import { softPanel } from "../../../support/engine/softPanel";
import { vclose } from "../../../support/numeric/vclose";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * Settle a two-link model cord in one fixed-step integration.
 *
 * Scenarios:
 * 1. Three grips sampled at steps 2, 4 and 9 bind the only interior particle.
 *    A 12-step film reads gravity 12 times, even with overlapping grips.
 * 2. A substep close starts bearing at the next tick, release restores the
 *    earlier grip, and both model endpoints remain fixed.
 * 3. Repeated and reverse-order position and load reads reuse the solve. A new
 *    settlement with a different hand uses its own grip history.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the eligible particle, the native step cost, overlapping ownership, and history-independent reads.
 * @evidence contracts/development/testing.md#behavioral-verification Settles a typed model span against the standing fixture, then reads the settled positions and loads at film seconds. The supplied gravity vector counts each evaluated tick.
 * @evidence contracts/development/testing.md#independent-expectations The two endpoints of a two-link model span leave index 1 as the sole eligible particle. The authored windows give the active hand at each native tick and the fixed endpoints give both endpoint coordinates. The film's twelve native steps require twelve gravity evaluations.
 */
export async function test_motions_perform_soft_settlement_work(): Promise<void> {
  const dt: number = 1 / 64;
  const count: number = 12;
  const tolerance: number = 1e-12;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const from: IAutoMovieVector3 = { x: -0.4, y: 1, z: 0 };
  const to: IAutoMovieVector3 = { x: 0.4, y: 1, z: 0 };
  const owner: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "frame",
    { affordances: [] },
    { at: zero, yaw: 0 },
  );
  const { state } = await standingPerformanceState([owner]);
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    end: count * dt,
  });
  const base: IAutoMovieSoftBodyDomain = softPanel({ columns: 1, rows: 3 });
  let ticks: number = 0;
  const domain: IAutoMovieSoftBodyDomain = {
    ...base,
    rest: [from.x, from.y, from.z, 0, 0.8, 0, to.x, to.y, to.z],
    anchors: [
      {
        id: "from",
        particle: 0,
        position: null,
        binding: { kind: "node", node: owner.subject, offset: from },
      },
      {
        id: "to",
        particle: 2,
        position: null,
        binding: { kind: "node", node: owner.subject, offset: to },
      },
    ],
    solver: {
      ...base.solver,
      fixedStepDuration: dt,
      compliance: { structural: 0.001, shear: 0.001, bend: 0.001 },
      gravity: {
        get x(): number {
          ++ticks;
          return 0;
        },
        y: -8,
        z: 0,
      },
    },
    tethers: { distance: "geodesic", stretch: 1 },
  };
  const cord: IAutoMovieMotionHumanPerformanceState.IPropState = {
    ...state.props[0]!,
    prop: {
      ...owner,
      subject: "cord",
      soft: domain,
      softSpan: { owner: owner.subject, id: "span" },
    },
    grips: [
      { subject: "actor", side: "left", start: 2 * dt, end: 7 * dt },
      { subject: "actor", side: "right", start: 4.25 * dt, end: 6 * dt },
      { subject: "actor", side: "left", start: 8.5 * dt, end: 10 * dt },
    ],
  };
  const solved: IAutoMovieMotionHumanPerformanceSoft.ISolved =
    solveHumanPerformanceSoft(self, cord);
  TestValidator.equals("native steps with three grips", ticks, count);
  const recorded: IHumanPerformanceState = indexHumanPerformanceView({
    ...self,
    props: [...self.props, { ...cord, soft: solved }],
  });
  const read: (t: number) => number[] =
    prepareHumanSoftParticlePositions(recorded, "cord");
  const leftLoad: (t: number) => IAutoMovieVector3 =
    prepareHumanSoftGripLoad(recorded, "cord", "actor", "left");
  const bones: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, "actor");
  const { sockets } = self.people[0]!.performer.body.surfaces;
  const active: ReadonlyMap<number, AutoMovieHumanSide> = new Map<
    number,
    AutoMovieHumanSide
  >([
    [2, "left"],
    [3, "left"],
    [4, "left"],
    [5, "right"],
    [6, "left"],
    [9, "left"],
  ]);
  for (let k: number = count; k >= 0; --k) {
    const at: number[] = read(k * dt);
    const side: AutoMovieHumanSide | undefined = active.get(k);
    TestValidator.predicate(`fixed endpoints at step ${k}`, () =>
      vclose(particle(at, 0), from, tolerance) && vclose(particle(at, 2), to, tolerance),
    );
    if (side !== undefined) {
      const hand: IAutoMovieResolvedBone = bones(
        k * dt,
      )[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          sockets[side === "left" ? "gripLeft" : "gripRight"].point,
        ),
      );
      TestValidator.predicate(`middle at the ${side} socket at step ${k}`, () =>
        vclose(particle(at, 1), socket, tolerance),
      );
    }
    TestValidator.predicate(
      `fully held or released gives zero hand load at step ${k}`,
      () => vclose(leftLoad(k * dt), zero, tolerance),
    );
  }
  const firstRead: number[] = read(2 * dt);
  const changed: IAutoMovieMotionHumanPerformanceSoft.ISolved = solveHumanPerformanceSoft(
    self,
    {
      ...cord,
      grips: [{ subject: "actor", side: "right", start: 2 * dt, end: 7 * dt }],
    },
  );
  TestValidator.predicate("a fresh grip history moves the middle to the other hand", () =>
    !vclose(particle(changed.steps[2]!, 1), particle(firstRead, 1), tolerance),
  );
  TestValidator.predicate(
    "earlier position reader still returns its own pose",
    () =>
      read(2 * dt).every((value: number, at: number): boolean =>
        nclose(value, firstRead[at]!, tolerance),
      ),
  );
  TestValidator.equals("two settlements integrate once each", ticks, 2 * count);
}

/** Read one particle from row-major positions. */
function particle(positions: ArrayLike<number>, index: number): IAutoMovieVector3 {
  return {
    x: positions[3 * index]!,
    y: positions[3 * index + 1]!,
    z: positions[3 * index + 2]!,
  };
}
