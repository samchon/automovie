import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigidTransform,
  IAutoMovieSkinTrack,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";
import * as THREE from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { ILooseParts } from "../loose-matter/ILooseParts";
import { prepareLooseParts } from "../loose-matter/prepareLooseParts";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { prepareStagedWaves } from "../staged-waves/prepareStagedWaves";
import { prepareMotionRows } from "../surface-marks/prepareMotionRows";
import { prepareStagedLayers } from "../surface-marks/prepareStagedLayers";
import { prepareStagedMarks } from "../surface-marks/prepareStagedMarks";
import { strengthOf } from "../vessel-drawing/strengthOf";
import type { IModelSkinDrawing } from "./IModelSkinDrawing";
import type { IRigOutputs } from "./IRigOutputs";
import { bindRigPlaces } from "./bindRigPlaces";
import { bindRigidGroups } from "./bindRigidGroups";
import { findNodeCarrier } from "./findNodeCarrier";
import { numberNodeLinks } from "./numberNodeLinks";
import { prepareRigOutputs } from "./prepareRigOutputs";
import { prepareSkinInvalidation } from "./prepareSkinInvalidation";
import { prepareSkinSamples } from "./prepareSkinSamples";
import { prepareStagedNodes } from "./prepareStagedNodes";
import { prepareStagedWebs } from "./prepareStagedWebs";
import { readModelSkins } from "./readModelSkins";
import { stagedLinkFrames } from "./stagedLinkFrames";

/**
 * Bind a drawn model to the rig of its body, so that each sample of a motion is
 * written by numbers.
 *
 * A link moves the node of the model with its id. One without a node of its own moves the
 * parts that it carries. A model with a rig of its own can have more links than the body:
 * those with the same id are the same, and the others follow by the rig of the model. Links that
 * were left out of the staged rig because they only follow are placed from their leaders. The
 * model has to be at rest now, and nothing of it is measured again.
 *
 * Loose parts are drawn by their points, with the paint of the part of the model that
 * has their id. Once a motion is prepared, a part that gives way shows the dents of the
 * other bodies, one that holds a fluid shows the waves that run over it, and the matter
 * that lies over a link is drawn over it.
 *
 * @param target The model. `doubles` are second nodes of links, which move as the first ones.
 *   `plain` leaves its skins as their links alone move them, for whoever reads only the links and
 *   the weights. `linksOnly` moves only the link nodes and rig places, skipping loose parts,
 *   waves, layers, light placement and driven outputs, for baking link transforms without
 *   mutating a borrowed model.
 * @param own Takes what is made here and has to be released with the model.
 */
