import type { AutoMovieCompiler } from "@automovie/compiler";
import { describePlaygroundFinding } from "@automovie/gallery";
import { createProfileCompiler } from "../profileCompiler";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieError,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSuppliedModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Film seconds and the SDK channels requested at one instant. */
export interface IProfileEntityPlan {
  duration: number;
  read(seconds: number): unknown;
}

/** Binding and any dependent simulation run inside the preparation timer. */
export type ProfileEntityFactory = () => IProfileEntityPlan | Promise<IProfileEntityPlan>;

/** Keep SDK refusals separate from structural failures during measurement. */
export class ProfileEntityRefusal extends Error {
  constructor(readonly findings: readonly IAutoMovieError[]) {
    super(findings.map(describePlaygroundFinding).join("\n"));
  }
}

/** An incomplete plan must never contribute a successful timing. */
export function admitted<T>(result: IAutoMovieResult<T, IAutoMovieError, unknown>): NonNullable<T> {
  if (!result.success) throw new ProfileEntityRefusal(result.errors);
  if (result.value === null || result.value === undefined) throw new Error("Missing entity plan");
  return result.value;
}

export const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Source location attached to synthetic profile declarations. */
export const profileEntityLocation: IAutoMovieCompilerLocation = {
  file: "website/src/motions/profile/entities/plan.ts",
  line: 1,
  column: 1,
};

/** Unrotated mounting point in the parent link's frame, in metres. */
export function rest(translation: IAutoMovieVector3 = origin.position): IAutoMovieTransform {
  return { translation, rotation: origin.rotation, scale: { x: 1, y: 1, z: 1 } };
}

/** Supply a fixed base for an authored kinematic rig without a stock model. */
export function suppliedRig(
  id: string,
  ...links: IAutoMovieArticulatedRig.IBone<string>[]
): IAutoMovieSuppliedModel {
  return {
    type: "supplied-model",
    id,
    location: profileEntityLocation,
    source: {
      type: "rig",
      entity: {
        profile: null,
        rig: {
          id,
          bones: [
            { bone: "base", parent: null, rest: rest(), joint: { type: "fixed" } },
            ...links,
          ],
        },
        bodies: [],
        sites: [],
        slots: [],
        effectors: [],
      },
    },
  };
}

/** Reference a submitted model or supplied rig inside a movement declaration. */
export function modelRef<Target extends "model" | "supplied-model">(
  id: string,
  target: Target,
): IAutoMovieCompilerReference<Target> {
  return { type: "reference", target, id, location: profileEntityLocation };
}

const MOVEMENT_PROGRAM: IAutoMovieMotionDefinition = {
  type: "program",
  id: "profile-movement",
  location: profileEntityLocation,
  parameters: [{ type: "movement", name: "movement" }],
  commands: [
    {
      type: "solve",
      id: "move",
      source: "move",
      location: profileEntityLocation,
      law: { type: "movement", movement: "movement" },
    },
  ],
  outputs: ["move"],
};

/** Compile a declared movement and its root declarations through the compiler SDK. */
export function compileMovement(
  movement: IAutoMovieMotionMovement,
  roots: readonly IAutoMovieDeclaration[] = [],
  performance?: IAutoMovieMotionPerformance,
): IAutoMovieMotionMoved {
  const compiler: AutoMovieCompiler = createProfileCompiler();
  try {
    if (roots.length > 0) admitted(compiler.replace(roots));
    const program = admitted(compiler.motion.author.program(MOVEMENT_PROGRAM));
    const outputs: readonly IAutoMovieMotionOutput[] = admitted(
      program.bind(
        [{ type: "movement", name: "movement", value: movement }],
        performance === undefined ? undefined : { performance },
      ),
    );
    const outcome: IAutoMovieMotionOutput | undefined = outputs[0];
    if (outcome?.type !== "movement")
      throw new Error("The movement program returned no movement output");
    if (!outcome.value.success && performance !== undefined)
      admitted(compiler.motion.author.prepare(performance));
    return admitted(outcome.value);
  } finally {
    compiler.close();
  }
}

/** Resolve the driven joints and their followers, including coupled links. */
export function posed(
  movement: IAutoMovieMotionMovement,
  roots: readonly IAutoMovieDeclaration[] = [],
  duration?: number,
): IProfileEntityPlan {
  const moved: IAutoMovieMotionMoved = compileMovement(movement, roots);
  const body: IAutoMovieMotionMoved.IBody | undefined = moved.bodies.at(-1);
  if (body === undefined) throw new Error("Movement produced no body");
  const links: readonly string[] =
    body.entity?.rig.bones.map(({ bone }) => bone) ?? [];
  return {
    duration: duration ?? body.end,
    read: (t: number) => {
      const { root, travels } = body.pose(t);
      return { root, travels, links: Object.fromEntries(links.map((id) => [id, body.frame("link", id, t)])) };
    },
  };
}
