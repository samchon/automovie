import { createProfileCompiler } from "../profileCompiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type {
  AutoMovieAffordanceKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieDeclaration,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import {
  admitted,
  origin,
  profileEntityLocation,
  rest,
  type ProfileEntityFactory,
} from "../entities/plan";

export interface IProfileHumanPlan {
  prepare: ProfileEntityFactory;
  /**
   * Prepare the measured performance and its props for a reader of its bones;
   * a plan staged by `humanPlan` has it.
   */
  perform?: () => {
    film: IAutoMoviePerformanceReader;
    source: IAutoMovieMotionPerformance;
    roots: readonly IAutoMovieDeclaration[];
    props: IAutoMovieMotionPerformance.IProp[];
  };
  actionCount: number;
  motions: string[];
}

export interface IRigPropLink {
  readonly id: string;
  readonly axis: IAutoMovieVector3;
  readonly travel: number;
  readonly start?: number;
  readonly shapes?: readonly IAutoMoviePhysicalShape[];
}

/** Every action of these performers by name, with those played over another. */
function actionNames(performers: readonly SceneBuild.Performer[]): string[] {
  const names: string[] = [];
  function visit(action: SceneBuild.Action): void {
    names.push(action.name);
    action.over?.forEach(visit);
  }
  for (const performer of performers) performer.actions.forEach(visit);
  return names;
}

/**
 * The performance that these performers and props ask for, with every action
 * bound as the gallery binds it. A performer without actions stands.
 */
export function humanSource(
  id: string,
  performers: readonly SceneBuild.Performer[],
  props: readonly IAutoMovieMotionPerformance.IProp[] = [],
): IAutoMovieMotionPerformance {
  const seed: string = actionNames(performers).join("/");
  const chains = admitted(PlaygroundChain.build(
    { version: 3, seed, performers: [...performers], mutuals: [] }, undefined, true,
  ));
  return {
    type: "performance",
    id,
    location: profileEntityLocation,
    props: [...props],
    performers: performers.map(({ subject, body, x, y, z, yaw, proficiency }) => ({
      id: subject,
      location: profileEntityLocation,
      seed,
      source: {
        type: "spawn",
        subject: PlaygroundBodies.source(body, subject),
        frame: {
          position: { x, y: y ?? 0, z },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
        },
      },
      profile: { proficiency: { type: "level", level: proficiency } },
      actions: chains.get(subject)?.actions ?? [],
    })),
  };
}

/** Where named sites and joints of one performer are, by name, and the film second of it. */
export interface IPerformerFrames {
  second: number;
  frames: Readonly<Record<string, IAutoMovieTransform>>;
}

/** Read a performer's sites and joints where their actions start or end. */
export function performerFrames(
  performer: SceneBuild.Performer,
  sites: readonly string[],
  joints: readonly string[] = [],
  at: "start" | "end" = "start",
): IPerformerFrames {
  const compiler = createProfileCompiler();
  try {
    const film: IAutoMoviePerformanceReader = admitted(compiler.motion.author.prepare(
      humanSource("profile-human-frames", [performer]),
      { frames: [
        ...sites.map((name): IAutoMoviePerformanceReader.IFrameRequest => ({
          performer: performer.subject, type: "site", path: [name],
        })),
        ...joints.map((name): IAutoMoviePerformanceReader.IFrameRequest => ({
          performer: performer.subject, type: "joint", path: [name],
        })),
      ] },
    ));
    const second: number = at === "start" ? 0 : film.interval.end;
    const { frames } = admitted(film.read({ filmSecond: second })).performers[0]!;
    return { second, frames: Object.fromEntries(frames.map(({ path, world }) => [path[0], world])) };
  } finally {
    compiler.close();
  }
}