export function bindStagedBody(
  target:
    & Pick<IAutoMovieRenderModelObject, "object" | "bones" | "rig" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets">
    & {
      readonly doubles?: ReadonlyMap<string, THREE.Object3D>;
      /** Rigid carriers when the drawing starts at the bind, before the rig rests. */
      readonly bind?: Parameters<typeof bindRigidGroups>[1];
      readonly plain?: boolean;
      readonly linksOnly?: boolean;
    },
  { rig: staged, joints = [], webs }: IAutoMovieRenderBody,
  own?: (resource: IOwnedResource) => void,
): IAutoMovieRenderBodyBinding {
  const { object }: typeof target = target;
  const whole: AutoMovieGeometryRigPoseOperations.IWholeRig =
    AutoMovieGeometryRigPoseOperations.prepareWholeRig(staged);
  const { rig }: AutoMovieGeometryRigPoseOperations.IWholeRig = whole;
  const base: string = rig.links[0]!.id;
  /** The rig of the model, which follows the staged one. Without it the staged one is drawn. */
  const drawn: AutoMovieKinematicsSkinKeys.IDrawn | null = target.rig
    ? AutoMovieKinematicsSkinKeys.follow(staged, target.rig)
    : null;
  const nodes: Map<string, THREE.Object3D[]> = new Map();
  for (const list of [target.bones, target.doubles ?? []])
    for (const [id, node] of list) {
      let group: THREE.Object3D[] | undefined = nodes.get(id);
      if (group === undefined) {
        group = [];
        nodes.set(id, group);
      }
      group.push(node);
    }
  // The parts of the root lie at their places in the model, and the object carries them.
  for (const { id, parts } of joints)
    if (!nodes.has(id) && id !== base)
      nodes.set(id, parts.flatMap((part: string): readonly THREE.Object3D[] => {
        const node: THREE.Object3D | undefined = target.parts.get(part);
        return node ? [node] : [];
      }));
  const bind: Float64Array | undefined = target.bind
    ? bindRigidGroups(object, target.bind, nodes, rig)
    : undefined;
  const root: THREE.Matrix4 = drawn
    ? matrixOf(drawn.root)
    : bind
      ? matrixOf(frameOf(bind, 0))
      : rootOf(object, nodes.get(base)?.[0]);
  const still: Float64Array = drawn?.rest.frames ?? stagedLinkFrames(
    rig,
    rigidOf(root),
    whole.values(Float64Array.from(rig.coordinates, (
      { rest }: IAutoMovieResolvedRig["coordinates"][number],
    ): number => rest)),
  );
  if (!target.linksOnly) placeLights(target, rig, still, nodes);
  const ids: readonly string[] = [...rig.links, ...(drawn?.poser.rig.links ?? [])].map(
    ({ id }: IAutoMovieResolvedRig["links"][number]): string => id,
  );
  const place: ReturnType<typeof prepareStagedNodes> = prepareStagedNodes(
    object,
    nodes,
    ids,
    drawn ? join(still, drawn.poser.rest.frames) : (bind ?? still),
  );
  if (bind) place(still, still);
  const stand: (frames: Float64Array) => void = bindRigPlaces(object, rig);
  const outputs: IRigOutputs = target.linksOnly
    ? {
        shown: new Set(),
        falls: false,
        rest: (): void => undefined,
        write: (): void => undefined,
      }
    : prepareRigOutputs(target, drawn?.poser ?? readerOf(rig), own);
  if (!target.linksOnly) outputs.rest();
  const skins: IModelSkinDrawing | null = drawn && !target.plain && !target.linksOnly
    ? readModelSkins(object)
    : null;
  const wave: ReturnType<typeof prepareStagedWaves> = target.linksOnly
    ? (): null => null
    : prepareStagedWaves(target, still, own);
  const cover: ReturnType<typeof prepareStagedLayers> = target.linksOnly
    ? (): null => null
    : prepareStagedLayers(target, rig, still, nodes, own);
  const matter: ILooseParts = target.linksOnly
    ? {
        learn: (): ILooseParts["write"] => (): void => undefined,
        write: (): void => undefined,
      }
    : prepareLooseParts(target, rig, root, own);
  const stagedWebs: ((frames: Float64Array) => void) | null = target.linksOnly
    ? null
    : prepareStagedWebs(target, rig, still, webs, own);
  const invalidate: () => void = prepareSkinInvalidation(object);
  /** Whether a write changes nothing of the model but where its nodes stand. */
  const isRigid: boolean = stagedWebs === null &&
    !rig.rig.loose?.length &&
    !target.expressionTargets?.length &&
    !target.outputs?.some(
      ({ to }): boolean => to.type === "scale" || to.type === "fill" || to.type === "stream",
    );
  let links: ReturnType<typeof numberNodeLinks> | undefined;
  function carrier(node: THREE.Object3D): string | null {
    if (!isRigid) return null;
    const link: number | null = findNodeCarrier(
      object,
      links ??= numberNodeLinks(object, nodes, ids),
      node,
    );
    // The links of the model's own rig come after those of the body and are solved from them.
    return link === null || link >= rig.links.length ? null : rig.links[link]!.id;
  }

  /** @param play Draws the skins from solved tracks. Without it they are solved for the sample. */
  function write(
    sample: IAutoMovieStagedSampleBody,
    drawLoose: ILooseParts["write"],
    second?: number,
    side?: AutoMovieCompilerSide,
    play?: () => void,
    gravity?: IAutoMovieVector3,
  ): void {
    object.visible = sample.type === "present";
    if (sample.type !== "present") return;
    const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = whole.read(
      sample,
    );
    const { frames, values }: AutoMovieGeometryRigPoseOperations.IPosedRig = posed;
    let shown: AutoMovieGeometryRigPoseOperations.IPosedRig = posed;
    if (drawn) {
      // A link that came off stands where the sample has it, so its values do not tell its place.
      const home: Float64Array = standIn(frames, drawn.root);
      shown = drawn.follow({ values, frames: home });
      place(frames, join(home, shown.frames));
    } else place(frames, frames);
    stand(frames);
    stagedWebs?.(frames);
    drawLoose(sample, second, side);
    // A skin is solved once for equal values, wherever the body is in the world.
    if (drawn && !play && skins?.solves) shown = drawn.pose(values);
    outputs.write(shown, gravity);
    if (play) play();
    else skins?.pose(shown);
    // Culling, shadows and picking follow the new pose.
    invalidate();
  }
  return {
    object,
    bare: rig.links.slice(1).filter((
      { id }: IAutoMovieResolvedRig["links"][number],
    ): boolean => !nodes.get(id)?.length).map(
      ({ id }: IAutoMovieResolvedRig["links"][number]): string => id,
    ),
    silent: listSilent(rig, drawn?.poser.rig ?? null, outputs.shown),
    carrier,
    write: (sample: IAutoMovieStagedSampleBody): void => write(sample, matter.write),
    prepare: (
      motion: IAutoMovieRenderBodyMotion,
      plan?: IAutoMovieRenderBodyBinding.ISkins,
    ): IAutoMovieRenderBodyPlayer => {
      if (outputs.falls) tellFall(object, motion.motion.gravity);
      const drawLoose: ILooseParts["write"] = matter.learn(motion.motion.bodies[motion.body]!.loose);
      const hasMarks: boolean = (rig.rig.materials ?? []).some(
        ({ pressed }): boolean => pressed !== undefined,
      );
      const hasLayers: boolean =
        motion.motion.layers?.some(
          (layer): boolean => layer.body === motion.body,
        ) === true;
      const rows: ReturnType<typeof prepareMotionRows> | undefined =
        hasMarks || hasLayers ? prepareMotionRows(motion.motion) : undefined;
      const mark: ((second: number) => void) | null = prepareStagedMarks(
        target,
        rig,
        motion,
        own,
        rows,
      );
      const swell: ((second: number) => void) | null = wave(motion.motion, motion.body);
      const lie: ((second: number, frames: Float64Array) => void) | null = cover(
        motion,
        rows,
      );
      /** The solved intervals in the order of time. */
      let taken: readonly ISolvedInterval[] = [];
      const terminal: number = motion.motion.interval.end;
      const points: Partial<Record<AutoMovieCompilerSide, Map<number, readonly IAutoMovieSkinTrack[]>>> = {};
      const player: IAutoMovieRenderBodyPlayer = {
        object,
        carrier: mark || swell || lie ? (): null => null : carrier,
        take: (
          tracks: readonly IAutoMovieSkinTrack[],
          { start, end }: IAutoMovieMotionInterval,
          side: AutoMovieCompilerSide = "right",
        ): void => {
          if (start === end) {
            (points[start === terminal ? "left" : side] ??= new Map()).set(start, tracks);
            return;
          }
          taken = [
            ...taken.filter((one: ISolvedInterval): boolean => one.end <= start || one.start >= end),
            { start, end, tracks },
          ].sort((a: ISolvedInterval, b: ISolvedInterval): number => a.start - b.start || a.end - b.end);
        },
        write: (
          sample: IAutoMovieStagedSampleBody,
          second: number,
          side: AutoMovieCompilerSide = "right",
        ): void => {
          const limit: AutoMovieCompilerSide = second === terminal ? "left" : side;
          const solved = points[limit]?.get(second) ??
            intervalAt(taken, second, limit, refused?.[limit]?.has(second));
          write(
            sample,
            drawLoose,
            second,
            side,
            solved && ((): void => skins?.play(solved, second, limit)),
            motion.motion.gravity,
          );
          mark?.(second);
          swell?.(second);
          if (sample.type === "present") lie?.(second, sample.frames);
        },
      };
      const refused = skins && plan ? prepareSkinSamples(player, motion, plan) : undefined;
      return player;
    },
  };
}

