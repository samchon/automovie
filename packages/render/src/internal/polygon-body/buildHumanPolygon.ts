import { AutoMovieHumanModel } from "@automovie/human";
import type {
  IAutoMovieFigureBone,
  IAutoMovieRingModule,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import type { IAutoMovieRenderFigureBonePlacement } from "../../scene/skeletal/IAutoMovieRenderFigureBonePlacement";
import type { IAutoMovieRenderFigureSkeleton } from "../../scene/skeletal/IAutoMovieRenderFigureSkeleton";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IBuildHumanPolygonOptions } from "./IBuildHumanPolygonOptions";
import type { IHumanPolygonDrawing } from "./IHumanPolygonDrawing";
import type { IHumanPolygonPressed } from "./IHumanPolygonPressed";
import type { IHumanPolygonSection } from "./IHumanPolygonSection";
import { buildHumanPolygonHair } from "./buildHumanPolygonHair";
import { buildHumanPolygonModule } from "./buildHumanPolygonModule";
import { buildHumanPolygonParts } from "./buildHumanPolygonParts";
import { createHumanPolygonPalette } from "./createHumanPolygonPalette";
import { declareHumanPolygonBody } from "./declareHumanPolygonBody";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";
import { prepareHumanPolygonFront } from "./prepareHumanPolygonFront";
import { prepareHumanPolygonPose } from "./prepareHumanPolygonPose";
import { resolveHumanPolygonFaceAnchors } from "./resolveHumanPolygonFaceAnchors";
import { validateHumanPolygonColors } from "./validateHumanPolygonColors";

/**
 * Draw a rigid polygon blockout from the generated skeleton, in metres.
 *
 * Every module is procedural and comes from the skeleton alone: joint
 * positions, tips and skin girth radii, never the Human's skin surfaces, so the
 * polygon figure keeps working however the realistic skin is built. The
 * human package's `AutoMovieHumanModel.rings` owns the rings and their
 * points, which the physical profile also takes its colliders from. Modules use
 * eight-sided sections at their selected levels. Joint spans set torso, palm
 * and foot breadth; girth radii set thickness; the neck runs from the neck
 * joint to the head joint and the head closes on the head's tip. Each
 * rest-space module is moved once by its bone's world placement. Adjacent rigid
 * modules can overlap or separate when posed; this is not skin binding or a
 * watertight skin.
 *
 * The chest uses an intermediate shoulder section and the hinged limb ends
 * include bevel sections to soften the seam of the rigid silhouette.
 *
 * The head attachment uses the head joint's rest axes: +X to the left, +Y up and
 * +Z ahead. Its bounds describe the emitted polygon, before the posed transform.
 * The caller may attach a face to `head.object` in that same local frame.
 *
 * @param output Generated bones and placements.
 * @param options Display colours and the body's contact profile.
 * @returns Owned surface, actual bone/mesh registries, pose/palette ports,
 *   generating sections, head attachment and cleanup. Local probe points use
 *   registered rest point minus the corresponding rest joint; actor-root
 *   placement belongs to the parent.
 */
