import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoser } from "./IContactPoser";
import type { IStagedOutputs } from "./IStagedOutputs";
import type { IStagedSkin } from "./IStagedSkin";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { prepareStagedCarrier } from "./prepareStagedCarrier";
import { prepareStagedNodes } from "./prepareStagedNodes";
import { prepareStagedOutputs } from "./prepareStagedOutputs";
import { prepareStagedPose } from "./prepareStagedPose";
import { prepareStagedRolls } from "./prepareStagedRolls";
import { prepareStagedSkin } from "./prepareStagedSkin";

/**
 * Bind a drawn model to the rig of its body, so that each sample of a motion is
 * written by numbers.
 *
 * A joint of a skeleton and a helper are the node of the link with their id. A joint
 * without a node of its own moves the parts that it carries. The model has to be at
 * rest now, and nothing of it is measured again. A skin with contacts or correctives
 * that comes without its skeleton is drawn without them and says so by a fault.
 *
 * @todo Write the points of loose parts and the pieces of a cut into the drawn cloth,
 *   once a model names the part that shows each of them.
 */
export function bindStagedBody(
  target: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "helpers" | "rollHelpers" | "parts" | "expressionTargets">,
  { rig, joints = [], rests = {}, skeleton }: IAutoMovieRenderBody,
): IAutoMovieRenderBodyBinding {
  const nodes: Map<string, readonly THREE.Object3D[]> = new Map();
  for (const list of [target.bones, target.helpers ?? []]) for (const [id, node] of list) nodes.set(id, [node]);
  // The parts of the root lie at their places in the model, and the object carries them.
  for (const { id, parts } of joints) if (!nodes.has(id) && id !== rig.links[0]!.id)
    nodes.set(id, parts.flatMap((part): readonly THREE.Object3D[] => {
      const node: THREE.Object3D | undefined = target.parts.get(part);
      return node ? [node] : [];
    }));
  const place: ReturnType<typeof prepareStagedNodes> = prepareStagedNodes(target.object, nodes, rig);
  const roll: () => void = prepareStagedRolls(target);
  const outputs: IStagedOutputs = prepareStagedOutputs(target, rig, joints, rests);
  const skin: IStagedSkin | null = skinOf();

  function skinOf(): IStagedSkin | null {
    const contacts: IContactPoser[] = [];
    target.object.traverse((node: IContactMesh): void => {
      const contact: IContactPoser | undefined = node[CONTACT_BINDING]?.();
      if (contact) contacts.push(contact);
    });
    for (const code of ["skeleton-missing", "skin-between-keys"]) clearDrawFaults(target.object, code);
    if (!contacts.length) return null;
    if (!skeleton) {
      setDrawFault(target.object, {
        code: "skeleton-missing",
        message: `The skin of "${target.object.name}" is drawn without its contacts and correctives, because its body came without the skeleton that they need.`,
      });
      return null;
    }
    const linkOf: (bone: string) => number = prepareStagedCarrier(rig, skeleton);
    return prepareStagedSkin({
      contacts, rig, outputs, linkOf,
      tell: (second, times): void => setDrawFault(target.object, {
        code: "skin-between-keys",
        message: `At ${second.toFixed(3)} s the skin of "${target.object.name}" is drawn ${times.toFixed(1)} times as far from its solved surface as it may be.`,
      }),
      poseOf: prepareStagedPose({ rig, skeleton, linkOf, joints, rests, rest: contacts[0]!.source().rest }),
    });
  }
  function write(sample: IAutoMovieStagedSampleBody, draw: (values: Float64Array) => void): void {
    target.object.visible = sample.type === "present";
    if (sample.type !== "present") return;
    place(sample.frames);
    roll();
    outputs.write(sample);
    draw(sample.values);
    // Culling, shadows and picking follow the new pose.
    invalidateSkinnedPose(target.object);
  }
  const { object }: { readonly object: THREE.Object3D } = target;
  return {
    object,
    bare: rig.links.slice(1).filter(({ id }): boolean => !nodes.get(id)?.length).map(({ id }): string => id),
    silent: outputs.silent,
    loose: (rig.rig.loose ?? []).map(({ id }): string => id),
    write: (sample): void => write(sample, (values): void => skin?.draw(values)),
    prepare: (motion, workers): IAutoMovieRenderBodyPlayer => {
      if (!skin) return {
        object, done: Promise.resolve(), ready: (): Promise<void> => Promise.resolve(), stop: (): void => undefined,
        write: (sample): void => write(sample, (): void => undefined),
      };
      const player: IStagedSkinPlayer = skin.prepare(motion, workers);
      const { done, ready, stop }: IStagedSkinPlayer = player;
      return { object, done, ready, stop, write: (sample, second, side): void => write(sample, (values): void => player.draw(values, second, side)) };
    },
  };
}