/** Leave a fault on a model that holds or pours something under a free fall that is unknown or none. */
function tellFall(
  object: THREE.Object3D,
  gravity: IAutoMovieVector3 | undefined,
): void {
  clearDrawFaults(object, "free-fall");
  if (gravity !== undefined && strengthOf(gravity) !== 0) return;
  setDrawFault(object, {
    code: "free-fall",
    category: "warning",
    message: gravity === undefined
      ? `What the model "${object.name}" holds or pours is drawn for the standard gravity along -Y, because its motion does not tell the gravity of its staging.`
      : `What the model "${object.name}" holds is drawn level to the Y axis and its streams are left out, because nothing falls in its staging.`,
  });
}

/** The skins of the body over an interval of its motion. */
interface ISolvedInterval extends Readonly<IAutoMovieMotionInterval> {
  readonly tracks: readonly IAutoMovieSkinTrack[];
}

/** A refused point can use its own side's preview. Without one draw at rest, never solve. */
function intervalAt(
  taken: readonly ISolvedInterval[],
  second: number,
  side: AutoMovieCompilerSide,
  refused: boolean = false,
): readonly IAutoMovieSkinTrack[] | undefined {
  let low: number = 0;
  let high: number = taken.length;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (taken[mid]!.end < second) low = mid + 1;
    else high = mid;
  }
  const first = taken[low];
  if (!first || first.start > second) return refused ? [] : undefined;
  const next = taken[low + 1];
  if (side === "right" && next?.start === second) return next.tracks;
  if (refused && second === (side === "left" ? first.start : first.end)) return [];
  return first.tracks;
}

