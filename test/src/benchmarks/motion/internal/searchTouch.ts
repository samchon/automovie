import type * as Geometry from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type * as Physics from "@automovie/physics";
import assert from "node:assert/strict";

import { TOUCH_STEP } from "./TOUCH_STEP.ts";

/**
 * Look for the first touch of moving solids by reading their distances at one second after another.
 *
 * It is the slow answer that a search with a bound of the speed is held against, and it reads
 * the distances from another package. It takes steps of a thousandth of a second up to the first
 * one with a touch, and goes through that one again in steps of a hundred thousandth. So a touch
 * that is over within a thousandth of a second may be passed over.
 *
 * @param props.body What is followed.
 * @param props.others What it may touch.
 * @param props.margin Metres within which two solids count as touching.
 * @returns The first read second at which one of the distances is no longer than the margin, or
 *   `null` when none is.
 */
export function searchTouch(
  { geometry, physics }: searchTouch.ISource,
  { body, others, margin }: searchTouch.IProps,
): number | null {
  const movers: readonly ITraveller[] = [...body, ...others];
  const prepared = physics.AutoMoviePhysicsClearancePreparing.prepare({
    links: movers.map(({ solids }: ITraveller) => ({
      parent: -1,
      line: null,
      solids,
    })),
  });
  assert.ok(prepared.success, "The solids of a case cannot be read");
  const pairs = body.flatMap((_: ITraveller, a: number) =>
    others.map((_other: ITraveller, b: number) => ({
      type: "apart" as const,
      a,
      b: body.length + b,
      gap: 0,
    })),
  );
  const placings: readonly Placing[] = movers.map(
    (mover: ITraveller): Placing => placing(geometry, mover),
  );
  const isMet = (second: number): boolean => {
    const places: Float64Array = Float64Array.from(
      placings.flatMap((place: Placing): number[] => {
        const { position: { x, y, z }, rotation }: IAutoMovieRigidTransform = place(
          second,
        );
        return [x, y, z, rotation.x, rotation.y, rotation.z, rotation.w];
      }),
    );
    const read = physics.AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value,
      pairs,
      places,
      near: margin,
    });
    assert.ok(read.success, `The distances at ${second} s cannot be read`);
    // At the margin itself a distance that is only bounded says that the solids are not nearer.
    return read.value.some(
      ({ distance, exact }): boolean => distance < margin || (exact && distance <= margin),
    );
  };
  const [start, end] = [
    movers[0]!.stops[0]!.time,
    Math.max(
      ...movers.map(({ stops }: ITraveller): number => stops.at(-1)!.time),
    ),
  ];
  if (isMet(start)) return start;
  for (
    let coarse: number = 1;
    coarse <= Math.ceil((end - start) * COARSE);
    ++coarse
  ) {
    if (!isMet(Math.min(end, start + coarse / COARSE))) continue;
    for (let fine: number = 1; fine < FINE; ++fine) {
      const second: number = start + (coarse - 1) / COARSE + fine * TOUCH_STEP;
      if (second >= end) return end;
      if (isMet(second)) return second;
    }
    return Math.min(end, start + coarse / COARSE);
  }
  return null;
}

/** Large steps to a second, and small steps to a large one. */
const COARSE = 1000;
const FINE = Math.round(1 / (COARSE * TOUCH_STEP));

/** What {@link searchTouch} takes. */
export declare namespace searchTouch {
  /** The packages of the version under test that read distances. */
  export interface ISource {
    readonly geometry: typeof Geometry;
    readonly physics: typeof Physics;
  }

  /** Two groups of moving solids. */
  export interface IProps {
    readonly body: readonly IAutoMovieCompilerEnvironment.ITraveller[];
    readonly others: readonly IAutoMovieCompilerEnvironment.ITraveller[];
    readonly margin: number;
  }
}
type ITraveller = IAutoMovieCompilerEnvironment.ITraveller;

type Placing = (second: number) => IAutoMovieRigidTransform;

/** Between two stops the origin runs straight and the axes turn the shorter way, both evenly. */
function placing(geometry: typeof Geometry, { stops }: ITraveller): Placing {
  const turns = stops.slice(1).map(
    ({ place }: IAutoMovieCompilerEnvironment.ITravelStop, index: number) =>
      geometry.AutoMovieGeometryQuaternion.prepareSlerp(
        stops[index]!.place.rotation,
        place.rotation,
      ),
  );
  return (second: number): IAutoMovieRigidTransform => {
    const next: number = stops.findIndex(
      ({ time }: IAutoMovieCompilerEnvironment.ITravelStop): boolean => time > second,
    );
    if (next <= 0) return stops.at(next === 0 ? 0 : -1)!.place;
    const [from, to] = [stops[next - 1]!, stops[next]!];
    const share: number = (second - from.time) / (to.time - from.time);
    const between = (axis: "x" | "y" | "z"): number =>
      from.place.position[axis] +
        share * (to.place.position[axis] -
        from.place.position[axis]);
    const rotation: IAutoMovieQuaternion = turns[next - 1]!(share);
    return {
      position: { x: between("x"), y: between("y"), z: between("z") },
      rotation,
    };
  };
}
