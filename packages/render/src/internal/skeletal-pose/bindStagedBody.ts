import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";
import * as THREE from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { ILooseParts } from "../loose-matter/ILooseParts";
import { prepareLooseParts } from "../loose-matter/prepareLooseParts";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { prepareStagedWaves } from "../staged-waves/prepareStagedWaves";
import { prepareStagedLayers } from "../surface-marks/prepareStagedLayers";
import { prepareStagedMarks } from "../surface-marks/prepareStagedMarks";
import type { IContactPoser } from "./IContactPoser";
import type { IRigOutputs } from "./IRigOutputs";
import type { IStagedSkin } from "./IStagedSkin";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";
import { bindRigPlaces } from "./bindRigPlaces";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { listContactPosers } from "./listContactPosers";
import { prepareRigOutputs } from "./prepareRigOutputs";
import { prepareStagedNodes } from "./prepareStagedNodes";
import { prepareStagedSkin } from "./prepareStagedSkin";
import { stagedLinkFrames } from "./stagedLinkFrames";

/**
 * Bind a drawn model to the rig of its body, so that each sample of a motion is
 * written by numbers.
 *
 * A link moves the node of the model with its id. One without a node of its own moves the
 * parts that it carries. A model with a rig of its own can have more links than the body:
 * those with the same id are the same, and the others follow by the rig of the model. The
 * model has to be at rest now, and nothing of it is measured again.
 *
 * Loose parts are drawn by their points, with the paint of the part of the model that
 * has their id. Once a motion is prepared, a part that gives way shows the dents of the
 * other bodies, one that holds a fluid shows the waves that run over it, and the matter
 * that lies over a link is drawn over it.
 *
 * @param target The model. `doubles` are second nodes of links, which move as the first ones.
 * @param own Takes what is made here and has to be released with the model.
 */
export function bindStagedBody(
  target:
    & Pick<IAutoMovieRenderModelObject, "object" | "bones" | "rig" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets">
    & { readonly doubles?: ReadonlyMap<string, THREE.Object3D> },
  { rig, joints = [] }: IAutoMovieRenderBody,
  own?: (resource: IOwnedResource) => void,
): IAutoMovieRenderBodyBinding {
  const { object } = target;
  const base: string = rig.links[0]!.id;
  /** The rig of the model, which follows the staged one. Without it the staged one is drawn. */
  const drawn: AutoMovieKinematicsSkinKeys.IDrawn | null = target.rig
    ? AutoMovieKinematicsSkinKeys.follow(rig, target.rig)
    : null;
  const nodes: Map<string, readonly THREE.Object3D[]> = new Map();
  for (const list of [target.bones, target.doubles ?? []])
    for (const [id, node] of list) nodes.set(id, [...(nodes.get(id) ?? []), node]);
  // The parts of the root lie at their places in the model, and the object carries them.
  for (const { id, parts } of joints)
    if (!nodes.has(id) && id !== base)
      nodes.set(id, parts.flatMap((part): readonly THREE.Object3D[] => {
        const node: THREE.Object3D | undefined = target.parts.get(part);
        return node ? [node] : [];
      }));
  const root: THREE.Matrix4 = drawn
    ? matrixOf(drawn.root)
    : rootOf(object, nodes.get(base)?.[0]);
  const still: Float64Array = drawn?.rest.frames ?? stagedLinkFrames(rig, rigidOf(root));
  placeLights(target, rig, still, nodes);
  const place: ReturnType<typeof prepareStagedNodes> = prepareStagedNodes(
    object,
    nodes,
    [...rig.links, ...(drawn?.poser.rig.links ?? [])].map(({ id }): string => id),
    drawn ? join(still, drawn.poser.rest.frames) : still,
  );
  const stand: (frames: Float64Array) => void = bindRigPlaces(object, rig);
  const outputs: IRigOutputs = prepareRigOutputs(target, drawn?.poser ?? readerOf(rig), own);
  outputs.rest();
  clearDrawFaults(object, "skin-between-keys");
  const contacts: readonly IContactPoser[] = drawn ? listContactPosers(object) : [];
  const skin: IStagedSkin | null = drawn && contacts.length
    ? prepareStagedSkin({
        contacts, rig, drawn, outputs,
        stated: target.outputs ?? [],
        tell: (second, times): void => setDrawFault(object, {
          code: "skin-between-keys",
          message: `At ${second.toFixed(3)} s the skin of "${object.name}" is drawn ${times.toFixed(1)} times as far from its solved surface as it may be.`,
        }),
      })
    : null;
  const wave: ReturnType<typeof prepareStagedWaves> = prepareStagedWaves(target, still, own);
  const cover: ReturnType<typeof prepareStagedLayers> = prepareStagedLayers(target, rig, still, nodes, own);
  const matter: ILooseParts = prepareLooseParts(target, rig, root, own);

  function write(
    sample: IAutoMovieStagedSampleBody,
    draw: (bones: readonly IAutoMovieResolvedBone[]) => void,
  ): void {
    object.visible = sample.type === "present";
    if (sample.type !== "present") return;
    const { frames, values } = sample;
    let shown: AutoMovieGeometryRigPoseOperations.IPosedRig = sample;
    if (drawn) {
      // A link that came off stands where the sample has it, so its values do not tell its place.
      const home: Float64Array = standIn(frames, drawn.root);
      shown = drawn.follow({ values, frames: home });
      place(frames, join(home, shown.frames));
    } else place(frames, frames);
    stand(frames);
    matter.write(sample);
    if (drawn && skin) {
      // A skin is solved once for equal values, wherever the body is in the world.
      const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = drawn.pose(values);
      outputs.write(posed);
      draw(AutoMovieGeometryRigPoseOperations.linkBones(drawn.poser.rig, posed.frames));
    } else outputs.write(shown);
    // Culling, shadows and picking follow the new pose.
    invalidateSkinnedPose(object);
  }
  return {
    object,
    bare: rig.links.slice(1).filter(({ id }): boolean => !nodes.get(id)?.length).map(
      ({ id }): string => id,
    ),
    silent: listSilent(rig, drawn?.poser.rig ?? null, outputs.shown),

    write: (sample): void => write(sample, (bones): void => skin?.draw(bones)),
    prepare: (motion, workers): IAutoMovieRenderBodyPlayer => {
      matter.learn(motion.motion.bodies[motion.body]!.loose);
      const mark: ((second: number) => void) | null = prepareStagedMarks(target, rig, motion, own);
      const swell: ((second: number) => void) | null = wave(motion.motion, motion.body);
      const lie: ((second: number, frames: Float64Array) => void) | null = cover(motion);
      function redraw(sample: IAutoMovieStagedSampleBody, second: number): void {
        mark?.(second);
        swell?.(second);
        if (sample.type === "present") lie?.(second, sample.frames);
      }
      if (!skin) return {
        object, done: Promise.resolve(), ready: (): Promise<void> => Promise.resolve(), stop: (): void => undefined,
        write: (sample, second): void => {
          write(sample, (): void => undefined);
          redraw(sample, second);
        },
      };
      const player: IStagedSkinPlayer = skin.prepare(motion, workers);
      const { done, ready, stop }: IStagedSkinPlayer = player;
      return { object, done, ready, stop, write: (sample, second, side): void => {
        write(sample, (bones): void => player.draw(bones, second, side));
        redraw(sample, second);
      } };
    },
  };
}