/** The channels of a body that neither an output nor a coupling of the model reads. */
function listSilent(
  { coordinates }: IAutoMovieResolvedRig,
  drawn: AutoMovieGeometryRigPoseOperations.INumberedRig | null,
  shown: ReadonlySet<number>,
): readonly string[] {
  const coupled: ReadonlySet<number> = new Set(
    drawn?.couplings.flatMap(
      (
        coupling: AutoMovieGeometryRigPoseOperations.INumberedRig["couplings"][number],
      ): readonly number[] => {
        if (coupling.type === "sum")
          return [...coupling.coordinates, ...(coupling.times ?? [])];
        return "leader" in coupling ? [coupling.leader] : [];
      },
    ),
  );
  return coordinates.flatMap(
    (
      { of, motion }: IAutoMovieResolvedRig["coordinates"][number],
      number: number,
    ): readonly string[] => {
      if (motion !== "channel") return [];
      const same: number = drawn
        ? drawn.coordinates.findIndex(
            (one: IAutoMovieResolvedRig["coordinates"][number]): boolean => one.motion === "channel" && one.of === of,
          )
        : number;
      return shown.has(same) || coupled.has(same) ? [] : [of];
    },
  );
}

/** The staged rig as the outputs of a model without a rig of its own read it. */
function readerOf(
  rig: IAutoMovieResolvedRig,
): Pick<AutoMovieGeometryRigPoseOperations.IPreparedRigPoser, "rig" | "valueOf" | "numberOf"> {
  const numberOf: (name: IAutoMovieRigCoordinate) => number = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(
    rig.coordinates,
  );
  return {
    rig,
    numberOf,
    valueOf: (
      coordinate: IAutoMovieRigCoordinate,
    ): AutoMovieGeometryRigPoseOperations.IRigValueReader | null => {
      const number: number = numberOf(coordinate);
      return number < 0
        ? null
        : ({ values }: AutoMovieGeometryRigPoseOperations.IPosedRig): number => values[number]!;
    },
  };
}

/** Put each light whose link has no node of its own into the frame of that link at rest, and let it ride there. */
function placeLights(
  { object, bones, lights = [] }: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "lights">,
  { links }: IAutoMovieResolvedRig,
  still: Float64Array,
  nodes: Map<string, THREE.Object3D[]>,
): void {
  for (const { link, holder } of lights) {
    const number: number = links.findIndex(
      ({ id }: IAutoMovieResolvedRig["links"][number]): boolean => id === link,
    );
    if (link === null || number === -1 || bones.has(link)) continue;
    clearDrawFaults(holder, "light-unplaced");
    object.add(holder);
    holder.position.fromArray(still, 7 * number);
    holder.quaternion.fromArray(still, 7 * number + 3);
    if (!holder.matrixAutoUpdate) holder.updateMatrix();
    // The object itself carries what rides the root link.
    if (number) {
      let group: THREE.Object3D[] | undefined = nodes.get(link);
      if (group === undefined) {
        group = [];
        nodes.set(link, group);
      }
      group.push(holder);
    }
  }
}

/** Where the root link stands in the object of its model at rest: at its bone, or at the object itself. */
function rootOf(
  object: THREE.Object3D,
  bone: THREE.Object3D | undefined,
): THREE.Matrix4 {
  if (!bone || bone === object) return new THREE.Matrix4();
  object.updateWorldMatrix(true, true);
  return object.matrixWorld.clone().invert().multiply(bone.matrixWorld);
}

/** Move the links of a body together so that its root stands at a place. */
function standIn(
  frames: Float64Array,
  root: IAutoMovieRigidTransform,
): Float64Array {
  const inRoot: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieGeometryRigidTransform.prepareRelative(frameOf(frames, 0));
  const inPlace: typeof inRoot = AutoMovieGeometryRigidTransform.prepareCompose(
    root,
  );
  const moved: Float64Array = new Float64Array(frames.length);
  for (let link: number = 0; 7 * link < frames.length; ++link) {
    const { position, rotation }: IAutoMovieRigidTransform = inPlace(
      inRoot(frameOf(frames, link)),
    );
    moved.set(
      [
        position.x,
        position.y,
        position.z,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      ],
      7 * link,
    );
  }
  return moved;
}

function frameOf(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  return {
    position: AutoMovieGeometryRigPoseOperations.linkPlace(frames, link),
    rotation: AutoMovieGeometryRigPoseOperations.linkTurn(frames, link),
  };
}

function join(a: Float64Array, b: Float64Array): Float64Array {
  const both: Float64Array = new Float64Array(a.length + b.length);
  both.set(a);
  both.set(b, a.length);
  return both;
}

function matrixOf(
  { position, rotation }: IAutoMovieRigidTransform,
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3().copy(position),
    new THREE.Quaternion().copy(rotation),
    new THREE.Vector3(1, 1, 1),
  );
}

function rigidOf(matrix: THREE.Matrix4): IAutoMovieRigidTransform {
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  matrix.decompose(position, rotation, new THREE.Vector3());
  return { position, rotation };
}