/** Keep prop construction and chain binding inside the profile's preparation clock. */
export function humanPlan(
  performers: SceneBuild.Performer[],
  props: IAutoMovieMotionPerformance.IProp[] | (() => IAutoMovieMotionPerformance.IProp[]),
): IProfileHumanPlan {
  const names: string[] = actionNames(performers);
  const id: string = `profile-human-${names.join("/")}`;
  function prepareWithJoints(): {
    film: IAutoMoviePerformanceReader;
    source: IAutoMovieMotionPerformance;
    roots: readonly IAutoMovieDeclaration[];
    props: IAutoMovieMotionPerformance.IProp[];
    articulated: string[];
  } {
    const objects: IAutoMovieMotionPerformance.IProp[] = typeof props === "function" ? props() : props;
    const source: IAutoMovieMotionPerformance = humanSource(id, performers, objects);
    const compiler = createProfileCompiler();
    try {
      const film: IAutoMoviePerformanceReader = admitted(compiler.motion.author.prepare(source, {
        keypoints: performers.map(({ subject }) => subject),
      }));
      const articulated: string[] = [];
      for (const object of objects) {
        if (!object.subject || object.subject.type === "reference" ||
            object.subject.type === "human" ||
            object.subject.type === "dressing")
          continue;
        const joints = compiler.model.product(object.subject, { type: "joints" });
        if (joints.success && joints.value.some((joint) => joint.kind === "slider" || joint.kind === "hinge"))
          articulated.push(object.id);
      }
      return { film, source, roots: [], props: objects, articulated };
    } finally {
      compiler.close();
    }
  }
  function perform(): {
    film: IAutoMoviePerformanceReader;
    source: IAutoMovieMotionPerformance;
    roots: readonly IAutoMovieDeclaration[];
    props: IAutoMovieMotionPerformance.IProp[];
  } {
    const { film, source, roots, props: objects } = prepareWithJoints();
    return { film, source, roots, props: objects };
  }
  return {
    motions: [...new Set(names)],
    actionCount: names.length,
    perform,
    prepare: () => {
      const { film, props: objects, articulated } = prepareWithJoints();
      const poses = performers.map(({ subject }) => (time: number) => {
        const sample = admitted(film.read({ filmSecond: time }));
        return sample.performers.find(({ id }) => id === subject)!;
      });
      const placements = objects.map(({ id }) => (time: number) =>
        admitted(film.prop(id, { filmSecond: time })));
      const states = articulated.map((id) => (time: number) =>
        admitted(film.propPose(id, { filmSecond: time })).travels);
      const channels = [...poses, ...placements, ...states];
      return { duration: film.interval.end, read: (time: number) => channels.map((read) => read(time)) };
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
export function shaft(start: number, end: number, radius: number): IAutoMoviePhysicalShapeCapsule {
  return {
    id: "shaft", kind: "capsule", material: "wood", radius,
    halfLength: (end - start) / 2 - radius,
    transform: {
      position: { x: (start + end) / 2, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  };
}

/**
 * Stage a synthetic rig prop backed by an inline supplied-model declaration.
 *
 * @todo Waits for `motions` to publish the cases it plays its actions with, which
 *   hold a real model for each prop. Then the stagings of this folder and this
 *   rig go. The things without an archetype until then are a hoe, a brick, a
 *   cordless drill, a screw jar and its cap, an inhaler, a dart and its board, a
 *   separating zipper and a carried plank.
 */
export function rigProp(
  id: string,
  frame: IAutoMovieRigidTransform,
  affordances: readonly IAutoMovieAffordance[],
  shapes: readonly IAutoMoviePhysicalShape[] = [],
  options: Partial<Pick<IAutoMovieMotionPerformance.IProp, "held" | "worn" | "fixed" | "points">> & {
    readonly links?: readonly IRigPropLink[];
  } = {},
): IAutoMovieMotionPerformance.IProp {
  const { links = [], points = {}, held: heldBy, worn, fixed } = options;
  const identity = AutoMovieGeometryTransform.identity();
  const travels = Object.fromEntries(
    links.filter((link): link is IRigPropLink & { start: number } => link.start !== undefined)
      .map((link) => [link.id, link.start]),
  );
  const prop: IAutoMovieMotionPerformance.IProp = {
    id,
    location: profileEntityLocation,
    frame,
    points,
    ...(heldBy === undefined ? {} : { held: heldBy }),
    ...(worn === undefined ? {} : { worn }),
    ...(fixed === undefined ? {} : { fixed }),
    ...(Object.keys(travels).length === 0 ? {} : { travels }),
    subject: {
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
              { bone: id, parent: null, rest: identity, joint: { type: "fixed" } },
              ...links.map(({ id: bone, axis, travel }) => ({
                bone,
                parent: id,
                rest: identity,
                joint: {
                  type: "prismatic" as const,
                  axis,
                  limit: { type: "range" as const, min: 0, max: travel },
                },
              })),
            ],
          },
          bodies: [
            ...(shapes.length === 0 ? [] : [{ link: id, body: null, shapes: [...shapes], parts: [] }]),
            ...links.flatMap((link) =>
              link.shapes?.length ? [{ link: link.id, body: null, shapes: [...link.shapes], parts: [] }] : []),
          ],
          sites: affordances.map((affordance) => ({
            id: affordance.id,
            link: affordance.rides ?? id,
            affordance,
          })),
          slots: [],
          effectors: [],
        },
      },
    },
  };
  return prop;
}

/** A cylindrical hand tool with a 30 mm grip and an authored working end. */
export function held(
  subject: string,
  side: AutoMovieHumanSide,
  sites: IAutoMovieAffordance[] = [],
  holder: string = "a",
  links: readonly IRigPropLink[] = [],
): IAutoMovieMotionPerformance.IProp {
  const grip: IAutoMovieAffordance = {
    ...site("grip", "bar"), aperture: 0.03, symmetry: "round",
  };
  return rigProp(subject, origin, [grip, ...sites], [shaft(-0.07, 0.07, 0.015)], {
    held: { subject: holder, side, site: grip.id },
    links,
  });
}

/** Read one named body measure for a playground body through the compiler. */
export function bodyMeasure(bodyId: string, name: keyof IAutoMovieBodyMeasure): number {
  const compiler = createProfileCompiler();
  try {
    return admitted(compiler.model.product(PlaygroundBodies.source(bodyId, bodyId), {
      type: "bodyMeasure",
      name,
    }));
  } finally {
    compiler.close();
  }
}

/** Prepare the stock rig with the same published contacts as the gallery. */
export function stock(
  subject: string,
  producer: string,
  frame: IAutoMovieRigidTransform,
  params: Record<string, unknown> = {},
): IAutoMovieMotionPerformance.IProp {
  const declaration = ArchetypeRegistry.declare(producer, params);
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: profileEntityLocation,
    subject: declaration,
    frame,
  });
}

