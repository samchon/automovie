import {
  AutoMovieEngineLoftViewFullSource as Full,
  AutoMovieEngineSolidVector as V,
} from "@automovie/engine";
import { AutoMovieHumanF1, AutoMovieHumanF1NativeLaw } from "@automovie/human";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { FamilyConicBodyCaseResolve } from "./FamilyConicBodyCaseResolve";
import { FamilyConicBodyCases } from "./FamilyConicBodyCases";

/**
 * Read arm-to-trunk contact before trimming on the reference assembly and the
 * four native tissue cases. Run the bundled tool from `test/`.
 *
 * At each 5-degree arm phase, inspect the first 200 mm of the arm chart at 0.5
 * mm intervals and refine bracketed sign changes. The signed gap is the trunk
 * radius minus the arm point's radius on the same world-space ray, in mm.
 * Native reliefs can displace the trunk point off its nominal chart ray, so the
 * reader solves for the ray on the actual source. A positive gap places the arm
 * point inside the trunk. The report covers sampled contact and can miss a
 * contact shorter than the sampling interval. It measures the incident sources
 * and does not qualify the realized join.
 */
namespace FamilyConicArmscyeNativeContact {
  /** A bracketed change of side of the trunk, in the arm's material chart. */
  interface ICrossing {
    stationMm: number;
    direction: "exit" | "entry";
    pointMm: AutoMovieVector3Tuple;
  }

  /** Signed clearance and contact along a fixed phase of the arm. */
  interface IPhase {
    degrees: number;
    startGapMm: number;
    endGapMm: number;
    crossings: ICrossing[];
  }

  /** Inspect one arm and the trunk from the same live construction. */
  function contact(
    trunk: IAutoMovieViewPart,
    arm: IAutoMovieViewPart,
  ): IPhase[] {
    const host: IAutoMovieLoftViewFullSource.IReader = Full.create(trunk);
    const part: IAutoMovieLoftViewFullSource.IReader = Full.create(arm);
    const foot: IAutoMovieLoftSectionFrame = trunk.axis.at(0);
    const along: AutoMovieVector3Tuple | null = V.unit(V.cross(foot.v, foot.u));
    if (along === null) throw new Error("trunk section frame is singular");
    const axis: AutoMovieVector3Tuple = along;

    /** Find the actual trunk hit on the arm point's section ray. */
    function gap(point: AutoMovieVector3Tuple): number {
      let station: number = V.dot(V.sub(point, foot.origin), axis);
      const frame: IAutoMovieLoftSectionFrame = trunk.axis.at(station);
      const relative: AutoMovieVector3Tuple = V.sub(point, frame.origin);
      const across: number = V.dot(relative, frame.u);
      const breadth: number = V.dot(relative, frame.v);
      if (
        station < host.domain[0] ||
        station > host.domain[1] ||
        Math.abs(V.dot(relative, axis)) > 1e-8 ||
        Math.abs(V.dot(frame.u, axis)) > 1e-12 ||
        Math.abs(V.dot(frame.v, axis)) > 1e-12
      )
        throw new Error("arm point has no section in the straight trunk chart");
      let phase: number = Math.atan2(breadth, across);
      const radial: AutoMovieVector3Tuple = V.combine([
        [Math.cos(phase), frame.u],
        [Math.sin(phase), frame.v],
      ]);
      const transverse: AutoMovieVector3Tuple = V.cross(axis, radial);
      const radius: number = Math.hypot(across, breadth);
      let skin: AutoMovieVector3Tuple = host.point(station, phase);
      for (let iteration: number = 0; iteration < 12; ++iteration) {
        const delta: AutoMovieVector3Tuple = V.sub(skin, point);
        const alongError: number = V.dot(delta, axis);
        const transverseError: number = V.dot(delta, transverse);
        const residual: number = Math.hypot(alongError, transverseError);
        const separation: number = V.dot(delta, radial);
        if (residual <= RAY_RESIDUAL_MM && radius + separation > 0)
          return separation;

        // Solve in the two directions perpendicular to the world-space ray.
        const jet: IAutoMovieSolidSurface.IJet = host.jet(station, phase);
        const a: number = V.dot(jet.u, axis);
        const b: number = V.dot(jet.v, axis);
        const c: number = V.dot(jet.u, transverse);
        const d: number = V.dot(jet.v, transverse);
        const determinant: number = a * d - b * c;
        if (determinant === 0) break;
        const ds: number = (b * transverseError - d * alongError) / determinant;
        const dt: number = (c * alongError - a * transverseError) / determinant;
        let moved: boolean = false;
        for (let halving: number = 0; halving < 8; ++halving) {
          const share: number = 2 ** -halving;
          const y: number = station + share * ds;
          const t: number = phase + share * dt;
          if (y < host.domain[0] || y > host.domain[1]) continue;
          const next: AutoMovieVector3Tuple = host.point(y, t);
          const error: AutoMovieVector3Tuple = V.sub(next, point);
          if (
            Math.hypot(V.dot(error, axis), V.dot(error, transverse)) >=
              residual ||
            radius + V.dot(error, radial) <= 0
          )
            continue;
          [station, phase, skin] = [y, t, next];
          moved = true;
          break;
        }
        if (!moved) break;
      }
      throw new Error(
        `trunk ray at [${point.join(", ")}] did not converge on its outer branch`,
      );
    }

    const start: number = part.domain[0];
    const end: number = Math.min(part.domain[1], start + 200);
    const steps: number = Math.ceil((end - start) / 0.5);
    const stations: number[] = Array.from(
      { length: steps + 1 },
      (_: unknown, index: number): number =>
        start + ((end - start) * index) / steps,
    );
    const phases: IPhase[] = Array.from(
      { length: 72 },
      (_: unknown, index: number): IPhase => ({
        degrees: 5 * index,
        startGapMm: 0,
        endGapMm: 0,
        crossings: [],
      }),
    );
    for (const [index, station] of stations.entries()) {
      const at: ReturnType<typeof part.pointAt> = part.pointAt(station);
      for (const row of phases) {
        const phase: number = (Math.PI * row.degrees) / 180;
        const current: number = gap(at(phase));
        const inside: boolean = current >= 0;
        const wasInside: boolean = row.endGapMm >= 0;
        if (index === 0) row.startGapMm = current;
        else if (wasInside !== inside) {
          let left: number = stations[index - 1]!;
          let right: number = station;
          for (let i: number = 0; i < 32; ++i) {
            const middle: number = (left + right) / 2;
            const middleInside: boolean = gap(part.point(middle, phase)) >= 0;
            if (middleInside === wasInside) left = middle;
            else right = middle;
          }
          const stationMm: number = (left + right) / 2;
          row.crossings.push({
            stationMm,
            direction: wasInside ? "exit" : "entry",
            pointMm: part.point(stationMm, phase),
          });
        }
        row.endGapMm = current;
      }
    }
    return phases;
  }

