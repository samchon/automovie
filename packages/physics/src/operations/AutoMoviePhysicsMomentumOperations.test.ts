import { nclose, throwsError, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysicalInertiaOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBodyMomentum,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";
import { AutoMoviePhysicsMomentumOperations } from "./AutoMoviePhysicsMomentumOperations";

const preparePhysicalInertiaSpin = AutoMovieGeometryPhysicalInertiaOperations.preparePhysicalInertiaSpin;

describe("AutoMoviePhysicsMomentumOperations momentum intervals", (): void => {
  /**
   * Share one independent spin model across the two public synchronous operation
   * owners.
   */
  function reentrantReaders(): void {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const moments: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
    const model: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 1,
      segments: [
        {
          bone: "hips",
          mass: 1,
          point: origin,
          inertia: moments,
          axes: identity,
        },
      ],
    };
    let enter: (() => void) | undefined;
    let momentReads: number = 0;
    const first: IAutoMovieCombinePhysicalMassProperties.IPart = {
      get mass(): number {
        const callback: (() => void) | undefined = enter;
        enter = undefined;
        callback?.();
        return 1;
      },
      centerOfMass: origin,
      inertiaRotation: identity,
      inertia: {
        get x(): number {
          momentReads++;
          return 2;
        },
        y: 3,
        z: 4,
      },
    };
    const before: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: origin,
      parts: [first],
    };
    const after: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: origin,
      parts: [
        part(1, origin, moments, {
          x: Math.sin(0.5),
          y: 0,
          z: 0,
          w: Math.cos(0.5),
        }),
      ],
    };
    const nestedBefore: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: origin,
      parts: [part(1, origin, moments, identity)],
    };
    const nestedAfter: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: origin,
      parts: [
        part(1, origin, moments, {
          x: 0,
          y: 0,
          z: Math.sin(0.25),
          w: Math.cos(0.25),
        }),
      ],
    };
    const interval =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumBetween(model);
    const findings: string[] = [];
    const readers: readonly {
      name: string;
      outer: () => IAutoMovieVector3;
      nested: () => IAutoMovieVector3;
    }[] = [
      {
        name: "tensor spin",
        outer: (): IAutoMovieVector3 =>
          preparePhysicalInertiaSpin(before.parts[0]!)(
            { x: Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) },
            { x: 1, y: 0, z: 0 },
          ),
        nested: (): IAutoMovieVector3 =>
          preparePhysicalInertiaSpin(
            nestedBefore.parts[0]!,
          )(
            { x: 0, y: 0, z: Math.sin(0.125), w: Math.cos(0.125) },
            { x: 0, y: 0, z: 2 },
          ),
      },
      {
        name: "momentum interval",
        outer: (): IAutoMovieVector3 => interval(before, after, 1).angular,
        nested: (): IAutoMovieVector3 =>
          interval(nestedBefore, nestedAfter, 0.25).angular,
      },
    ];
    for (const reader of readers) {
      let baseline: number = 0;
      try {
        momentReads = 0;
        const ordinary: IAutoMovieVector3 = reader.outer();
        baseline = momentReads;
        if (
          !(
            baseline > 0 &&
            vclose(ordinary, { x: 2, y: 0, z: 0 }, PhysicalTolerance.ROUNDING)
          )
        )
          findings.push(
            `${reader.name}: ordinary positive-work control is wrong`,
          );
        let visits: number = 0;
        let nested: IAutoMovieVector3 | undefined;
        enter = (): void => {
          visits++;
          nested = reader.nested();
        };
        const outer: IAutoMovieVector3 = reader.outer();
        if (
          !(
            visits === 1 &&
            nested !== undefined &&
            vclose(nested, { x: 0, y: 0, z: 8 }, PhysicalTolerance.ROUNDING) &&
            vclose(outer, { x: 2, y: 0, z: 0 }, PhysicalTolerance.ROUNDING)
          )
        )
          findings.push(
            `${reader.name}: nested and outer physical spins interfered`,
          );
      } catch (error) {
        findings.push(
          `${reader.name}: nested public query failed: ${String(error)}`,
        );
      } finally {
        enter = undefined;
      }
      const failure: Error = new Error(
        `owned ${reader.name} input getter failure`,
      );
      let thrown: unknown;
      enter = (): void => {
        throw failure;
      };
      try {
        reader.outer();
      } catch (error) {
        thrown = error;
      } finally {
        enter = undefined;
      }
      if (thrown !== failure)
        findings.push(`${reader.name}: lost the owned getter failure identity`);
      try {
        momentReads = 0;
        const recovered: IAutoMovieVector3 = reader.outer();
        if (
          !(
            vclose(recovered, { x: 2, y: 0, z: 0 }, PhysicalTolerance.ROUNDING) &&
            momentReads > 0 &&
            momentReads <= baseline
          )
        )
          findings.push(
            `${reader.name}: post-throw result/work did not recover, live reads ${momentReads}, ordinary ${baseline}`,
          );
      } catch (error) {
        findings.push(
          `${reader.name}: post-throw public query failed: ${String(error)}`,
        );
      }
    }
    assert.deepEqual(findings, [], "both prepared consumers retain reentrant and post-throw semantics");
  }

  /** Copy owned rigid-part SI data into one posed endpoint. */
  function part(
    mass: number,
    centre: IAutoMovieVector3,
    inertia: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieCombinePhysicalMassProperties.IPart {
    return {
      mass,
      centerOfMass: { ...centre },
      inertia: { ...inertia },
      inertiaRotation: { ...rotation },
    };
  }

  /**
   * Prepared interval momentum reads each pair of endpoint poses. Their
   * separation in time, mass, centres and inertia determine the measured momentum.
   *
   * Scenarios:
   *
   * 1. One part turns Z90 while translating (2,-1,0.5). Its spin is Iz*pi/2 divided
   *    by the interval; changing only 0.5 to 1 second halves it and the linear
   *    momentum without a changed endpoint quaternion.
   * 2. Editing the same principal moment, endpoint quaternion, total mass and centre
   *    in place changes the respective physical answer. Returned vectors remain
   *    independent after caller mutation and later reads.
   * 3. Two equal point masses move oppositely along Y from X=-1 and X=1. Their
   *    orbital momentum is -2 about Z, doubles when their displacement doubles
   *    and doubles again when each actual part mass doubles.
   * 4. One origin-centred part has principal moments(2,3,4). The outer X1rad
   *    interval over1s gives angular momentum2X; one getter-triggered nested
   *    Z0.5rad interval over0.25s gives8Z. The same fixture exercises the
   *    tensor spin and the prepared interval reader. Each
   *    outer result survives its nested query; an owned getter exception
   *    propagates unchanged and the next query retains the numeric answer without
   *    more live-moment reads than its ordinary positive baseline.
   */
  test("prepared interval momentum reads each pair of endpoint poses", (): void => {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const model: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 3,
      segments: [
        {
          bone: "hips",
          mass: 3,
          point: { x: 0, y: 0, z: 0 },
          inertia: { x: 2, y: 3, z: 5 },
          axes: { ...identity },
        },
      ],
    };
    const before: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: { x: 0, y: 0, z: 0 },
      parts: [part(3, { x: 0, y: 0, z: 0 }, { x: 2, y: 3, z: 5 }, identity)],
    };
    const after: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: { x: 2, y: -1, z: 0.5 },
      parts: [
        part(
          3,
          { x: 2, y: -1, z: 0.5 },
          { x: 2, y: 3, z: 5 },
          { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        ),
      ],
    };
    const read =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumBetween(model);
    const first: AutoMoviePhysicsMomentumOperations.IMomentumMeasure = read(
      before,
      after,
      0.5,
    );
    assert.ok(vclose(first.velocity, { x: 4, y: -2, z: 1 }, PhysicalTolerance.ROUNDING) &&
        vclose(
          first.linear,
          { x: 12, y: -6, z: 3 },
          PhysicalTolerance.ROUNDING,
        ) &&
        vclose(
          first.angular,
          { x: 0, y: 0, z: 5 * Math.PI },
          PhysicalTolerance.ROUNDING,
        ), "translation plus cardinal spin over half a second");
    const slower: AutoMoviePhysicsMomentumOperations.IMomentumMeasure = read(
      before,
      after,
      1,
    );
    assert.ok(vclose(
        slower.velocity,
        { x: 2, y: -1, z: 0.5 },
        PhysicalTolerance.ROUNDING,
      ) &&
        vclose(
          slower.linear,
          { x: 6, y: -3, z: 1.5 },
          PhysicalTolerance.ROUNDING,
        ) &&
        vclose(
          slower.angular,
          { x: 0, y: 0, z: 2.5 * Math.PI },
          PhysicalTolerance.ROUNDING,
        ), "same endpoint pair obeys the current duration");
    before.parts[0]!.inertia.z = 7;
    after.parts[0]!.inertia.z = 7;
    model.segments[0]!.inertia.z = 7;
    assert.ok(nclose(
        read(before, after, 1).angular.z,
        3.5 * Math.PI,
        PhysicalTolerance.ROUNDING,
      ), "changed inertia remains a current spin input");
    after.parts[0]!.inertiaRotation.z = 1;
    after.parts[0]!.inertiaRotation.w = 0;
    assert.ok(nclose(
        read(before, after, 1).angular.z,
        7 * Math.PI,
        PhysicalTolerance.ROUNDING,
      ), "mutated same endpoint quaternion invalidates its turn");
    model.mass = 6;
    model.segments[0]!.mass = 6;
    before.parts[0]!.mass = 6;
    after.parts[0]!.mass = 6;
    after.centre.x = 4;
    after.parts[0]!.centerOfMass.x = 4;
    assert.ok(vclose(
        read(before, after, 1).linear,
        { x: 24, y: -6, z: 3 },
        PhysicalTolerance.ROUNDING,
      ), "current total mass and endpoint centre determine linear momentum");
    first.angular.z = 123;
    first.linear.x = 456;
    read(before, after, 1);
    assert.ok(nclose(first.angular.z, 123, 0) &&
        nclose(first.linear.x, 456, 0) &&
        vclose(
          slower.angular,
          { x: 0, y: 0, z: 2.5 * Math.PI },
          PhysicalTolerance.ROUNDING,
        ), "earlier output remains owned and other outputs remain independent");

    const pair: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 2,
      segments: ["hips", "chest"].map(
        (bone: string): IAutoMovieResolveCenterOfMass.ISegment => ({
          bone: bone as "hips" | "chest",
          mass: 1,
          point: { x: 0, y: 0, z: 0 },
          inertia: { x: 0, y: 0, z: 0 },
          axes: { ...identity },
        }),
      ),
    };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const readPair =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumBetween(pair);
    const start: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: { ...zero },
      parts: [
        part(1, { x: -1, y: 0, z: 0 }, zero, identity),
        part(1, { x: 1, y: 0, z: 0 }, zero, identity),
      ],
    };
    const end: AutoMoviePhysicsMomentumOperations.IPosedBody = {
      centre: { ...zero },
      parts: [
        part(1, { x: -1, y: 1, z: 0 }, zero, identity),
        part(1, { x: 1, y: -1, z: 0 }, zero, identity),
      ],
    };
    assert.ok(vclose(
        readPair(start, end, 1).angular,
        { x: 0, y: 0, z: -2 },
        PhysicalTolerance.ROUNDING,
      ), "opposite point-mass travel has physical orbital momentum");
    end.parts[0]!.centerOfMass.y = 2;
    end.parts[1]!.centerOfMass.y = -2;
    assert.ok(vclose(
        readPair(start, end, 1).angular,
        { x: 0, y: 0, z: -4 },
        PhysicalTolerance.ROUNDING,
      ), "changed centres cannot reuse orbital momentum");
    pair.mass = 4;
    for (let i: number = 0; i < 2; i++) {
      pair.segments[i]!.mass = 2;
      start.parts[i]!.mass = 2;
      end.parts[i]!.mass = 2;
    }
    assert.ok(vclose(
        readPair(start, end, 1).angular,
        { x: 0, y: 0, z: -8 },
        PhysicalTolerance.ROUNDING,
      ), "changed actual part masses cannot reuse orbital momentum");
    reentrantReaders();
  });
});

