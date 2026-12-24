import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieModel,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieWind,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderMotionPlayer } from "../../scene/mesh/IAutoMovieRenderMotionPlayer";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import type { IAutoMovieRenderMorphUploadStats } from "../../scene/skeletal/IAutoMovieRenderMorphUploadStats";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IRebindableApplyPose } from "../skeletal-pose/IRebindableApplyPose";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { prepareRebindableApplyPose } from "../skeletal-pose/prepareRebindableApplyPose";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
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
import { mountModelLeaves } from "./mountModelLeaves";
import { mountModelTemplate } from "./mountModelTemplate";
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
): IAutoMovieRenderPreparedModel {
  const shared: IOwnedResource[] = [];
  const template: IModelTemplate = constructOwnedSceneResources(
    (own): IModelTemplate =>
      buildModelTemplate(model, resolveTexture, (resource) => {
        shared.push(resource);
        return own(resource);
      }),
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
        template.parts.flatMap((part): THREE.BufferGeometry[] =>
          part.geometry === null
            ? []
            : [part.geometry, ...part.regions.map((region) => region.geometry)],
        ),
      );
    },
    instantiate(
      jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
      restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    ): IAutoMovieRenderModelInstance {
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
        skeletonHelpers,
        rollHelpers,
        skeletons,
        shapeParts,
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
        ...[...skeletonHelpers.values()].flatMap((frame): THREE.Object3D[] => [
          frame,
          readHelperSkinBone(frame) ?? frame,
        ]),
        ...rollHelpers.map(({ bone }): THREE.Object3D => bone),
        ...template.parts.flatMap((part): THREE.Object3D[] =>
          part.geometry === null
            ? []
            : (part.partSkin?.joints ?? []).flatMap((id): THREE.Object3D[] => {
                const joint: THREE.Object3D | undefined = parts.get(id);
                return joint === undefined ? [] : [joint];
              }),
        ),
      ]);

      const rest: ReturnType<typeof prepareModelRest> = prepareModelRest(built);
      /** The skeleton with the rests of the shape that is drawn now. */
      let skeleton: IAutoMovieSkeleton | null = model.skeleton;
      const poseWriter: IRebindableApplyPose | null =
        model.skeleton === null
          ? null
          : prepareRebindableApplyPose(
              built,
              model.skeleton,
              jointAxes,
              restFrames,
              {
                ...(built.expressionJoints && { expressionJoints: built.expressionJoints }),
                ...(built.visemeJoints && { visemeJoints: built.visemeJoints }),
                ...(built.lookAt && { lookAt: built.lookAt }),
                ...(built.facialChannels && { facialChannels: built.facialChannels }),
                visemeTargets: built.visemeTargets === true,
              },
            );
      const shapeRig: IPreparedShapeRig | null =
        model.skeleton === null
          ? null
          : {
              skeleton: model.skeleton,
              bones,
              frames: skeletonHelpers,
              rollHelpers,
              skeletons,
              rebind: (
                patched: IAutoMovieSkeleton,
                nextRestFrames?: Readonly<
                  Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
                >,
              ): void => {
                skeleton = patched;
                poseWriter!.rebind(patched, nextRestFrames);
              },
            };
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
      const ownedLeaves: Set<IAutoMovieRenderLeavesObject> = new Set();
      /** What stops each motion that is still being prepared. */
      const preparing: Set<() => void> = new Set();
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
          pose: IAutoMoviePose,
          onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
        ): AutoMovieHumanoidBone[] {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to apply a pose to`,
            );
          return poseWriter.apply(pose, onContact);
        },
        applySample(sample: IAutoMovieMotionSample): void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to apply a sample to`,
            );
          poseWriter.play(sample);
        },
        prepareMotion(
          motion: IAutoMovieRenderModelMotion,
          workers?: IAutoMovieRenderSkinWorkers,
        ): IAutoMovieRenderMotionPlayer {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to prepare a motion for`,
            );
          const prepared: ReturnType<typeof poseWriter.prepare> =
            poseWriter.prepare(motion, workers);
          const solved: number = shapeRevision;
          preparing.add(prepared.stop);
          return Object.assign(
            (sample: IAutoMovieMotionSample, second: number): void => {
              if (instanceDisposed || shapeRevision !== solved)
                instance.applySample(sample);
              else prepared.play(sample, second);
            },
            {
              done: prepared.done.finally((): void => {
                preparing.delete(prepared.stop);
              }),
              ready: prepared.ready,
            },
          );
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
          rest(skeleton);
          const { object, bare, silent, write, prepare }: IAutoMovieRenderBodyBinding =
            bindStagedBody(built, body, (resource): void => void owned.push(resource));
          return {
            object,
            bare,
            silent,
            write: (sample): void => {
              admit();
              write(sample);
            },
            prepare: (motion, workers): IAutoMovieRenderBodyPlayer => {
              admit();
              const player: IAutoMovieRenderBodyPlayer = prepare(motion, workers);
              const solved: number = shapeRevision;
              preparing.add(player.stop);
              return {
                ...player,
                done: player.done.finally((): void => {
                  preparing.delete(player.stop);
                }),
                write: (sample, second, side): void => {
                  admit();
                  // Keys of another shape are not laid on this one.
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
        leaves(wind: IAutoMovieWind): IAutoMovieRenderLeavesObject {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          const mounted: IAutoMovieRenderLeavesObject = mountModelLeaves({
            model: model.id,
            object: group,
            stems: model.stems ?? {},
            parts,
            wind,
          });
          const handle: IAutoMovieRenderLeavesObject = {
            apply: mounted.apply,
            dispose: (): void => {
              ownedLeaves.delete(handle);
              mounted.dispose();
            },
          };
          ownedLeaves.add(handle);
          return handle;
        },
        dispose(): void {
          if (instanceDisposed) return;
          instanceDisposed = true;
          for (const stop of preparing) stop();
          for (const leaves of [...ownedLeaves]) leaves.dispose();
          liveInstances.delete(instance);
          group.removeFromParent();
          for (const layout of ownedMorphLayouts) layout.dispose();
          for (const geo of ownedContactGeometries) geo.dispose();
          for (const resource of owned) resource.dispose();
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
      for (const inst of [...liveInstances]) inst.dispose();
      disposed = true;
      for (const tpl of template.parts) {
        if (tpl.geometry === null || tpl.joints === undefined) continue;
        delete tpl.joints.skinSnapshot;
        for (const region of tpl.regions) delete region.joints.skinSnapshot;
      }
      for (const resource of shared) resource.dispose();
    },
  };
}
