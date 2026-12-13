import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieError,
  IAutoMovieMotionEntityPlan,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Film seconds and the SDK channels requested at one instant. */
export interface IProfileEntityPlan {
  duration: number;
  read(seconds: number): unknown;
}

/** Binding and any dependent simulation run inside the worker's preparation timer. */
export type ProfileEntityFactory = () => IProfileEntityPlan | Promise<IProfileEntityPlan>;

/** Keep SDK refusals separate from structural failures in the worker. */
export class ProfileEntityRefusal extends Error {
  constructor(readonly findings: readonly IAutoMovieError[]) {
    super(findings.map(({ path, reason, fix }) => `${path}: ${reason} ${fix}`).join("\n"));
  }
}

/** An incomplete plan must never contribute a successful timing. */
export function admitted<T>(result: IAutoMovieResult<T, IAutoMovieError, unknown>): NonNullable<T> {
  if (!result.success) throw new ProfileEntityRefusal(result.errors);
  if (result.value == null) throw new Error("Missing entity plan");
  return result.value;
}

export const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Unrotated mounting point in the parent link's frame, in metres. */
export function rest(translation: IAutoMovieVector3 = origin.position): IAutoMovieTransform {
  return { translation, rotation: origin.rotation, scale: { x: 1, y: 1, z: 1 } };
}

/** Supply a fixed base for an authored kinematic rig without a stock model. */
export function rig(id: string, ...links: IAutoMovieArticulatedRig.IBone<string>[]): IAutoMovieEntity {
  return {
    id, profile: null,
    rig: { id, bones: [{ bone: "base", parent: null, rest: rest(), joint: { type: "fixed" } }, ...links] },
    bodies: [], sites: [], slots: [], effectors: [],
  };
}

/** Resolve the driven joints and their followers, including coupled links. */
export function posed(plan: IAutoMovieMotionEntityPlan, duration: number = plan.end): IProfileEntityPlan {
  const reader = AutoMovieEngineEntity.prepare(plan.entity);
  return { duration, read: (t: number) => reader.pose(plan.pose(t)).links };
}
