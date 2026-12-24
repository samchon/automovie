import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  IAutoMovieExpressionJoint,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedRig,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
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
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoser } from "./IContactPoser";
import type { IStagedHelpers } from "./IStagedHelpers";
import type { IStagedOutputs } from "./IStagedOutputs";
import type { IStagedPose } from "./IStagedPose";
import type { IStagedSkin } from "./IStagedSkin";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";
import { bindRigPlaces } from "./bindRigPlaces";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { prepareStagedCarrier } from "./prepareStagedCarrier";
import { prepareStagedHelperNodes } from "./prepareStagedHelperNodes";
import { prepareStagedHelpers } from "./prepareStagedHelpers";
import { prepareStagedNodes } from "./prepareStagedNodes";
import { prepareStagedOutputs } from "./prepareStagedOutputs";
import { prepareStagedPose } from "./prepareStagedPose";
import { prepareStagedRolls } from "./prepareStagedRolls";
import { prepareStagedSkin } from "./prepareStagedSkin";
import { stagedLinkFrames } from "./stagedLinkFrames";

/**
 * Bind a drawn model to the rig of its body, so that each sample of a motion is
 * written by numbers.
 *
 * A joint of a skeleton and a helper are the node of the link with their id. A joint
 * without a node of its own moves the parts that it carries. A helper that no link
 * carries is moved by the channels of the model and by the bones that it follows. The
 * model has to be at rest now, and nothing of it is measured again. A skin with contacts
 * or correctives, or channels that move helpers, without the skeleton is drawn without
 * them and says so by a fault.
 * Loose parts are drawn by their points, with the paint of the part of the model that
 * has their id. Once a motion is prepared, a part that gives way shows the dents of the
 * other bodies, one that holds a fluid shows the waves that run over it, and the matter
 * that lies over a link is drawn over it.
 *
 * @param own Takes what is made here and has to be released with the model.
 */