describe("AutoMoviePhysicsMomentumOperations momentum", (): void => {
  /** Rounding of a few unit-mass sums and one finite difference. */
  const ROUNDING: number = 1e-9;

  /** The identity orientation. */
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** Two thin rings of mass 1 and intrinsic moments (2, 1, 1) at x = -1 and +1. */
  const MODEL: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 2,
    segments: (["hips", "head"] as const).map(
      (bone: "hips" | "head"): IAutoMovieResolveCenterOfMass.ISegment => ({
        bone,
        mass: 1,
        point: { x: 0, y: 0, z: 0 },
        inertia: { x: 2, y: 1, z: 1 },
        axes: IDENTITY,
      }),
    ),
  };

  /** The rings, both turned about X by 0.25 rad per second of `t`. */
  function prepareRings(): (t: number) => IAutoMovieResolvedBones {
    const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    return (t: number): IAutoMovieResolvedBones => {
      const rotation: IAutoMovieQuaternion = turn((0.25 * t * 180) / Math.PI);
      const bones: (IAutoMovieResolvedBone | undefined)[] = [];
      for (const bone of ["hips", "head"] as const)
        bones[AutoMovieGeometryBoneIndex[bone]] = {
          bone,
          localRotation: rotation,
          worldPosition: { x: bone === "hips" ? -1 : 1, y: 0, z: 0 },
          worldRotation: rotation,
        };
      return bones;
    };
  }

  /**
   * `AutoMoviePhysicsMomentumOperations.prepareResolveMomentum` reduces posed parts to a
   * centre of mass, an inertia tensor and, between two poses, a linear and
   * angular momentum.
   *
   * Scenarios, on the ring pair spinning about X at 0.25 rad/s:
   *
   * 1. Between the poses at 0.25 s and 0.75 s the centre is the origin and the
   *    linear momentum 0; the angular momentum is 2 rings x 2 kg m^2 x 0.25 rad/s
   *    = (1, 0, 0).
   * 2. The composite tensor is 4 I: the intrinsic (2, 1, 1) plus the parallel-axis
   *    terms (0, 2, 2) of masses 1 at distance 1.
   * 3. An interval of zero seconds is refused.
   */
  test("AutoMoviePhysicsMomentumOperations.prepareResolveMomentum reduces posed parts to a centre of mass, an inertia tensor and, between two poses, a linear and angular momentum", (): void => {
    const bones: ReturnType<typeof prepareRings> = prepareRings();
    const pose: ReturnType<typeof AutoMoviePhysicsMomentumOperations.prepareResolveMomentumPose> =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumPose(MODEL);
    const between: ReturnType<typeof AutoMoviePhysicsMomentumOperations.prepareResolveMomentumBetween> =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumBetween(MODEL);
    const before: AutoMoviePhysicsMomentumOperations.IPosedBody =
      pose(bones(0.25));
    const after: AutoMoviePhysicsMomentumOperations.IPosedBody =
      pose(bones(0.75));
    const momentum: IAutoMovieBodyMomentum =
      between(before, after, 0.5);
    assert.ok(AutoMovieGeometryVector3.length(before.centre) <= ROUNDING &&
        AutoMovieGeometryVector3.length(after.centre) <= ROUNDING &&
        AutoMovieGeometryVector3.length(momentum.linear) <= ROUNDING &&
        AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(momentum.angular, { x: 1, y: 0, z: 0 }),
        ) <= ROUNDING, "stationary centre, spin momentum");
    const tensor: number[][] =
      AutoMoviePhysicsMomentumOperations.prepareResolveMomentumInertia(MODEL)(
        bones(0.5),
      );
    assert.ok(tensor.every((row: number[], i: number): boolean =>
        row.every(
          (value: number, j: number): boolean =>
            Math.abs(value - (i === j ? 4 : 0)) <= ROUNDING,
        ),
      ), "the composite tensor");
    assert.ok(throwsError((): void => {
        between(before, after, 0);
      }), "zero seconds");
  });
});