  /** Numerical distance to the diagnostic ray, well below the model gate. */
  const RAY_RESIDUAL_MM: number = 1e-8;

  /** Record one case's two incident arms before releasing its native sources. */
  function report(
    name: string,
    sources: IAutoMovieHumanF1.IConstruction["sources"],
  ): void {
    const trunk: IAutoMovieViewPart | undefined = sources.get("trunk");
    if (trunk === undefined) throw new Error(`${name} has no trunk source`);
    for (const side of ["arm", "arm.mirror"]) {
      const arm: IAutoMovieViewPart | undefined = sources.get(side);
      if (arm === undefined) throw new Error(`${name} has no ${side} source`);
      const phases: IPhase[] = contact(trunk, arm);
      process.stdout.write(`${JSON.stringify({ name, side, phases })}\n`);
    }
  }

  /** Resolve the tissue cases with the same sources as the whole-figure tool. */
  export function main(): void {
    const original: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
    const base: IAutoMovieHumanF1.IConstruction =
      AutoMovieHumanF1.constructionFrom(original);
    const prepared: ReturnType<typeof AutoMovieHumanF1NativeLaw.prepare> =
      AutoMovieHumanF1NativeLaw.prepare(original, base.sources);
    const cases: FamilyConicBodyCases.ICase[] =
      FamilyConicBodyCases.CASES.filter(
        (row: FamilyConicBodyCases.ICase): boolean => row.kind === "tissue",
      );
    report("reference", base.sources);
    for (const row of cases) {
      const result: ReturnType<typeof FamilyConicBodyCaseResolve.resolve> =
        FamilyConicBodyCaseResolve.resolve(row, prepared.fields);
      if (!("resolved" in result))
        throw new Error(`${row.id} ${result.unresolved}`);
      const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
        result.resolved.fields,
        prepared,
      );
      report(row.id, AutoMovieHumanF1.constructionFrom(placed).sources);
    }
  }
}

FamilyConicArmscyeNativeContact.main();
