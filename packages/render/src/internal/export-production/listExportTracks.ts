import type {
  IAutoMovieExportError,
  IAutoMovieMeshMorphTarget,
  IAutoMovieRigJoint,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { isMesh } from "../three-kinds/isMesh";
import type { IExportTrack } from "./IExportTrack";
import { exportFrameError } from "./exportFrameError";

/**
 * List every moving property of the exported hierarchy of a model: its rigid parts,
 * the links of its rig and its weights.
 *
 * The rigid displacement of the model is folded into each child of its root group. A
 * part deeper in a hierarchy, as a file has it, is placed by all the nodes above it. A
 * skinned surface follows its joints and a rigid attachment follows its parent, so
 * neither gets a second copy. A part whose size an output of the model moves has a scale.
 *
 * @param errors Takes what of the hierarchy the drawn model does not have.
 * @param hides Tells whether nothing of the model is there now. Given, every rigid part
 *   and the root link have a scale, which is 0 meanwhile.
 * @param slides Links that slide in their parents. The others keep their rest offset.
 */
export function listExportTracks(
  { model, source, target }: Pick<AutoMovieRenderExport.IStaged, "model" | "source" | "target">,
  errors: IAutoMovieExportError[],
  hides?: () => boolean,
  slides: ReadonlySet<string> = new Set(),
): readonly IExportTrack[] {
  const tracks: IExportTrack[] = [];
  const sized: ReadonlySet<string> = new Set(
    (model.outputs ?? []).flatMap(({ to }): readonly string[] =>
      to.type === "scale" ? [to.part] : [],
    ),
  );
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  for (const part of model.parts) {
    if (part.attachedBone === null && (part.geometry.type !== "mesh" ||
      !part.geometry.mesh.skin)) {
      const object: THREE.Object3D | undefined = target.parts.get(part.id);
      if (object === undefined || !holds(object))
        errors.push(exportFrameError("parts." + part.id, part.id, "a rigid part of the drawn model"));
      else root("part", part.id, object);
    } else if (
      sized.has(part.id) &&
      (part.geometry.type !== "mesh" ||
      !part.geometry.mesh.skin)
    ) {
      const object: THREE.Object3D | undefined = target.parts.get(part.id);
      if (object === undefined)
        errors.push(exportFrameError("parts." + part.id, part.id, "a rigid part of the drawn model"));
      else bind("part", part.id, "scale", (): number[] => object.scale.toArray());
    }
    if (part.geometry.type !== "mesh") continue;
    const { targets } = part.geometry.mesh;
    if (!targets?.length) continue;
    const slots: Map<string, (() => number)[]> = new Map();
    const names: Set<string> = new Set(
      targets.map((item: IAutoMovieMeshMorphTarget): string => item.name),
    );
    target.parts.get(part.id)?.traverse((object: THREE.Object3D): void => {
      if (
        !isMesh(object) || !object.morphTargetDictionary || !object.morphTargetInfluences
      )
        return;
      for (const [name, slot] of Object.entries(object.morphTargetDictionary))
        if (names.has(name)) {
          if (
            !Number.isInteger(slot) || slot < 0 || slot >= object.morphTargetInfluences.length
          )
            errors.push(exportFrameError("parts." + part.id, name, "an addressable weight slot"));
          else {
            const read: () => number = (): number => object.morphTargetInfluences![slot]!;
            const group: (() => number)[] | undefined = slots.get(name);
            if (group) group.push(read);
            else slots.set(name, [read]);
          }
        }
    });
    if (slots.size !== targets.length)
      errors.push(exportFrameError("parts." + part.id, slots.size, "all named target weights"));
    else {
      const ordered: (() => number)[][] = targets.map(
        (item: IAutoMovieMeshMorphTarget): (() => number)[] => slots.get(item.name)!,
      );
      bind("part", part.id, "weights", (): number[] | IAutoMovieExportError => {
        const row: number[] = [];
        for (const group of ordered) {
          const value: number = group[0]!();
          // Contact may split one logical target over multiple meshes.
          for (let i: number = 1; i < group.length; ++i)
            if (group[i]!() !== value)
              return exportFrameError("parts." + part.id, targets[row.length]!.name,
                "one weight shared across all regions of this target");
          row.push(value);
        }
        return row;
      });
    }
  }
  const joints: ReadonlyMap<string, IAutoMovieRigJoint> = new Map(
    model.rig?.rig.joints?.map((joint) => [joint.child, joint]),
  );
  for (const { id } of model.rig?.rig.links ?? []) {
    const parent: string | undefined = joints.get(id)?.parent;
    const object: THREE.Object3D | undefined = target.bones.get(id);
    if (
      !object ||
      object.parent !== (parent === undefined ? target.object : target.bones.get(parent))
    ) {
      errors.push(
        exportFrameError("bones", id, "the link below the one that it hangs on"),
      );
      continue;
    }
    if (parent === undefined) root("joint", id, object);
    else {
      if (slides.has(id))
        bind("joint", id, "translation", (): number[] => object.position.toArray());
      bind("joint", id, "rotation", (): number[] =>
        object.quaternion.toArray(),
      );
    }
  }
  return tracks;

  /** Whether the model carries a node, at any depth. */
  function holds(object: THREE.Object3D): boolean {
    let above: THREE.Object3D | null = object.parent;
    while (above !== null && above !== target.object) above = above.parent;
    return above !== null;
  }

  function root(
    kind: "joint" | "part",
    name: string,
    object: THREE.Object3D,
  ): void {
    if (object.parent !== target.object) {
      nested(kind, name, object);
      return;
    }
    bind(kind, name, "translation", (): number[] =>
      position.copy(object.position).applyQuaternion(target.object.quaternion).add(target.object.position).toArray(),
    );
    bind(kind, name, "rotation", (): number[] =>
      rotation.multiplyQuaternions(target.object.quaternion, object.quaternion).normalize().toArray(),
    );
    if (hides || resizes(kind, name))
      bind(
        kind,
        name,
        "scale",
        (): number[] => hides?.() ? [0, 0, 0] : object.scale.toArray(),
        resizes(kind, name) ? "sampled" : "STEP",
      );
  }

  /** Place a node in the model through the nodes above it. */
  function nested(
    kind: "joint" | "part",
    name: string,
    object: THREE.Object3D,
  ): void {
    const size: THREE.Vector3 = new THREE.Vector3();
    const step: THREE.Matrix4 = new THREE.Matrix4();
    const place: THREE.Matrix4 = new THREE.Matrix4();
    const cachedPosition: THREE.Vector3 = new THREE.Vector3();
    const cachedRotation: THREE.Quaternion = new THREE.Quaternion();
    const cachedSize: THREE.Vector3 = new THREE.Vector3();
    let chainNodes: THREE.Object3D[] | undefined;
    let snapshot: Float64Array | undefined;
    let hasSnapshot: boolean = false;
    function read(): void {
      // Reuse the composed/decomposed transform across translation, rotation,
      // and scale reads whenever the ancestor chain and its local transforms match.
      if (hasSnapshot && chainNodes !== undefined && snapshot !== undefined) {
        let same: boolean = true;
        let node: THREE.Object3D = object;
        let idx: number = 0;
        let off: number = 0;
        while (node !== target.object) {
          if (idx >= chainNodes.length || chainNodes[idx] !== node) {
            same = false;
            break;
          }
          const p = node.position;
          const q = node.quaternion;
          const s = node.scale;
          if (
            snapshot[off] !== p.x ||
            snapshot[off + 1] !== p.y ||
            snapshot[off + 2] !== p.z ||
            snapshot[off + 3] !== q.x ||
            snapshot[off + 4] !== q.y ||
            snapshot[off + 5] !== q.z ||
            snapshot[off + 6] !== q.w ||
            snapshot[off + 7] !== s.x ||
            snapshot[off + 8] !== s.y ||
            snapshot[off + 9] !== s.z
          ) {
            same = false;
            break;
          }
          ++idx;
          off += 10;
          node = node.parent!;
        }
        if (same && idx === chainNodes.length) {
          const tp = target.object.position;
          const tq = target.object.quaternion;
          if (
            snapshot[off] === tp.x &&
            snapshot[off + 1] === tp.y &&
            snapshot[off + 2] === tp.z &&
            snapshot[off + 3] === tq.x &&
            snapshot[off + 4] === tq.y &&
            snapshot[off + 5] === tq.z &&
            snapshot[off + 6] === tq.w
          )
            return;
        }
      }
      const nodes: THREE.Object3D[] = [];
      place.identity();
      for (
        let node: THREE.Object3D = object;
        node !== target.object;
        node = node.parent!
      ) {
        nodes.push(node);
        place.premultiply(step.compose(node.position, node.quaternion, node.scale));
      }
      place.premultiply(
        step.compose(target.object.position, target.object.quaternion, UNIT),
      );
      place.decompose(cachedPosition, cachedRotation, cachedSize);
      const neededLen: number = nodes.length * 10 + 7;
      if (snapshot === undefined || snapshot.length !== neededLen)
        snapshot = new Float64Array(neededLen);
      let off: number = 0;
      for (let i: number = 0; i < nodes.length; ++i) {
        const node = nodes[i]!;
        const p = node.position;
        const q = node.quaternion;
        const s = node.scale;
        snapshot[off] = p.x;
        snapshot[off + 1] = p.y;
        snapshot[off + 2] = p.z;
        snapshot[off + 3] = q.x;
        snapshot[off + 4] = q.y;
        snapshot[off + 5] = q.z;
        snapshot[off + 6] = q.w;
        snapshot[off + 7] = s.x;
        snapshot[off + 8] = s.y;
        snapshot[off + 9] = s.z;
        off += 10;
      }
      const tp = target.object.position;
      const tq = target.object.quaternion;
      snapshot[off] = tp.x;
      snapshot[off + 1] = tp.y;
      snapshot[off + 2] = tp.z;
      snapshot[off + 3] = tq.x;
      snapshot[off + 4] = tq.y;
      snapshot[off + 5] = tq.z;
      snapshot[off + 6] = tq.w;
      chainNodes = nodes;
      hasSnapshot = true;
    }
    bind(kind, name, "translation", (): number[] => {
      read();
      return cachedPosition.toArray();
    });
    bind(kind, name, "rotation", (): number[] => {
      read();
      return cachedRotation.toArray();
    });
    bind(
      kind,
      name,
      "scale",
      (): number[] => {
        read();
        size.copy(cachedSize);
        return hides?.() ? [0, 0, 0] : size.toArray();
      },
      resizes(kind, name) ? "sampled" : "STEP",
    );
  }

  /** Whether an output of the model moves the size of a node. */
  function resizes(kind: "joint" | "part", name: string): boolean {
    return kind === "part" && sized.has(name);
  }

  function bind(
    kind: "part" | "joint",
    name: string,
    path: IExportTrack["path"],
    read: IExportTrack["read"],
    interpolation: IExportTrack["interpolation"] = "sampled",
  ): void {
    tracks.push({ source: [...source, kind, name], path, read, interpolation });
  }
}

const UNIT: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