/** The channels of a body that neither an output nor a coupling of the model reads. */
function listSilent(
  { coordinates }: IAutoMovieResolvedRig,
  drawn: AutoMovieGeometryRigPoseOperations.INumberedRig | null,
  shown: ReadonlySet<number>,
): readonly string[] {
  const coupled: ReadonlySet<number> = new Set(
    drawn?.couplings.flatMap((coupling): readonly number[] => {
      if (coupling.type === "sum") return [...coupling.coordinates, ...(coupling.times ?? [])];
      return "leader" in coupling ? [coupling.leader] : [];
    }),
  );
  return coordinates.flatMap(({ of, motion }, number): readonly string[] => {
    if (motion !== "channel") return [];
    const same: number = drawn
      ? drawn.coordinates.findIndex((one): boolean => one.motion === "channel" && one.of === of)
      : number;
    return shown.has(same) || coupled.has(same) ? [] : [of];
  });
}

/** The staged rig as the outputs of a model without a rig of its own read it. */
function readerOf(
  rig: IAutoMovieResolvedRig,
): Pick<AutoMovieGeometryRigPoseOperations.IRigPoser, "rig" | "valueOf"> {
  return {
    rig,
    valueOf: (coordinate) => {
      const number: number = AutoMovieGeometryRigPoseOperations.findRigNumber(rig.coordinates, coordinate);
      return number < 0 ? null : ({ values }): number => values[number]!;
    },
  };
}

/** Put each light whose link has no node of its own into the frame of that link at rest, and let it ride there. */
function placeLights(
  { object, bones, lights = [] }: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "lights">,
  { links }: IAutoMovieResolvedRig,
  still: Float64Array,
  nodes: Map<string, readonly THREE.Object3D[]>,
): void {
  for (const { link, holder } of lights) {
    const number: number = links.findIndex(({ id }): boolean => id === link);
    if (link === null || number === -1 || bones.has(link)) continue;
    clearDrawFaults(holder, "light-unplaced");
    object.add(holder);
    holder.position.fromArray(still, 7 * number);
    holder.quaternion.fromArray(still, 7 * number + 3);
    if (!holder.matrixAutoUpdate) holder.updateMatrix();
    // The object itself carries what rides the root link.
    if (number) nodes.set(link, [...(nodes.get(link) ?? []), holder]);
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
function standIn(frames: Float64Array, root: IAutoMovieRigidTransform): Float64Array {
  const inRoot: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieGeometryRigidTransform.prepareRelative(frameOf(frames, 0));
  const inPlace: typeof inRoot = AutoMovieGeometryRigidTransform.prepareCompose(root);
  const moved: Float64Array = new Float64Array(frames.length);
  for (let link: number = 0; 7 * link < frames.length; ++link) {
    const { position, rotation }: IAutoMovieRigidTransform = inPlace(inRoot(frameOf(frames, link)));
    moved.set([position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w], 7 * link);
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

function matrixOf({ position, rotation }: IAutoMovieRigidTransform): THREE.Matrix4 {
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
