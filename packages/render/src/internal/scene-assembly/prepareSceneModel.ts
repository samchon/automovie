import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMoviePartReader,
  IAutoMovieRigPose,
  IAutoMovieWind,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderLookUpdate } from "../../scene/mesh/IAutoMovieRenderLookUpdate";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderPreparedModelOptions } from "../../scene/mesh/IAutoMovieRenderPreparedModelOptions";
import type { IAutoMovieRenderWindBendObject } from "../../scene/mesh/IAutoMovieRenderWindBendObject";
import type { IAutoMovieRenderMorphUploadStats } from "../../scene/skeletal/IAutoMovieRenderMorphUploadStats";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IRebindableApplyPose } from "../skeletal-pose/IRebindableApplyPose";
import { applyPartReaderWebs } from "../skeletal-pose/applyPartReaderWebs";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { prepareRebindableApplyPose } from "../skeletal-pose/prepareRebindableApplyPose";
import type { IModelTemplate } from "./IModelTemplate";
import type { IMountedModel } from "./IMountedModel";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { buildModelTemplate } from "./buildModelTemplate";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";
import { measureDetachedGpuBytes } from "./measureDetachedGpuBytes";
import { measureMorphUploadStats } from "./measureMorphUploadStats";
import { mountModelTemplate } from "./mountModelTemplate";
import { mountModelWindBend } from "./mountModelWindBend";
import { prepareApplyLook } from "./prepareApplyLook";
import { prepareApplyShape } from "./prepareApplyShape";
import { prepareModelRest } from "./prepareModelRest";

/**
 * Prepare an immutable render model template whose geometries, bind buffers,
 * morph deltas and materials are constructed once and shared across any number
 * of independent posed instances (#3183).
 *
 * What the instances share is {@link buildModelTemplate}'s, and what each has
 * alone is {@link mountModelTemplate}'s; a single placement uses the same two.
 */
