import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionLattice,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";
import { placementError } from "../inspection/placementError";
import { prepareIndexedSoftClothDomain } from "../soft-body-lattice/prepareIndexedSoftClothDomain";
import { prepareSoftBodyStepAt } from "../soft-body-solver/prepareSoftBodyStepAt";
import { measureSoftDomainPieces } from "../soft-body-topology/measureSoftDomainPieces";
import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
import { prepareSoftBodyBoundaryIntegration } from "./prepareSoftBodyBoundaryIntegration";

export function prepareSoftReplay(
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
): IAutoMovieResult<Soft.IReplay, IAutoMovieConstraintError, null> {
  const errors: IAutoMovieConstraintError[] = [];
  const rims: Map<string, number[]> = new Map();
  let begin: (initial: IAutoMovieSoftBodyBoundarySample) => Soft.ISoftBodyBoundaryIntegration;
  if (domain.type === "indexed-cloth") {
    const checked: ReturnType<typeof prepareIndexedSoftClothDomain> = prepareIndexedSoftClothDomain(domain);
    if (!checked.success) return checked;
    if (domain.cuffHandoff)
      errors.push(placementError("cuffHandoff", domain.id, "resolved hand and foot ownership at the transfer"));
    if (domain.rims) {
      const cycles: number[][] = measureSoftDomainPieces(domain).flatMap((piece) => piece.boundaryCycles ?? []);
      for (const [name, marker] of Object.entries(domain.rims)) {
        const matches: number[][] = cycles.filter((cycle) => cycle.includes(marker));
        if (matches.length !== 1 || !name.trim()) {
          errors.push(placementError("rims." + name, marker, "a named marker on one directed boundary"));
          continue;
        }
        const cycle: number[] = matches[0]!;
        const start: number = cycle.indexOf(marker);
        rims.set(name, cycle.slice(start).concat(cycle.slice(0, start)));
      }
    }
    begin = checked.value.prepareStepWithBoundaries();
  } else {
    const checked: ReturnType<typeof validateSoftBodyDomain> = validateSoftBodyDomain({ domain });
    if (!checked.success) return checked;
    begin = prepareSoftBodyBoundaryIntegration(domain, null, []);
  }
  if (!boundaries.length || boundaries.length - 1 > domain.solver.maxSteps)
    errors.push(placementError("boundaries", boundaries.length, "step zero through the final admitted step"));
  if (errors.length) return { success: false, value: null, errors };
  const hands: Map<string, number[]> = new Map();
  for (const { binding, particle } of domain.anchors) {
    if (binding?.kind !== "actor-bone" || (binding.bone !== "rightHand" && binding.bone !== "leftHand")) continue;
    const key: string = binding.bone + "/" + binding.actor;
    let group: number[] | undefined = hands.get(key);
    if (!group) hands.set(key, group = []);
    group.push(particle);
  }
  const frames: Float64Array[] = [];
  const forces: Map<string, Vector>[] = [new Map()];
  const observer: IAutoMovieSoftBodyObserver = {
    step(step, positions, _velocities, loads) {
      frames[step] = positions.slice();
      const total: Map<string, Vector> = new Map();
      for (const [key, particles] of hands) {
        let force: Vector = { x: 0, y: 0, z: 0 };
        for (const particle of particles) {
          const load: Vector | undefined = loads[particle];
          if (load) force = V.add(force, load);
        }
        total.set(key, force);
      }
      forces[step] = total;
    },
  };
  let index: number = 0;
  try {
    const run: Soft.ISoftBodyBoundaryIntegration = begin(boundaries[0]!);
    frames.push(Float64Array.from(run.read().positions));
    for (index = 1; index < boundaries.length; ++index) run.advance(boundaries[index]!, observer);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('soft body "' + domain.id + '"')) throw error;
    return { success: false, value: null, errors: [
      placementError("boundaries[" + index + "]", index, error.message),
    ] };
  }
  return { success: true, value: bindSoftReplay(domain, { frames, forces, rims }) };
}

export function bindSoftReplay(
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice,
  history: Soft.IHistory,
): Soft.IReplay {
  const { frames, forces, rims } = history;
  const stepAt: (seconds: number) => number = prepareSoftBodyStepAt(domain);
  function at(seconds: number): number {
    const step: number = stepAt(seconds);
    if (!(seconds >= 0 && step < frames.length)) throw new RangeError("Outside the recorded soft body.");
    return step;
  }
  return {
    history,
    positions: (seconds) => Array.from(frames[at(seconds)]!),
    rim(name, seconds) {
      const positions: Float64Array = frames[at(seconds)]!;
      return rims.get(name)?.map((i) => ({
        x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]!,
      })) ?? null;
    },
    load(performer, side, seconds) {
      const value: Vector | undefined = forces[at(seconds)]!.get(side + "Hand/" + performer);
      return value ? { ...value } : { x: 0, y: 0, z: 0 };
    },
  };
}