export function bindStagedBody(
  target: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "helpers" | "rollHelpers" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets" | "expressionJoints">,
  { rig, joints = [], rests = {}, skeleton }: IAutoMovieRenderBody,
  own?: (resource: IOwnedResource) => void,
): IAutoMovieRenderBodyBinding {
  const nodes: Map<string, readonly THREE.Object3D[]> = new Map();
  for (const list of [target.bones, target.helpers ?? []])
    for (
    const [id, node] of
    list
  )
    nodes.set(id, [...(nodes.get(id) ?? []), node]);
  // The parts of the root lie at their places in the model, and the object carries them.
  for (const { id, parts } of joints) if (
    !nodes.has(id) &&
    id !== rig.links[0]!.id
  )
    nodes.set(id, parts.flatMap((part): readonly THREE.Object3D[] => {
      const node: THREE.Object3D | undefined = target.parts.get(part);
      return node ? [node] : [];
    }));
  const root: THREE.Matrix4 = rootOf(
    target.object,
    nodes.get(rig.links[0]!.id)?.[0],
  );
  placeLights(target, rig, root, nodes);
  const place: ReturnType<typeof prepareStagedNodes> = prepareStagedNodes(
    target.object,
    nodes,
    rig,
  );
  const stand: (frames: Float64Array) => void = bindRigPlaces(target.object, rig);
  const roll: () => void = prepareStagedRolls(target);
  const outputs: IStagedOutputs = prepareStagedOutputs(
    target,
    rig,
    joints,
    rests,
    own,
  );
  const motions: readonly IAutoMovieExpressionJoint[] = target.expressionJoints ?? [];
  const helped: IStagedHelpers | null = skeleton
    ? prepareStagedHelpers({ rig, skeleton, joints, rests, motions })
    : null;
  const contacts: readonly IContactPoser[] = contactsOf();
  const rest: readonly IAutoMovieResolvedBone[] = !skeleton || !(contacts.length || helped)
    ? []
    : contacts[0]?.source().rest ??
      AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton)({ skeleton: skeleton.id, root: null, joints: [] });
  const linkOf: (bone: string) => number = skeleton
    ? prepareStagedCarrier(rig, skeleton)
    : (): number => 0;
  /** The pose that the skin and the helpers read, or `null` when nothing reads one. */
  const poseOf: ((values: Float64Array) => IStagedPose) | null = skeleton && rest.length
    ? prepareStagedPose({ rig, skeleton, linkOf, joints, rests, rest, helped })
    : null;
  const help: ((posed: IStagedPose) => void) | null = skeleton && helped
    ? prepareStagedHelperNodes(target.helpers ?? new Map(), skeleton, rest, helped.loose)
    : null;
  const skin: IStagedSkin | null = skinOf();
  const wave: ReturnType<typeof prepareStagedWaves> = prepareStagedWaves(target, rig, root, own);
  const cover: ReturnType<typeof prepareStagedLayers> = prepareStagedLayers(target, rig, root, nodes, own);
  const matter: ILooseParts = prepareLooseParts(
    target,
    rig,
    root,
    own,
  );

  function contactsOf(): readonly IContactPoser[] {
    const found: IContactPoser[] = [];
    target.object.traverse((node: IContactMesh): void => {
      const contact: IContactPoser | undefined = node[CONTACT_BINDING]?.();
      if (contact) found.push(contact);
    });
    return found;
  }
  function skinOf(): IStagedSkin | null {
    for (const code of ["skeleton-missing", "skin-between-keys"])
      clearDrawFaults(target.object, code);
    if (!skeleton && (contacts.length || motions.length))
      setDrawFault(target.object, {
        code: "skeleton-missing",
        message: `The skin of "${target.object.name}" is drawn without its contacts, its correctives and what channels move of its helpers, because its body came without the skeleton that they need.`,
      });
    if (!contacts.length || !poseOf) return null;
    return prepareStagedSkin({
      contacts, rig, outputs, linkOf, poseOf,
      helping: helped?.coordinates ?? new Set(),
      tell: (second, times): void => setDrawFault(target.object, {
        code: "skin-between-keys",
        message: `At ${second.toFixed(3)} s the skin of "${target.object.name}" is drawn ${times.toFixed(1)} times as far from its solved surface as it may be.`,
      }),
    });
  }
  function write(
    sample: IAutoMovieStagedSampleBody,
    draw: (posed: IStagedPose) => void,
  ): void {
    target.object.visible = sample.type === "present";
    if (sample.type !== "present") return;
    place(sample.frames);
    stand(sample.frames);
    roll();
    const posed: IStagedPose | null = poseOf?.(sample.values) ?? null;
    if (posed) help?.(posed);
    matter.write(sample);
    outputs.write(sample);
    if (posed) draw(posed);
    // Culling, shadows and picking follow the new pose.
    invalidateSkinnedPose(target.object);
  }
  const { object }: { readonly object: THREE.Object3D } = target;
  return {
    object,
    bare: rig.links.slice(1).filter(({ id }): boolean => !nodes.get(id)?.length).map((
      { id },
    ): string => id),
    silent: outputs.silent.filter((id): boolean => !helped?.channels.has(id)),

    write: (sample): void => write(sample, (posed): void => skin?.draw(posed)),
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
        write(sample, (posed): void => player.draw(posed, second, side));
        redraw(sample, second);
      } };
    },
  };
}

/** Put each light of a model into the frame of its link at rest, and let it ride that link. */
function placeLights(
  { object, lights = [] }: Pick<IAutoMovieRenderModelObject, "object" | "lights">,
  rig: IAutoMovieResolvedRig,
  root: THREE.Matrix4,
  nodes: Map<string, readonly THREE.Object3D[]>,
): void {
  if (!lights.some(({ link }): boolean => link !== null)) return;
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  root.decompose(position, rotation, new THREE.Vector3());
  const frames: Float64Array = stagedLinkFrames(rig, { position, rotation });
  for (const { link, holder } of lights) {
    const number: number = rig.links.findIndex(({ id }): boolean => id === link);
    if (link === null || number === -1) continue;
    clearDrawFaults(holder, "light-unplaced");
    object.add(holder);
    holder.position.fromArray(frames, 7 * number);
    holder.quaternion.fromArray(frames, 7 * number + 3);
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
