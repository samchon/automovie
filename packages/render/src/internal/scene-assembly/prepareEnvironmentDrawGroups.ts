import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IImageProxy } from "../image-proxy/IImageProxy";
import { prepareImageProxy } from "../image-proxy/prepareImageProxy";
import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { prepareCertifiedModelLod } from "../model-lod/prepareCertifiedModelLod";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import type { IEnvironmentDrawGroups } from "./IEnvironmentDrawGroups";
import { prepareSceneModel } from "./prepareSceneModel";

function occurrenceSegment(name: string): string {
  return name.replaceAll("%", "%25").replaceAll("/", "%2F");
}

/**
 * Carry environment prototype sets (`IAutoMovieCompilerEnvironment.IInstances`)
 * and repeated rigid placement draws (`IAutoMovieCompilerEnvironment.IDraw`)
 * into prepared draw groups sharing one immutable model template per unique
 * model or publication object identity (#8760).
 *
 * Distinct `IAutoMovieModel` or `IAutoMovieModelPublication` objects never
 * alias even when they share the same string `.id` across scoped sets. Each
 * visible occurrence is mounted exactly once under its authored path and parent
 * frame with independent mutable transforms, preserving palette tints, slot
 * identity, mirrors, moving parents and transparent ordering while feeding
 * eligible untinted groups directly into `drawWithRepeats`.
 */
