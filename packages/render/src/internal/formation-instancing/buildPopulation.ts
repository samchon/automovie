import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryPopulationRuntime,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieConstraintError,
  IAutoMovieFormationMotionState,
  IAutoMovieFormationSlotMotion,
  IAutoMoviePopulationSlot,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { toThreeVector } from "../scene-assembly/toThreeVector";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { INSTANCE_PICK_SOURCES } from "./INSTANCE_PICK_SOURCES";
import { INSTANCE_PRECISION } from "./INSTANCE_PRECISION";
import type { IPopulationBatch } from "./IPopulationBatch";
import type { IPopulationChunk } from "./IPopulationChunk";
import type { IPopulationMember } from "./IPopulationMember";
import type { ISlotException } from "./ISlotException";
import { POPULATION_PREFIX } from "./POPULATION_PREFIX";
import { boundsRadius } from "./boundsRadius";
import { buildPopulationBatch } from "./buildPopulationBatch";
import { disposeFormationRepresentations } from "./disposeFormationRepresentations";
import { findSlotExceptions } from "./findSlotExceptions";
import { noneVisible } from "./noneVisible";
import { placeSlotExceptions } from "./placeSlotExceptions";
import { prepareApplyFormationClipCadence } from "./prepareApplyFormationClipCadence";
import { prepareFormationSpacingOffset } from "./prepareFormationSpacingOffset";
import { preparePopulationCarries } from "./preparePopulationCarries";
import { preparePopulationHeroes } from "./preparePopulationHeroes";
import { preparePopulationMatrix } from "./preparePopulationMatrix";
import { preparePopulationRepresentation } from "./preparePopulationRepresentation";
import { preparePopulationStraying } from "./preparePopulationStraying";
import { preparePopulationView } from "./preparePopulationView";
import { showPopulationChunks } from "./showPopulationChunks";
import { splitPopulationChunk } from "./splitPopulationChunk";
import { tellPopulationCues } from "./tellPopulationCues";
import { tellPopulationFaults } from "./tellPopulationFaults";
import { writePopulationArrangement } from "./writePopulationArrangement";

/**
 * Build one population, whatever it repeats and however it moves.
 *
 * No member is a node of the scene. A chunk holds one batch for each prototype and
 * handedness and one mesh of it for each level of detail, so a member costs one
 * matrix, one colour and its traits. The travel and the turn of the population
 * move the group; only another spacing or layout and cues that name members write
 * matrices again. What is drawn otherwise than it was asked for is an error beside
 * the object, which carries it as a fault.
 */
