import {
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryResultOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBuildPlantingObjectProps } from "../../scene/geometry/IAutoMovieRenderBuildPlantingObjectProps";
import type { IAutoMovieRenderPlantingObject } from "../../scene/geometry/IAutoMovieRenderPlantingObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { preparePopulationView } from "../formation-instancing/preparePopulationView";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPlantingDrawing } from "./IPlantingDrawing";
import { drawPlantingLevels } from "./drawPlantingLevels";
import { reportSceneRetirement } from "./reportSceneRetirement";
import { samePlainValue } from "./samePlainValue";
import { updateWorldPlacement } from "./updateWorldPlacement";

/**
 * Draw one grown plant at every place of its arrangement, as one instanced mesh
 * of its whole wood and one of its leaves for each level of detail.
 *
 * Every member is the same plant, so a member costs one matrix: its placement's
 * full transform, with the scale of each axis. All levels, and the wood and the
 * leaves of each, read that one buffer.
 *
 * A batch without a triangle or a member is hidden and bounded at a point. A
 * bounding sphere computed over nothing has a radius of `-Infinity`, and a camera
 * would cull against it.
 *
 * Without a level of detail the group is empty and carries a fault, and an error
 * beside the object says so. An edit that brings a level draws the plant.
 *
 * An instance set would draw the same plants, but `flattenRigidParts` joins the
 * parts of its prototype into one buffer, so an edit of the leaves would upload
 * the wood again, and a compiled set names models of a world, which a grown
 * plant is not. The choice of a level is the one both share.
 */
export function buildScenePlantingObject(
  props: IAutoMovieRenderBuildPlantingObjectProps,
): IAutoMovieResult<IAutoMovieRenderPlantingObject, IAutoMovieGeometryError, IAutoMovieRenderPlantingObject | null> {
  const first = drawPlantingLevels(props, null);
  if (!first.success) return first;
  let drawing: IPlantingDrawing = { props, levels: first.value };
  let levels: Level[] = [];
  let shown: IAutoMovieCompiledFormationLod["tier"] | null = null;
  let matrices: THREE.InstancedBufferAttribute = readPlacements(props);
  const group: THREE.Group = new THREE.Group();
  const bed: THREE.Sphere = new THREE.Sphere();
  const center: THREE.Vector3 = new THREE.Vector3();
  let reach: number = 0;
  const owned: Map<"wood" | "leaves", THREE.Material> = new Map();
  function materialOf(part: "wood" | "leaves"): THREE.Material {
    const borrowed: THREE.Material | undefined =
      part === "wood"
        ? drawing.props.branchMaterial
        : drawing.props.leafMaterial;
    if (borrowed !== undefined) return borrowed;
    let material: THREE.Material | undefined = owned.get(part);
    if (material === undefined) {
      material =
        part === "wood"
          ? new THREE.MeshStandardMaterial({ color: 0x6b5136, roughness: 0.9, metalness: 0 })
          : new THREE.MeshStandardMaterial({
              color: 0x4c7a3a,
              roughness: 0.7,
              metalness: 0,
              side: THREE.DoubleSide,
            });
      owned.set(part, material);
    }
    return material;
  }
  /** The value with what the current inputs lack. */
  function answer<Value>(
    value: Value,
  ): IAutoMovieResult<Value, IAutoMovieGeometryError> {
    clearDrawFaults(group, FAULT);
    if (levels.length !== 0) return { success: true, value };
    const reason: string = `Planting "${drawing.props.arrangement.cluster}" has no level of detail, so its plants are not drawn.`;
    setDrawFault(group, { code: FAULT, message: reason });
    return {
      success: false,
      value,
      errors: AutoMovieGeometryResultOperations.refuseGeometry("construction", reason, {
        path: "$input.levels", value: drawing.props.levels, expected: "At least one level of detail",
        fix: "State a level of detail that is drawn at every size.",
      }).errors,
    };
  }
  function show(tier: IAutoMovieCompiledFormationLod["tier"] | null): void {
    shown = tier;
    for (let i: number = 0; i < levels.length; ++i) {
      const level: Level = levels[i]!;
      const active: boolean = level.tier === tier;
      level.wood.visible =
        active && level.wood.count > 0 && cornersOf(level.wood) > 0;
      level.leaves.visible =
        active && level.leaves.count > 0 && cornersOf(level.leaves) > 0;
    }
  }
  /** Put what `drawing` and `matrices` hold into the group's meshes. */
  function mount(): void {
    const { plant, arrangement } = drawing.props;
    const before: Map<string, Level> = new Map(
      levels.map((level: Level): [string, Level] => [level.tier, level]),
    );
    levels = drawing.levels.map(
      ({ tier, minimumPixels, deadband, plan, ...geometries }): Level => {
        const old: Level | undefined = before.get(tier);
        const [wood, leaves] = (["wood", "leaves"] as const).map(
          (part): THREE.InstancedMesh => {
            const mesh: THREE.InstancedMesh =
              old?.[part] ?? new THREE.InstancedMesh(geometries[part], materialOf(part), 0);
            mesh.name = `planting-${part}:${arrangement.cluster}:${tier}`;
            mesh.geometry = geometries[part];
            mesh.material = materialOf(part);
            mesh.instanceMatrix = matrices;
            mesh.count = arrangement.placements.length;
            if (mesh.count > 0 && cornersOf(mesh) > 0)
              mesh.computeBoundingSphere();
            else mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
            return mesh;
          },
        ) as [THREE.InstancedMesh, THREE.InstancedMesh];
        return { tier, minimumPixels, deadband, plan, wood, leaves };
      },
    );
    group.clear();
    group.add(...levels.flatMap(({ wood, leaves }: Level) => [wood, leaves]));
    group.name = `planting:${arrangement.cluster}`;
    group.userData.cluster = arrangement.cluster;
    group.userData.domain = plant.domain;
    group.userData.stage = plant.stage;
    group.userData.rejected = arrangement.rejected;
    reach = measureReach(drawing.props, matrices, bed);
    show(
      levels.some(({ tier }): boolean => tier === shown)
        ? shown
        : (levels[0]?.tier ?? null),
    );
  }
  mount();
  return answer<IAutoMovieRenderPlantingObject>({
    object: group,
    get levels(): readonly Level[] {
      return levels;
    },
    update(camera: THREE.PerspectiveCamera | THREE.OrthographicCamera, viewportHeight: number): void {
      if (levels.length === 0) return;
      updateWorldPlacement(group);
      updateWorldPlacement(camera);
      show(
        AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: levels,
          ...preparePopulationView(camera, viewportHeight)(
            center.copy(bed.center).applyMatrix4(group.matrixWorld),
            reach,
          ),
          previous: shown,
        }).lod.tier,
      );
    },
    edit(
      next: IAutoMovieRenderBuildPlantingObjectProps,
    ): IAutoMovieResult<readonly Level[], IAutoMovieGeometryError, readonly Level[] | null> {
      const drawn = drawPlantingLevels(next, drawing);
      if (!drawn.success) return drawn;
      const kept: Set<THREE.BufferGeometry> = new Set(
        drawn.value.flatMap(({ wood, leaves }) => [wood, leaves]),
      );
      const left: THREE.BufferGeometry[] = drawing.levels
        .flatMap(({ wood, leaves }) => [wood, leaves])
        .filter((geometry: THREE.BufferGeometry): boolean => !kept.has(geometry));
      const moved: boolean = !samePlacements(next, drawing.props);
      const tiers: boolean =
        drawn.value.length !== levels.length ||
        drawn.value.some(({ tier }, at: number): boolean => tier !== levels[at]!.tier);
      // Every batch reads one matrix buffer, and the first batch released
      // takes it along, so all leave it together before any reads another.
      const batches: THREE.InstancedMesh[] =
        moved || tiers ? levels.flatMap(({ wood, leaves }) => [wood, leaves]) : [];
      if (moved || tiers) matrices = readPlacements(next);
      try {
        reportSceneRetirement(releases([...batches, ...left]));
      } finally {
        drawing = { props: next, levels: drawn.value };
        mount();
      }
      return answer(levels);
    },
    dispose: restoreSceneRenderModeOnce((): void => {
      reportSceneRetirement(
        releases([
          ...drawing.levels.flatMap(({ wood, leaves }) => [wood, leaves]),
          ...levels.flatMap(({ wood, leaves }) => [wood, leaves]),
          ...owned.values(),
        ]),
      );
    }),
  });
}