export function prepareEnvironmentDrawGroups(props: {
  readonly draws?: readonly IAutoMovieCompilerEnvironment.IDraw[];
  readonly instances?: readonly IAutoMovieCompilerEnvironment.IInstances[];
  /** Optional rest world frames for ordinary placement draws, keyed by placement id (#8921). */
  readonly restFrames?: ReadonlyMap<string, IAutoMovieRigidTransform>;
  /** Optional already-mounted placement paths in the target scene to avoid duplicating existing draws. */
  readonly existingPaths?: ReadonlySet<string>;
  /** Optional shared ref-counted template pool keyed by model/publication object identity (#8998). */
  readonly templatePool?: {
    acquireModel(
      model: IAutoMovieModel,
      create: () => IAutoMovieRenderPreparedModel,
    ): IAutoMovieRenderPreparedModel;
    releaseModel(model: IAutoMovieModel): void;
    resolvePublication(
      publication: IAutoMovieModelPublication,
      resolve: () => IAutoMovieModel | undefined,
    ): IAutoMovieModel | undefined;
  };
  readonly resolveModel?: (
    publication: IAutoMovieModelPublication,
  ) => IAutoMovieModel | undefined;
  readonly resolvePaletteColor?: (palette: string) => THREE.Color | undefined;
  readonly resolveTexture?: AutoMovieRenderTextureResolver;
  readonly prepareTemplate?: (
    model: IAutoMovieModel,
    resolveTexture?: AutoMovieRenderTextureResolver,
  ) => IAutoMovieRenderPreparedModel;
  /** Optional `#8763` automatic picture-bounded LOD preparation for repeated template meshes. */
  readonly lod?: {
    readonly errors: readonly number[];
    readonly minUses?: number;
    readonly options?: ICertifiedModelLod.IAttachOptions;
  };
  /** Optional `#8764` cost-bounded image proxy preparation per mounted occurrence. */
  readonly imageProxy?: (
    occurrence: IEnvironmentDrawGroups.IOccurrence,
  ) => Omit<IImageProxy.IPrepareProps, "original"> | undefined;
}): IEnvironmentDrawGroups {
  const root: THREE.Group = new THREE.Group();
  root.name = "environment:draw-groups";
  const templates: IAutoMovieRenderPreparedModel[] = [];
  // Identity-safe template caches: distinct model/publication instances sharing
  // a string id across scopes never alias to one template.
  const modelTemplates: Map<IAutoMovieModel, IAutoMovieRenderPreparedModel> =
    new Map();
  const publicationModels: Map<
    IAutoMovieModelPublication,
    IAutoMovieModel | undefined
  > = new Map();
  const publicationTemplates: Map<
    IAutoMovieModelPublication,
    IAutoMovieRenderPreparedModel
  > = new Map();
  const occurrences: Map<string, IEnvironmentDrawGroups.IOccurrence> = new Map();
  const ownedInstances: {
    readonly group: THREE.Group;
    readonly instance: IAutoMovieRenderModelInstance;
  }[] = [];
  const sets: Map<string, THREE.Group> = new Map();
  const ownedMaterials: THREE.Material[] = [];
  const ownedLods: ICertifiedModelLod[] = [];
  const ownedProxies: IImageProxy[] = [];
  const buildTemplate = props.prepareTemplate ?? prepareSceneModel;
  const existingPaths: ReadonlySet<string> | undefined = props.existingPaths;
  const restFrames: ReadonlyMap<string, IAutoMovieRigidTransform> | undefined =
    props.restFrames;
  const templatePool = props.templatePool;

  function publicationToModel(
    publication: IAutoMovieModelPublication,
  ): IAutoMovieModel | undefined {
    const rest: IAutoMovieModelPublication.IRest | undefined =
      publication.model;
    if (rest === undefined || rest === null) return undefined;
    return {
      id: rest.id,
      name: rest.name,
      origin: "generated",
      parts: [...rest.parts],
      body: null,
      affordances: rest.affordances.map((place) => ({ ...place })),
      materials: [...rest.materials],
      ...(rest.stems === undefined ? {} : { stems: rest.stems }),
      ...(rest.acoustic === undefined ? {} : { acoustic: rest.acoustic }),
      ...(rest.images.length === 0 ? {} : { images: [...rest.images] }),
      asset: null,
    };
  }

  function templateForModel(
    model: IAutoMovieModel,
  ): IAutoMovieRenderPreparedModel {
    let prepared: IAutoMovieRenderPreparedModel | undefined =
      modelTemplates.get(model);
    if (prepared === undefined) {
      prepared =
        templatePool !== undefined
          ? templatePool.acquireModel(model, () =>
              buildTemplate(model, props.resolveTexture),
            )
          : buildTemplate(model, props.resolveTexture);
      modelTemplates.set(model, prepared);
      templates.push(prepared);
    }
    return prepared;
  }

  function templateForPublication(
    publication: IAutoMovieModelPublication,
  ): IAutoMovieRenderPreparedModel | undefined {
    const cached: IAutoMovieRenderPreparedModel | undefined =
      publicationTemplates.get(publication);
    if (cached !== undefined) return cached;
    let model: IAutoMovieModel | undefined;
    if (publicationModels.has(publication)) {
      model = publicationModels.get(publication);
    } else {
      const resolve = (): IAutoMovieModel | undefined =>
        props.resolveModel !== undefined
          ? props.resolveModel(publication)
          : publicationToModel(publication);
      model =
        templatePool !== undefined
          ? templatePool.resolvePublication(publication, resolve)
          : resolve();
      publicationModels.set(publication, model);
    }
    if (model === undefined) return undefined;
    const prepared: IAutoMovieRenderPreparedModel = templateForModel(model);
    publicationTemplates.set(publication, prepared);
    return prepared;
  }

  function applyTint(object: THREE.Object3D, color: THREE.Color): void {
    object.traverse((child: THREE.Object3D): void => {
      if (!(child instanceof THREE.Mesh)) return;
      const source = child.material;
      if (Array.isArray(source)) {
        child.material = source.map((mat: THREE.Material): THREE.Material => {
          const cloned: THREE.Material = mat.clone();
          ownedMaterials.push(cloned);
          if (isMeshStandardMaterial(cloned)) cloned.color.multiply(color);
          return cloned;
        });
      } else if (source !== undefined) {
        const cloned: THREE.Material = source.clone();
        ownedMaterials.push(cloned);
        if (isMeshStandardMaterial(cloned)) cloned.color.multiply(color);
        child.material = cloned;
      }
    });
  }

  function applyOccurrenceTransform(
    group: THREE.Group,
    transform: {
      readonly position: { readonly x: number; readonly y: number; readonly z: number };
      readonly rotation: {
        readonly x: number;
        readonly y: number;
        readonly z: number;
        readonly w: number;
      };
      readonly scale?: { readonly x: number; readonly y: number; readonly z: number };
    },
  ): void {
    group.position.set(
      transform.position.x,
      transform.position.y,
      transform.position.z,
    );
    group.quaternion.set(
      transform.rotation.x,
      transform.rotation.y,
      transform.rotation.z,
      transform.rotation.w,
    );
    if (transform.scale !== undefined) {
      group.scale.set(
        transform.scale.x,
        transform.scale.y,
        transform.scale.z,
      );
    } else {
      group.scale.set(1, 1, 1);
    }
  }

  function retireOwned(primary?: { readonly error: unknown }): void {
    const proxiesToDispose: readonly IImageProxy[] = ownedProxies.slice();
    const lodsToDispose: readonly ICertifiedModelLod[] = ownedLods.slice();
    const instancesToDispose: readonly {
      readonly group: THREE.Group;
      readonly instance: IAutoMovieRenderModelInstance;
    }[] = ownedInstances.slice();
    const materialsToDispose: readonly THREE.Material[] = ownedMaterials.slice();
    const templatesToDispose: readonly [
      IAutoMovieModel,
      IAutoMovieRenderPreparedModel,
    ][] = [...modelTemplates.entries()];

    ownedProxies.length = 0;
    ownedLods.length = 0;
    ownedInstances.length = 0;
    ownedMaterials.length = 0;
    occurrences.clear();
    modelTemplates.clear();
    publicationModels.clear();
    publicationTemplates.clear();
    templates.length = 0;
    sets.clear();
    // Strict reverse dependency order: proxies -> LODs -> instances -> owned materials -> templates.
    const ops: (() => void)[] = [
      ...root.children.map((child) => (): void => void child.removeFromParent()),
      ...proxiesToDispose.map(
        (proxy: IImageProxy): (() => void) =>
          (): void =>
            proxy.dispose(),
      ),
      ...lodsToDispose.map(
        (lod: ICertifiedModelLod): (() => void) =>
          (): void =>
            lod.dispose(),
      ),
      ...instancesToDispose.flatMap(
        (entry): (() => void)[] => [
          (): void => void entry.group.removeFromParent(),
          (): void => entry.instance.dispose(),
        ],
      ),
      ...materialsToDispose.map(
        (material: THREE.Material): (() => void) =>
          (): void =>
            material.dispose(),
      ),
      ...templatesToDispose.map(
        ([model, template]): (() => void) =>
          templatePool !== undefined
            ? (): void => templatePool.releaseModel(model)
            : (): void => template.dispose(),
      ),
    ];

    if (primary !== undefined) {
      restoreRenderModeState(ops, primary);
    } else {
      restoreRenderModeState(ops);
    }
  }

  try {
    // 1. Mount repeated rigid placement draws sharing templates by model identity.
    for (const draw of props.draws ?? []) {
      if (occurrences.has(draw.placement) || existingPaths?.has(draw.placement))
        continue;
      const template: IAutoMovieRenderPreparedModel = templateForModel(draw.model);
      const group: THREE.Group = new THREE.Group();
      group.name = draw.placement;
      SCENE_NODE_IDS.set(group, draw.placement);
      group.userData.automovieSlotId = draw.placement;
      group.userData.automoviePrototype = draw.model.id;
      group.userData.automovieInstancePath = draw.placement;
      const restFrame: IAutoMovieRigidTransform | undefined = restFrames?.get(
        draw.placement,
      );
      if (restFrame !== undefined) applyOccurrenceTransform(group, restFrame);
      const instance: IAutoMovieRenderModelInstance = template.instantiate();
      ownedInstances.push({ group, instance });
      group.add(instance.model.object);
      root.add(group);
      occurrences.set(draw.placement, {
        path: draw.placement,
        prototypeId: draw.model.id,
        slotId: draw.placement,
        group,
        template,
        instance,
        setLocalTransform(transform): void {
          applyOccurrenceTransform(group, transform);
        },
      });
    }

    // 2. Mount environment prototype instance sets preserving set frame, authored path,
    //    palette tint and slot identity, sharing one template per publication/model identity.
    for (const set of props.instances ?? []) {
      const setPath: string = set.path.map(occurrenceSegment).join("/");
      let setGroup: THREE.Group | undefined = sets.get(setPath);
      if (setGroup === undefined) {
        setGroup = new THREE.Group();
        setGroup.name = setPath;
        SCENE_NODE_IDS.set(setGroup, setPath);
        applyOccurrenceTransform(setGroup, set.frame);
        root.add(setGroup);
        sets.set(setPath, setGroup);
      }
      const prototypeMap: Map<string, IAutoMovieCompilerEnvironment.IPrototype> =
        new Map();
      for (const proto of set.prototypes) prototypeMap.set(proto.id, proto);

      for (const item of set.transforms) {
        if (item.visible === false) continue;
        const slot: string = occurrenceSegment(item.id);
        const fullPath: string = set.path.length ? `${setPath}/${slot}` : slot;
        // Guarantee each visible occurrence is mounted at most once.
        if (occurrences.has(fullPath) || existingPaths?.has(fullPath)) continue;
        const proto: IAutoMovieCompilerEnvironment.IPrototype | undefined =
          prototypeMap.get(item.prototype);
        const template: IAutoMovieRenderPreparedModel | undefined =
          proto === undefined ? undefined : templateForPublication(proto.model);
        const group: THREE.Group = new THREE.Group();
        group.name = fullPath;
        SCENE_NODE_IDS.set(group, fullPath);
        group.userData.automovieSlotId = item.id;
        group.userData.automoviePrototype = item.prototype;
        group.userData.automovieInstancePath = fullPath;
        if (item.palette !== undefined)
          group.userData.automoviePalette = item.palette;
        applyOccurrenceTransform(group, {
          position: item.translation,
          rotation: item.rotation,
          scale: item.scale,
        });
        if (template === undefined || proto === undefined) {
          setDrawFault(group, {
            code: "model-missing",
            message: `Instance "${fullPath}" cannot resolve prototype "${item.prototype}".`,
          });
          setGroup.add(group);
          continue;
        }
        const instance: IAutoMovieRenderModelInstance = template.instantiate();
        ownedInstances.push({ group, instance });
        if (item.palette !== undefined && props.resolvePaletteColor !== undefined) {
          const tint: THREE.Color | undefined = props.resolvePaletteColor(
            item.palette,
          );
          if (tint !== undefined) applyTint(instance.model.object, tint);
        }
        group.add(instance.model.object);
        setGroup.add(group);
        occurrences.set(fullPath, {
          path: fullPath,
          prototypeId: item.prototype,
          slotId: item.id,
          group,
          template,
          instance,
          ...(item.palette === undefined ? {} : { palette: item.palette }),
          setLocalTransform(transform): void {
            applyOccurrenceTransform(group, transform);
          },
        });
      }
    }

    // 3. Optionally prepare shared `#8763` certified model LODs once per shared
    //    template BufferGeometry across repeated occurrences, and attach `#8764`
    //    cost-bounded image proxies when supplied.
    if (props.lod !== undefined && occurrences.size > 0) {
      const meshesByGeometry: Map<THREE.BufferGeometry, THREE.Mesh[]> = new Map();
      for (const occurrence of occurrences.values()) {
        occurrence.instance.model.object.traverse((child: THREE.Object3D): void => {
          if (!(child instanceof THREE.Mesh)) return;
          const list: THREE.Mesh[] | undefined = meshesByGeometry.get(child.geometry);
          if (list !== undefined) list.push(child);
          else meshesByGeometry.set(child.geometry, [child]);
        });
      }
      for (const [geometry, meshes] of meshesByGeometry) {
        const preparedLod: ICertifiedModelLod = prepareCertifiedModelLod({
          geometry,
          errors: props.lod.errors,
          expectedUses: meshes.length,
          ...(props.lod.minUses === undefined ? {} : { minUses: props.lod.minUses }),
        });
        if (preparedLod.certifiedTiers > 0) {
          ownedLods.push(preparedLod);
          for (const mesh of meshes)
            preparedLod.attach(mesh, props.lod.options);
        } else {
          preparedLod.dispose();
        }
      }
    }

    if (props.imageProxy !== undefined) {
      for (const occurrence of occurrences.values()) {
        const spec = props.imageProxy(occurrence);
        if (spec === undefined) continue;
        ownedProxies.push(
          prepareImageProxy({
            ...spec,
            original: occurrence.group,
          }),
        );
      }
    }
  } catch (error) {
    retireOwned({ error });
  }

  let disposed: boolean = false;
  return {
    root,
    templates,
    occurrences,
    sets,
    proxies: ownedProxies,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      retireOwned();
    },
  };
}