export function buildPopulation(
  input: IAutoMovieRenderBuildPopulationProps,
): IAutoMovieResult<IAutoMovieRenderPopulationObject, IAutoMovieConstraintError> {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
    ): IAutoMovieResult<
      IAutoMovieRenderPopulationObject,
      IAutoMovieConstraintError
    > => {
      const population: IAutoMovieCompiledPopulation = input.population;
      const { id, anchor, facingDeg } = population;
      const errors: IAutoMovieConstraintError[] = [];
      const root: THREE.Group = new THREE.Group();
      root.name = `${POPULATION_PREFIX}${id}`;
      root.position.copy(toThreeVector(anchor));

      const drawable: IAutoMovieCompiledInstancePrototype[] = [];
      const ordered: Map<string, IAutoMovieCompiledInstancePrototype> = new Map();
      const reaches: Map<string, number> = new Map();
      const representations: Map<
        string,
        Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>
      > = new Map();
      // Prototypes and levels that name one source flatten it once.
      const prepared: Parameters<typeof preparePopulationRepresentation>[3] =
        new Map();
      const adjacent: Parameters<typeof preparePopulationRepresentation>[4] =
        input.models.size > 1 ? {} : undefined;
      for (const [index, prototype] of population.prototypes.entries()) {
        const built: ReturnType<typeof preparePopulationRepresentation> =
          preparePopulationRepresentation(
            input,
            prototype,
            index,
            prepared,
            adjacent,
          );
        if (!built.success) errors.push(...built.errors);
        if (built.value === null) continue;
        for (
          const { geometry, materials, cycle, shadows } of
          built.value.values()
        ) {
          own(geometry);
          if (materials.some((material: THREE.Material): boolean =>
            material.transparent || (isMeshPhysicalMaterial(material) && material.transmission > 0)))
            ordered.set(prototype.id, prototype);
          if (cycle !== null) {
            const sphere: THREE.Sphere = geometry.boundingSphere!;
            reaches.set(prototype.id, Math.max(
              reaches.get(prototype.id) ?? 0, sphere.center.length() + sphere.radius,
            ));
          }
          for (const material of materials) own(material);
          for (const { texture } of cycle?.takes.values() ?? []) own(texture);
          if (shadows !== null) own(shadows);
        }
        drawable.push(prototype);
        representations.set(prototype.id, built.value);
      }

      const motions = input.motions ?? [];
      const slotMotions: readonly IAutoMovieFormationSlotMotion[] =
        input.slotMotions ?? [];
      // A timed hero leaves its slot to the crowd for a part of the shot.
      const timed = population.heroes.filter(
        ({ from, to }): boolean => from !== undefined || to !== undefined,
      );
      const riders: readonly number[] = input.riders ?? [];
      const moves: boolean =
        timed.length !== 0 ||
        riders.length !== 0 ||
        [...motions, ...slotMotions].some(
          ({ formation }): boolean => formation === id,
        );
      const sampleMotion =
        AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
          motions,
          id,
        );
      const places = sampleMotion.prepareSlots(population);
      errors.push(
        ...tellPopulationCues(population, motions, representations, places.room),
      );
      const read: (slot: number) => IAutoMoviePopulationSlot =
        AutoMovieGeometryPopulationRuntime.preparePopulationSlot(
          population,
          places.rest,
        );
      const matrix: ReturnType<typeof preparePopulationMatrix> =
        preparePopulationMatrix();
      const spaced: ReturnType<typeof prepareFormationSpacingOffset> =
        prepareFormationSpacingOffset(anchor, facingDeg);
      let spacing: IAutoMovieFormationMotionState.ISpacingScale = {
        lateral: 1,
        depth: 1,
      };
      let offset: ReturnType<typeof spaced> = spaced(spacing);
      const restPoint: THREE.Vector3 = new THREE.Vector3();
      const scaleLimit: number =
        AutoMovieGeometryPopulationRuntime.maximumInstanceScale(population);
      // Narrowing the three rotated axes to Float32 adds at most the
      // Frobenius norm of the rounding errors. Each column has length
      // at most scaleLimit, with half a subnormal step per component.
      const largest: number = scaleLimit + Math.sqrt(3) * scaleLimit * INSTANCE_PRECISION.relative +
        1.5 * INSTANCE_PRECISION.subnormal;
      // The bounds hold the places alone, so a model reaches past them.
      const restPadding: number = population.projectionRadius * largest;

      // Each swatch is read once by the transfer function of the models' own
      // colours. That of three depends on a global switch of the host.
      const paints: Map<string, THREE.Color> = new Map();
      function paint(swatch: string): THREE.Color {
        let color: THREE.Color | undefined = paints.get(swatch);
        if (color === undefined) {
          const { r, g, b } = AutoMovieGeometryMath.srgbHexToLinearColor(swatch);
          color = new THREE.Color(r, g, b);
          paints.set(swatch, color);
        }
        return color;
      }
      function tellFlat({ slot, scale3 }: IAutoMoviePopulationSlot): void {
        const { layout, blocks, variation } = population;
        const field: string =
          layout.kind === "explicit" && (blocks?.length ?? 0) === 0
            ? `layout.transforms[${slot}].scale`
            : variation.scale3 === undefined
              ? "variation.scale"
              : "variation.scale3";
        errors.push({
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: `$input.population.${field}`,
          value: scale3,
          expected: "A scale that is not zero on any axis",
          reason: `Population "${id}" slot ${slot} is flat and is not drawn.`,
          fix: "Give each axis a scale other than zero, or hide the slot.",
        });
      }

      const drawn: Set<string> = new Set();
      const chunks: IPopulationChunk[] = population.chunks.map(
        (runtime): IPopulationChunk => {
          let padding: number = restPadding;
          const batches: IPopulationBatch[] = splitPopulationChunk(
            runtime,
            drawable,
            ordered,
            read,
            tellFlat,
          ).map(({ prototype, mirrored, slots }): IPopulationBatch => {
            drawn.add(prototype.id);
            const reach: number | undefined = reaches.get(prototype.id);
            if (reach !== undefined) padding = Math.max(padding, reach * largest);
            return {
              mirrored,
              projectionRadius: Math.max(prototype.projectionRadius, reach ?? 0) * largest,
              ordered: ordered.has(prototype.id),
              count: slots.length,
              lod: prototype.lod,
              tiers: buildPopulationBatch({
                root,
                population,
                chunk: runtime.index,
                prototype,
                ordered: ordered.has(prototype.id),
                mirrored,
                slots,
                representations: representations.get(prototype.id)!,
                paint,
                matrix: (slot): THREE.Matrix4 =>
                  matrix(
                    slot,
                    null,
                    restPoint.copy(slot.position).sub(anchor),
                    mirrored,
                  ),
                own,
              }),
              members: moves
                ? slots.map((slot): IPopulationMember => {
                    const place = places.prepareMember(slot.slot, slot.position);
                    return { slot, place, standing: place.stand(null) };
                  })
                : [],
              selected: null,
              removed: 0,
            };
          });
          const restRadius: number = boundsRadius(
            runtime.bounds,
            runtime.centroid,
          );
          return {
            runtime,
            center: toThreeVector(runtime.centroid).sub(root.position),
            restRadius,
            padding,
            memberScale: largest,
            radius: restRadius,
            exceptionRadius: 0,
            batches,
          };
        },
      );
      const batches: readonly IPopulationBatch[] = chunks.flatMap(
        (chunk): readonly IPopulationBatch[] => chunk.batches,
      );
      const exceptions: ISlotException[] = findSlotExceptions(
        chunks,
        slotMotions,
        id,
        timed,
        riders,
      );
      const placeHeroes: ReturnType<typeof preparePopulationHeroes> =
        preparePopulationHeroes(input);
      const turnOffset =
        AutoMovieGeometryPopulationFormation.prepareRotateFormationLocalOffset(
          facingDeg,
        );
      // Levels that share a source share its motion, written once for a picture.
      const cadence =
        AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments(
          motions,
          id,
        );
      const applyCadence: ((t: number) => void)[] = [
        ...new Set(
          [...representations.values()].flatMap((tiers) =>
            [...tiers.values()].flatMap(({ cycle }) =>
              cycle === null ? [] : [cycle],
            ),
          ),
        ),
      ].map((cycle) => prepareApplyFormationClipCadence(cycle, cadence));

      const stats: IAutoMovieRenderPopulationStats = {
        visible: noneVisible(drawable.flatMap(({ lod }) => lod)),
        visibleHeroes: 0,
        culled: 0,
        removed: 0,
        hidden:
          population.anonymousCount -
          batches.reduce((sum, { count }): number => sum + count, 0),
        heroes: population.heroes.length,
      };
      const projection: THREE.Matrix4 = new THREE.Matrix4();
      const frustum: THREE.Frustum = new THREE.Frustum();
      const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
      const tilt: THREE.Quaternion = new THREE.Quaternion();
      const exceptedSlots: ReadonlySet<number> = new Set(
        exceptions.map(({ member }): number => member.slot.slot),
      );
      let reform: ReturnType<typeof sampleMotion>["reform"] = null;
      let disposed: boolean = false;
      let disposalFailure: IPrimaryFailure | undefined;
      const value: IAutoMovieRenderPopulationObject = {
        object: root,
        stats,
        straying: preparePopulationStraying({
          anchor,
          chunks,
          exceptions,
          riders,
          motion: sampleMotion,
        }),
        dispose(): void {
          if (disposed) {
            if (disposalFailure !== undefined) throw disposalFailure.error;
            return;
          }
          disposed = true;
          const meshes: THREE.InstancedMesh[] = batches.flatMap(({ tiers }) => [
            ...tiers.values(),
          ]);
          // A released batch no longer certifies whom an instance shows.
          for (const mesh of meshes) INSTANCE_PICK_SOURCES.delete(mesh);
          try {
            reportSceneRetirement([
              (): void => void root.removeFromParent(),
              ...meshes.flatMap((mesh): (() => void)[] => [
                (): void => mesh.geometry.dispose(),
                (): void => void mesh.dispose(),
              ]),
              (): void =>
                disposeFormationRepresentations(
                  [...representations.values()].flatMap((tiers) => [
                    ...tiers.values(),
                  ]),
                ),
              (): void => void root.clear(),
            ]);
            representations.clear();
            chunks.length = 0;
            exceptions.length = 0;
          } catch (error) {
            disposalFailure = { error };
            throw error;
          }
        },
        update(camera, viewportHeight, second, heroSources, carried): void {
          const t: number = second ?? 0;
          if (disposed) throw new Error(`Population "${id}" is disposed.`);
          const { motion, arrangement } = sampleMotion.sample(t);
          for (const apply of applyCadence) apply(t);

          root.position.copy(anchor).add(motion.translation);
          root.quaternion.setFromAxisAngle(
            up,
            THREE.MathUtils.degToRad(motion.facingOffsetDeg),
          );
          if (motion.tilt !== undefined)
            root.quaternion.premultiply(tilt.copy(motion.tilt));

          const { lateral, depth } = motion.spacingScale;
          const rearranged: boolean =
            !Object.is(lateral, spacing.lateral) ||
            !Object.is(depth, spacing.depth) ||
            motion.reform?.layout !== reform?.layout ||
            motion.reform?.fromLayout !== reform?.fromLayout ||
            !Object.is(motion.reform?.progress, reform?.progress);
          if (rearranged) {
            const translateOnly: boolean =
              arrangement === null &&
              ((population.lean ?? 0) === 0 || reform === null);
            spacing = { lateral, depth };
            reform = motion.reform;
            offset = spaced(spacing);
            writePopulationArrangement(
              chunks,
              arrangement,
              spacing,
              offset,
              matrix,
              exceptedSlots,
              translateOnly,
            );
          }
          placeSlotExceptions(
            exceptions,
            t,
            rearranged,
            offset,
            turnOffset,
            matrix,
            carried === undefined || carried.length === 0
              ? undefined
              : preparePopulationCarries(root, carried),
          );

          updateWorldPlacement(root, true);
          updateWorldPlacement(camera);
          const view: ReturnType<typeof preparePopulationView> =
            preparePopulationView(camera, viewportHeight);
          frustum.setFromProjectionMatrix(
            projection.multiplyMatrices(
              view.projectionMatrix,
              camera.matrixWorldInverse,
            ),
          );
          for (const tier of Object.keys(stats.visible))
            stats.visible[tier] = 0;
          stats.culled = 0;
          stats.removed = 0;
          stats.visibleHeroes = placeHeroes(motion, frustum, heroSources, t);
          showPopulationChunks(
            root,
            chunks,
            frustum,
            view,
            stats,
          );
        },
      };
      if (errors.length === 0) return { success: true, value };
      tellPopulationFaults(root, errors);
      return { success: false, value, errors };
    },
  );
}