type Level = IAutoMovieRenderPlantingObject.ILevel;

const FAULT: string = "planting-fault";

/** Indices one instance of a batch draws. */
function cornersOf(mesh: THREE.InstancedMesh): number {
  return mesh.geometry.index!.count;
}

/** Whether two arrangements place their members alike. */
function samePlacements(
  { arrangement: { placements: a } }: IAutoMovieRenderBuildPlantingObjectProps,
  { arrangement: { placements: b } }: IAutoMovieRenderBuildPlantingObjectProps,
): boolean {
  return samePlainValue(a, b);
}

/** One matrix per member, its full transform. */
function readPlacements({
  arrangement: { placements },
}: IAutoMovieRenderBuildPlantingObjectProps): THREE.InstancedBufferAttribute {
  const values: Float32Array = new Float32Array(16 * placements.length);
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  const translated: THREE.Vector3 = new THREE.Vector3();
  const turned: THREE.Quaternion = new THREE.Quaternion();
  const scaled: THREE.Vector3 = new THREE.Vector3();
  for (let at: number = 0; at < placements.length; ++at) {
    const { translation, rotation, scale } = placements[at]!;
    matrix
      .compose(
        translated.set(translation.x, translation.y, translation.z),
        turned.set(rotation.x, rotation.y, rotation.z, rotation.w),
        scaled.set(scale.x, scale.y, scale.z),
      )
      .toArray(values, 16 * at);
  }
  return new THREE.InstancedBufferAttribute(values, 16);
}

/**
 * Enclose the whole bed in `bed` and return the radius of its largest plant,
 * from the plant's own bounds.
 */
function measureReach(
  { plant: { bounds }, arrangement: { placements } }: IAutoMovieRenderBuildPlantingObjectProps,
  matrices: THREE.InstancedBufferAttribute,
  bed: THREE.Sphere,
): number {
  bed.center.set(0, 0, 0);
  bed.radius = 0;
  if (bounds === null || placements.length === 0) return 0;
  const plant: THREE.Box3 = new THREE.Box3(
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
  );
  const whole: THREE.Box3 = new THREE.Box3();
  const member: THREE.Box3 = new THREE.Box3();
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  let scale: number = 0;
  for (let at: number = 0; at < placements.length; ++at) {
    const placement = placements[at]!;
    matrix.fromArray(matrices.array, 16 * at);
    whole.union(member.copy(plant).applyMatrix4(matrix));
    scale =
      Math.max(scale, placement.scale.x, placement.scale.y, placement.scale.z);
  }
  whole.getBoundingSphere(bed);
  return (scale * plant.getSize(member.min).length()) / 2;
}

function releases(resources: readonly IOwnedResource[]): (() => void)[] {
  return resources.map(
    (resource: IOwnedResource): (() => void) =>
      (): void =>
        resource.dispose(),
  );
}