export function prepareSceneModel(
  model: IAutoMovieModel,
  resolveTexture?: AutoMovieRenderTextureResolver,
  options?: IAutoMovieRenderPreparedModelOptions,
): IAutoMovieRenderPreparedModel {
  const shared: IOwnedResource[] = [];
  const template: IModelTemplate = constructOwnedSceneResources(
    (own): IModelTemplate =>
      buildModelTemplate(
        model,
        resolveTexture,
        (resource) => {
          shared.push(resource);
          return own(resource);
        },
        options?.drawingGroups ?? model.drawingGroups,
      ),
  );
  const { geometryFindings, morphBytes }: IModelTemplate = template;

  let disposed: boolean = false;
  const liveInstances: Set<IAutoMovieRenderModelInstance> = new Set();

  return {
    ...(geometryFindings.size === 0 ? {} : { geometryFindings }),
    get id(): string {
      return model.id;
    },
    get disposed(): boolean {
      return disposed;
    },
    get liveInstanceCount(): number {
      return liveInstances.size;
    },
    get morphBytes(): number {
      return morphBytes;
    },
    get morphUploadStats(): IAutoMovieRenderMorphUploadStats {
      return measureMorphUploadStats(
        [
          ...new Set(
            template.parts.flatMap((part): THREE.BufferGeometry[] =>
              part.geometry === null
                ? []
                : [
                    part.geometry,
                    ...part.regions.map((region) => region.geometry),
                  ],
            ),
          ),
        ],
      );
    },
    instantiate(): IAutoMovieRenderModelInstance {
      if (disposed)
        throw new Error(
          `IAutoMovieRenderPreparedModel "${model.id}" has been disposed`,
        );
      const ownedContactGeometries: THREE.BufferGeometry[] = [];
      const ownedMorphLayouts: ISparseMorphLayout[] = [];
      const owned: IOwnedResource[] = [];
      const {
        built,
        bones,
        skeletons,
        shapeParts,
        drivenMaterials,
      }: IMountedModel = constructOwnedSceneResources((own): IMountedModel => {
        own({
          dispose: (): void => {
            for (const geo of ownedContactGeometries) geo.dispose();
          },
        });
        return mountModelTemplate(
          model,
          template,
          (resource) => {
            owned.push(resource);
            return own(resource);
          },
          ownedContactGeometries,
        );
      });
      const { object: group, parts }: IAutoMovieRenderModelObject = built;
      // The pose writer moves the bones, and any writer the joint parts.
      freezeStaticSceneTransforms(group, [
        ...bones.values(),
        ...template.parts.flatMap((part): THREE.Object3D[] =>
          part.geometry === null
            ? []
            : (part.partSkin?.joints ?? []).flatMap((id): THREE.Object3D[] => {
                const joint: THREE.Object3D | undefined = parts.get(id);
                return joint === undefined ? [] : [joint];
              }),
        ),
      ]);

      let currentRest: IModelTemplate["rest"] = template.rest;
      let currentPoser: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser | undefined;
      const rest: ReturnType<typeof prepareModelRest> = prepareModelRest(built, () => currentRest);
      /** A model that only a staging moves needs none. */
      let poseWriter: IRebindableApplyPose | null = null;
      const shapeRig: IPreparedShapeRig | null = model.rig
        ? {
            rig: model.rig,
            rest: template.rest!,
            bones,
            skeletons,
            rebind: (rig, poser, nextRest): void => {
              built.rig = rig;
              currentRest = nextRest;
              currentPoser = poser;
              poseWriter?.rebind(rig, poser);
            },
            replaceRig: (rig): void => {
              built.rig = rig;
            },
          }
        : null;
      let shapeRevision: number = 0;
      const shapeFn: (shape: IAutoMovieRenderShapeUpdate) => void =
        prepareApplyShape(
          group,
          shapeParts,
          ownedContactGeometries,
          ownedMorphLayouts,
          shapeRig,
          (): IAutoMovieRenderDetachedGpuBytes =>
            measureDetachedGpuBytes(shapeParts, ownedMorphLayouts),
          (): void => {
            ++shapeRevision;
          },
        );

      let instanceDisposed: boolean = false;
      const ownedLookMaterials: Set<THREE.MeshStandardMaterial> = new Set();
      let lookFn: ((update: IAutoMovieRenderLookUpdate) => void) | null = null;
      const ownedWindBends: Set<IAutoMovieRenderWindBendObject> = new Set();
      const instance: IAutoMovieRenderModelInstance = {
        get model(): IAutoMovieRenderModelObject {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return built;
        },
        get disposed(): boolean {
          return instanceDisposed;
        },
        get detachedGpuBytes(): IAutoMovieRenderDetachedGpuBytes {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return measureDetachedGpuBytes(shapeParts, ownedMorphLayouts);
        },
        get shapeRevision(): number {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return shapeRevision;
        },
        applyPose(
          pose: IAutoMovieRigPose,
          onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
        ): ReturnType<IAutoMovieRenderModelInstance["applyPose"]> {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (built.rig === undefined)
            throw new Error(
              `model "${model.id}" has no rig to apply a pose to`,
            );
          poseWriter ??= prepareRebindableApplyPose(
            built,
            built.rig,
            (resource): void => void owned.push(resource),
            currentPoser,
          );
          return poseWriter.apply(pose, onContact);
        },
        bindBody(body: IAutoMovieRenderBody): IAutoMovieRenderBodyBinding {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          const bound: number = shapeRevision;
          function admit(): void {
            if (instanceDisposed)
              throw new Error("IAutoMovieRenderModelInstance has been disposed");
            if (shapeRevision !== bound)
              setDrawFault(group, {
                code: "rig-stale",
                message: `The body of model "${model.id}" is drawn by the rig of an earlier shape. Bind the rig of the shape that is drawn.`,
              });
          }
          clearDrawFaults(group, "rig-stale");
          rest();
          const { object, bare, silent, carrier, write, prepare }: IAutoMovieRenderBodyBinding =
            bindStagedBody(built, body, (resource): void => void owned.push(resource));
          return {
            object,
            bare,
            silent,
            // Another shape can have put the nodes elsewhere in their links.
            carrier: (node): string | null => shapeRevision === bound ? carrier(node) : null,
            write:(sample): void => {
              admit();
              write(sample);
            },
            prepare: (motion, skins): IAutoMovieRenderBodyPlayer => {
              admit();
              // A report can edit the shape before preparation returns.
              const solved: number = shapeRevision;
              const player: IAutoMovieRenderBodyPlayer = prepare(motion, solved === bound ? skins : undefined);
              return {
                ...player,
                carrier: (node): string | null =>
                  shapeRevision === bound && shapeRevision === solved ? player.carrier(node) : null,
                write: (sample, second, side): void => {
                  admit();
                  // Surfaces of another shape are not laid on this one.
                  if (shapeRevision !== solved) write(sample);
                  else player.write(sample, second, side);
                },
              };
            },
          };
        },
        applyShape(shape: IAutoMovieRenderShapeUpdate): void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          shapeFn(shape);
        },
        applyLook(update: IAutoMovieRenderLookUpdate): void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          lookFn ??= prepareApplyLook(
            model,
            template,
            built,
            drivenMaterials,
            resolveTexture,
            ownedLookMaterials,
          );
          lookFn(update);
        },
        applyWebs(
          reader: Pick<IAutoMoviePartReader, "webs">,
          values: Readonly<Record<string, number>>,
          onDiagnostics?: IAutoMovieRenderShapeUpdate["onDiagnostics"],
        ) {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return applyPartReaderWebs(
            model.id,
            built,
            shapeFn,
            reader,
            values,
            onDiagnostics,
          );
        },
        windBend(wind: IAutoMovieWind): IAutoMovieRenderWindBendObject {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          const mounted: IAutoMovieRenderWindBendObject = mountModelWindBend({
            model: model.id,
            object: group,
            stems: model.stems ?? {},
            parts,
            wind,
          });
          const handle: IAutoMovieRenderWindBendObject = {
            apply: mounted.apply,
            dispose: (): void => {
              ownedWindBends.delete(handle);
              mounted.dispose();
            },
          };
          ownedWindBends.add(handle);
          return handle;
        },
        dispose(): void {
          if (instanceDisposed) return;
          instanceDisposed = true;
          liveInstances.delete(instance);
          // One resource that refuses keeps none of the others.
          restoreRenderModeState([
            (): void => void group.removeFromParent(),
            ...[
              ...ownedWindBends,
              ...ownedLookMaterials,
              ...ownedMorphLayouts,
              ...ownedContactGeometries,
              ...owned,
            ].map((resource): (() => void) => (): void => resource.dispose()),
          ]);
        },
      };
      liveInstances.add(instance);
      return instance;
    },
    dispose(force: boolean = false): void {
      if (disposed) return;
      if (liveInstances.size > 0 && !force)
        throw new Error(
          `cannot dispose prepared model "${model.id}" while ${liveInstances.size} instance(s) remain live`,
        );
      disposed = true;
      for (const tpl of template.parts) {
        if (tpl.geometry === null || tpl.joints === undefined) continue;
        delete tpl.joints.skinSnapshot;
        for (const region of tpl.regions) delete region.joints.skinSnapshot;
      }
      restoreRenderModeState(
        [...liveInstances, ...shared].map(
          (resource): (() => void) => (): void => resource.dispose(),
        ),
      );
    },
  };
}