export function buildHumanPolygon(
  output: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "bones" | "posed" | "compression">,
  options: IBuildHumanPolygonOptions = {},
): IHumanPolygonDrawing {
  validateHumanPolygonColors(options.partColors);
  const bones: Map<string, IAutoMovieFigureBone> = new Map();
  for (const bone of output.bones) {
    if (bones.has(bone.bone) || bone.radius <= 0)
      throw new Error(`Invalid polygon skeleton bone: ${bone.bone}`);
    bones.set(bone.bone, bone);
  }
  const required: string[] = [...bones.keys()];
  for (const { bone } of options.attachments ?? []) required.push(bone);
  // Admit custom non-emitted joints before acquiring drawing materials.
  const placements: ReadonlyMap<string, IAutoMovieRenderFigureBonePlacement> =
    indexHumanPolygonPose(output.posed, required);

  /**
   * Resolve an original construction joint or refuse its missing identity.
   */
  function boneAt(name: string): IAutoMovieFigureBone {
    const bone: IAutoMovieFigureBone | undefined = bones.get(name);
    if (bone === undefined)
      throw new Error(`Missing polygon skeleton bone: ${name}`);
    return bone;
  }
  const object: THREE.Group = new THREE.Group();
  object.name = "human.polygon";
  const surface: THREE.Group = new THREE.Group();
  surface.name = "human.polygon.surface";
  const sections: THREE.Group = new THREE.Group();
  sections.name = "human.polygon.sections";
  sections.visible = false;
  object.add(surface, sections);
  const geometries: THREE.BufferGeometry[] = [];
  const groups: Map<string, THREE.Group> = new Map();
  const diagnostics: Map<string, THREE.Object3D> = new Map();
  const partMeshes: Map<string, THREE.Mesh> = new Map();
  const bindings: Map<string, readonly THREE.Object3D[]> = new Map();
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
    color: 0xc7b6a3,
    roughness: 0.85,
    flatShading: true,
  });
  const lineMaterial: THREE.LineBasicMaterial = new THREE.LineBasicMaterial({
    color: 0x206b7a,
    depthTest: false,
  });
  const sheets = new Set<string>();
  const palette: ReturnType<typeof createHumanPolygonPalette> =
    createHumanPolygonPalette(material, partMeshes, sheets);
  let disposed: boolean = false;
  const opaque: Map<THREE.Object3D, readonly never[]> = new Map();
  const detachments: Set<() => void> = new Set();

  /** Keep visual-only ownership on a wrapper so detaching restores the caller's mesh. */
  function attachAccessory(
    bone: string,
    accessory: THREE.Object3D,
    release?: () => void,
  ): () => void {
    if (disposed) throw new Error("Polygon drawing is disposed");
    const joint: THREE.Group | undefined = groups.get(bone);
    if (joint === undefined)
      throw new Error(`Unknown polygon attachment bone: ${bone}`);
    const mount: THREE.Group = new THREE.Group();
    bindCollisionIntangible(mount);
    mount.add(accessory);
    joint.add(mount);
    opaque.set(mount, []);
    function detach(): void {
      if (!detachments.delete(detach)) return;
      opaque.delete(mount);
      mount.removeFromParent();
      mount.remove(accessory);
      release?.();
    }
    detachments.add(detach);
    return detach;
  }
  let applyPose: ReturnType<typeof prepareHumanPolygonPose> | undefined;
  let retirementFailure: IPrimaryFailure | undefined;

  /**
   * Guard the existing palette lifetime before replacing display colours.
   */
  function setPartColors(colors?: Readonly<Record<string, number>>): void {
    if (disposed) throw new Error("Polygon drawing is disposed");
    palette.setPartColors(colors);
  }

  /**
   * Register the original module's actual surface and diagnostic bone frames.
   */
  function add(
    bone: IAutoMovieFigureBone,
    rings: IHumanPolygonSection[],
    axis: THREE.Vector3,
    breadth?: THREE.Vector3,
    topPole?: [number, number, number],
    basePole?: THREE.Vector3,
  ): THREE.Group {
    const placement: IAutoMovieRenderFigureBonePlacement | undefined = placements.get(
      bone.bone,
    );
    if (placement === undefined)
      throw new Error(`Missing polygon placement: ${bone.bone}`);
    const {
      group,
      diagnostic,
      part,
    }: ReturnType<typeof buildHumanPolygonModule> = buildHumanPolygonModule(
      bone,
      rings,
      placement,
      material,
      lineMaterial,
      geometries,
      axis,
      breadth,
      topPole,
      basePole,
    );
    partMeshes.set(bone.bone, part);
    surface.add(group);
    sections.add(diagnostic);
    groups.set(bone.bone, group);
    diagnostics.set(bone.bone, diagnostic);
    bindings.set(bone.bone, [group, diagnostic]);
    return group;
  }

  /**
   * Preserve original one-attempt resource retirement and sticky failures.
   */
  function dispose(primary?: IPrimaryFailure): void {
    if (retirementFailure !== undefined) throw retirementFailure.error;
    if (disposed) return;
    disposed = true;
    applyPose = undefined;
    try {
      reportSceneRetirement(
        [
          ...detachments,
          (): void => opaque.clear(),
          ...geometries.map(
            (geometry: THREE.BufferGeometry): (() => void) =>
              (): void =>
                geometry.dispose(),
          ),
          (): void => material.dispose(),
          (): void => lineMaterial.dispose(),
          (): void => palette.dispose(),
          (): void => {
            object.removeFromParent();
          },
          (): void => {
            object.clear();
          },
          (): void => partMeshes.clear(),
          (): void => groups.clear(),
          (): void => diagnostics.clear(),
          (): void => bindings.clear(),
        ],
        palette.failure ?? primary,
      );
      palette.completeRetirement();
      geometries.length = 0;
    } catch (error: unknown) {
      retirementFailure = { error };
      throw error;
    }
  }
  let headObject: THREE.Group;
  let headMesh: THREE.Mesh;
  let headBox: THREE.Box3;
  let headAnchors: AutoMovieRenderHumanPolygon.IDrawingHead["anchors"];
  let pressed: IHumanPolygonPressed | null = null;
  let roles: AutoMovieHumanModel.IRings["parts"];
  try {
    const rings: ReturnType<typeof AutoMovieHumanModel.rings> = AutoMovieHumanModel.rings(
      output.bones,
    );
    if (!rings.success)
      throw new Error("Cannot draw polygon ring modules", { cause: rings.errors });
    roles = rings.value.parts;
    // Compression acts at the pivot of the pressed part. Its elliptical section
    // preserves the bind circle's area, so the circle diameter overstates its
    // depth.
    const front: IAutoMovieRingModule | undefined = rings.value.modules.find(
      ({ bone }): boolean => bone === rings.value.parts.pressed,
    );
    if (front !== undefined)
      pressed = { bone: front.bone, depth: 2 * front.rings[0]!.depth };
    ({ headObject, headMesh, headBox } = buildHumanPolygonParts(
      rings.value.modules,
      roles.head,
      boneAt,
      add,
    ));
    headAnchors = resolveHumanPolygonFaceAnchors(
      bones,
      roles,
      headMesh.geometry,
      headBox,
    );
    // Non-emitted driving joints remain real scene nodes for attachments and
    // world-space inspection, using the same admitted evaluator placements.
    for (const bone of output.bones) {
      if (groups.has(bone.bone)) continue;
      const joint: THREE.Group = new THREE.Group();
      joint.name = bone.bone;
      surface.add(joint);
      groups.set(bone.bone, joint);
      bindings.set(bone.bone, [joint]);
    }
    const physical = options.profile && options.attachments?.length
      ? new Map(partMeshes)
      : partMeshes;
    for (const { bone, decorative, surfaces } of options.attachments ?? []) {
      const joint = new THREE.Group();
      joint.name = bone;
      surface.add(joint);
      groups.set(bone, joint);
      bindings.set(bone, [joint]);
      if (decorative) {
        bindCollisionIntangible(joint);
        opaque.set(joint, []);
      }
      for (const { id, positions, indices, closed } of surfaces) {
        const geometry = new THREE.BufferGeometry();
        geometries.push(geometry);
        geometry.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(positions, 3),
        );
        geometry.setIndex([...indices]);
        geometry.computeVertexNormals();
        const part = new THREE.Mesh(geometry, material);
        part.name = id;
        joint.add(part);
        partMeshes.set(id, part);
        if (!closed) sheets.add(id);
        if (!decorative && physical !== partMeshes) physical.set(id, part);
      }
    }
    setPartColors(options.partColors);
    if (options.profile !== undefined) {
      const contacts: ReturnType<typeof AutoMovieHumanModel.polygonContacts> =
        AutoMovieHumanModel.polygonContacts(options.profile, [
          ...physical.keys(),
        ]);
      if (!contacts.success)
        throw new Error("Cannot bind polygon contacts", { cause: contacts.errors });
      declareHumanPolygonBody(object, physical, contacts.value);
    }
    applyPose = prepareHumanPolygonPose(
      object,
      bindings,
      required,
      placements,
      pressed,
    );
    setPose(output);
  } catch (error: unknown) {
    dispose({ error });
    throw error;
  }
  const frontAt: (x: number, y: number) => number | undefined =
    prepareHumanPolygonFront(headMesh.geometry, headBox);
  const drawing: IHumanPolygonDrawing = {
    opaque,
    pressed,
    roles,
    attachAccessory,
    attachHair: (hair: AutoMovieRenderHumanPolygon.IHair): (() => void) => {
      if (disposed) throw new Error("Polygon drawing is disposed");
      return buildHumanPolygonHair(
        headBox,
        hair,
        (group: THREE.Object3D, release: () => void): (() => void) =>
          attachAccessory(roles.head, group, release),
      );
    },
    object,
    surface,
    sections,
    parts: partMeshes,
    bones: groups,
    helpers: diagnostics,
    bindings,
    setPose: (
      pose: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "posed" | "compression">,
    ): void => setPose(pose),
    setPartColors,
    head: {
      object: headObject,
      min: [headBox.min.x, headBox.min.y, headBox.min.z],
      max: [headBox.max.x, headBox.max.y, headBox.max.z],
      frontAt,
      ...(headAnchors === undefined ? {} : { anchors: headAnchors }),
    },
    dispose,
  };
  return drawing;

  /**
   * Apply a complete pose, then publish the world transforms in one pass, as
   * three.js/src/renderers/WebGLRenderer.js:WebGLRenderer.render updates the
   * scene's world matrices once per frame after every local write.
   *
   * @reference [three.js](https://github.com/mrdoob/three.js): the world matrices
   * updated once for a frame
   */
  function setPose(
    pose: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "posed" | "compression">,
  ): void {
    if (applyPose === undefined) throw new Error("Polygon drawing is disposed");
    applyPose(pose);
    updateWorldPlacement(object, true);
  }
}