/** A stock prop on its place, and where its sites are then. */
export interface IPlacedStock {
  readonly prop: IAutoMovieMotionPerformance.IProp;

  /** A site's world frame. */
  frame(site: string): IAutoMovieRigidTransform;

  /** A step of the world, metres, read in a site's frame. */
  within(site: string, step: IAutoMovieVector3): IAutoMovieVector3;
}

/** Stand a stock prop so that its root, or one of its sites, is at a world frame. */
export function placedStock(
  subject: string,
  producer: string,
  params: Record<string, unknown>,
  at: IAutoMovieRigidTransform,
  anchor?: string,
): IPlacedStock {
  const model: ArchetypeRegistry.Model = ArchetypeRegistry.build(producer, params);
  function local(name: string): IAutoMovieRigidTransform {
    const { translation, rotation }: IAutoMovieTransform = model.affordance(name).frame;
    return { position: translation, rotation };
  }
  const root: IAutoMovieRigidTransform =
    anchor === undefined ? at : AutoMovieGeometryRigidTransform.prepareParent(local(anchor))(at);
  function frame(name: string): IAutoMovieRigidTransform {
    return AutoMovieGeometryRigidTransform.prepareCompose(root)(local(name));
  }
  return {
    prop: AutoMovieMotionHumanObject.prop({
      id: subject, location: profileEntityLocation, subject: model.declaration, frame: root,
    }),
    frame,
    within: (name, step) => AutoMovieGeometryRigidTransform.prepareLocalDirection(frame(name))(step),
  };
}

export function inHand(
  subject: string,
  producer: string,
  handle: string,
  side: AutoMovieHumanSide = "right",
  params: Record<string, unknown> = {},
): IAutoMovieMotionPerformance.IProp {
  return {
    ...stock(subject, producer, origin, params),
    held: { subject: "a", side, site: handle },
  };
}

export type HumanCases = Map<string, IProfileHumanPlan>;

/**
 * Register a plan that reads its marks from built models. They are built inside
 * the preparation clock, so the motions and their count are stated beside it.
 */
export function stageRead(
  cases: HumanCases,
  name: string,
  { motions, actionCount }: Pick<IProfileHumanPlan, "motions" | "actionCount">,
  plan: () => IProfileHumanPlan,
): void {
  if (cases.has(name)) throw new Error("Duplicate human profile " + name);
  cases.set(name, {
    motions, actionCount,
    prepare: () => plan().prepare(),
    perform: () => plan().perform!(),
  });
}

/** Register each action under the exact public name the dispatcher will invoke. */
export function stage(
  cases: HumanCases,
  action: SceneBuild.Action,
  props: () => IAutoMovieMotionPerformance.IProp[],
  entry: SceneBuild.Action[] = [],
  partners: SceneBuild.Performer[] = [],
): void {
  if (cases.has(action.name)) throw new Error("Duplicate human profile " + action.name);
  cases.set(action.name, humanPlan([
    SceneBuild.person("a", "m1", 0, 0, 0, [...entry, action]), ...partners,
  ], props));
}
