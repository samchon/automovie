import { ArchetypeRegistry, type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type {
  AutoMovieAffordanceKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject, AutoMovieMotionHumanPerformance } from "@automovie/motions";

import { admitted, origin, rest, type ProfileEntityFactory } from "../profile-entities/plan";

export interface IProfileHumanPlan {
  prepare: ProfileEntityFactory;
  /**
   * Prepare the measured performance and its props for a reader of its bones;
   * a plan staged by `humanPlan` has it.
   */
  perform?: () => { film: AutoMovieMotionHumanPerformance; props: IAutoMovieMotionHumanProp[] };
  actionCount: number;
  motions: string[];
}

/** Keep prop construction and chain binding inside the profile's preparation clock. */
export function humanPlan(
  performers: SceneBuild.Performer[],
  props: IAutoMovieMotionHumanProp[] | (() => IAutoMovieMotionHumanProp[]),
): IProfileHumanPlan {
  const names: string[] = [];
  function visit(action: SceneBuild.Action): void {
    names.push(action.name);
    action.over?.forEach(visit);
  }
  for (const performer of performers) performer.actions.forEach(visit);
  const scene: IPlaygroundComposition = {
    version: 3, seed: names.join("/"), performers, mutuals: [],
  };
  function perform(): { film: AutoMovieMotionHumanPerformance; props: IAutoMovieMotionHumanProp[] } {
    const objects: IAutoMovieMotionHumanProp[] = typeof props === "function" ? props() : props;
    const film: AutoMovieMotionHumanPerformance = admitted(AutoMovieMotionHumanPerformance.prepare({
      seed: scene.seed,
      composition: admitted(PlaygroundChain.build(scene)),
      props: objects,
      performers: performers.map(({ subject, body, x, y, z, yaw, proficiency }) => ({
        subject, body: PlaygroundBodies.get(body).body, at: { x, y: y ?? 0, z }, yaw,
        proficiency: { type: "level", level: proficiency },
      })),
    }));
    return { film, props: objects };
  }
  return {
    motions: [...new Set(names)],
    actionCount: names.length,
    perform,
    prepare: () => {
      const { film, props: objects } = perform();
      const poses = performers.map(({ subject }) => film.pose(subject));
      const placements = objects.map(({ subject }) => film.prop(subject));
      const states = objects.filter((prop) => prop.affordances?.some((a) =>
        a.kind === "slider" || a.kind === "hinge")).map(({ subject }) => film.state(subject));
      const channels = [...poses, ...placements, ...states];
      return { duration: film.end, read: (time: number) => channels.map((read) => read(time)) };
    },
  };
}

/** Unrotated coordinates in metres. */
export function pose(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: origin.rotation };
}

/** A contact on a rigid SDK prop in the prop's local frame. */
export function site(
  id: string,
  kind: AutoMovieAffordanceKind,
  translation: IAutoMovieVector3 = origin.position,
): IAutoMovieAffordance {
  return { id, kind, frame: rest(translation), extent: null };
}

/** A capsule's local Y follows the grip's local X. Ends include the caps. */
function shaft(start: number, end: number, radius: number): IAutoMoviePhysicalShapeCapsule {
  return {
    id: "shaft", kind: "capsule", material: "wood", radius,
    halfLength: (end - start) / 2 - radius,
    transform: {
      position: { x: (start + end) / 2, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  };
}

/** A cylindrical hand tool with a 30 mm grip and an authored working end. */
export function held(
  subject: string,
  side: AutoMovieHumanSide,
  sites: IAutoMovieAffordance[] = [],
  holder: string = "a",
): IAutoMovieMotionHumanProp {
  const grip: IAutoMovieAffordance = {
    ...site("grip", "bar"), aperture: 0.03, symmetry: "round",
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(subject, {
    affordances: [grip, ...sites],
    shapes: () => [shaft(-0.07, 0.07, 0.015)],
  }, origin);
  return { ...prop, held: { subject: holder, side, site: grip.id } };
}

/** A round implement with its working tip at the end of the grip axis. */
export function rod(
  subject: string,
  side: AutoMovieHumanSide,
  length: number,
  diameter: number,
): IAutoMovieMotionHumanProp {
  const radius = diameter / 2;
  const tail = Math.min(0.06, length);
  const prop = AutoMovieMotionHumanObject.prop(subject, {
    affordances: [
      { ...site("grip", "bar"), aperture: diameter, symmetry: "round",
        grip: diameter < 0.015 ? "precision" : "power" },
      site("tip", "socket", { x: length, y: 0, z: 0 }),
    ],
    shapes: () => [shaft(-tail, length, radius)],
  }, origin);
  return { ...prop, held: { subject: "a", side, site: "grip" } };
}

/** Prepare the stock rig with the same published contacts as the gallery. */
export function stock(
  subject: string,
  producer: string,
  frame: IAutoMovieRigidTransform,
  params: Record<string, unknown> = {},
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(subject, ArchetypeRegistry.build(producer, params), frame);
}

export function inHand(
  subject: string,
  producer: string,
  handle: string,
  side: AutoMovieHumanSide = "right",
  params: Record<string, unknown> = {},
): IAutoMovieMotionHumanProp {
  return {
    ...stock(subject, producer, origin, params),
    held: { subject: "a", side, site: handle },
  };
}

export type HumanCases = Map<string, IProfileHumanPlan>;

/** Register each action under the exact public name the dispatcher will invoke. */
export function stage(
  cases: HumanCases,
  action: SceneBuild.Action,
  props: () => IAutoMovieMotionHumanProp[],
  entry: SceneBuild.Action[] = [],
  partners: SceneBuild.Performer[] = [],
): void {
  if (cases.has(action.name)) throw new Error("Duplicate human profile " + action.name);
  cases.set(action.name, humanPlan([
    SceneBuild.person("a", "m1", 0, 0, 0, [...entry, action]), ...partners,
  ], props));
}
