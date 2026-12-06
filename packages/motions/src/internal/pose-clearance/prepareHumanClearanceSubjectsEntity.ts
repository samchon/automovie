import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanPerformerReader, IAutoMovieMotionHumanPropReader, IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "../material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type { IHumanPerformancePropMaterialReader } from "../material-contact/site/IHumanPerformancePropMaterialReader";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanClearanceSubjectReader } from "./IHumanClearanceSubjectReader";
import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { humanClearanceSubjectsPerformerOf } from "./humanClearanceSubjectsPerformerOf";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import { prepareHumanClearanceSubjectsEntityMissing as missing } from "./prepareHumanClearanceSubjectsEntityMissing";

/**
 * Bind another entity's collider profile on first demand. Only its pose or
 * externally posed material is read at a film second.
 */
export function prepareHumanClearanceSubjectsEntity(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IHumanClearanceSubjectReader {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    humanClearanceSubjectsPerformerOf(context, id);
  if (performer !== undefined) {
    const { bones, segments } = performer.body.colliders;
    const place: ReturnType<typeof prepareHumanColliderPlacementPlace> =
      prepareHumanColliderPlacementPlace(
      segments,
      (_, index): number => index,
    );
    const readBones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
      performer.prepareBones(bones);
    return {
      profile: segments,
      read: (t: number): IHumanClearanceSubjectsLaid => ({
        clear: place(readBones(t)),
        external: [],
      }),
    };
  }
  const prop: IHumanPerformancePropMaterialReader | undefined =
    readHumanFrameProp(context, id);
  if (prop === undefined) throw missing(id);
  const rest: readonly IAutoMoviePhysicalShape[] | undefined = prop.prop.shapes;
  const fixed: boolean =
    prop.snapshot === undefined ||
    prop[HUMAN_PERFORMANCE_PROP_MATERIAL]?.fixed === true;
  function prepareShapes(
    shapes: readonly IAutoMoviePhysicalShape[] | undefined,
  ): readonly Omit<IAutoMovieMotionHumanColliders.IExternal, "pose">[] {
    if (shapes === undefined || shapes.length === 0) throw missing(id);
    return shapes.map(
      (
        shape: IAutoMoviePhysicalShape,
      ): Omit<IAutoMovieMotionHumanColliders.IExternal, "pose"> => ({
      subject: id,
      part: shape.id,
      shapes: [shape],
    }));
  }
  const profile:
    | readonly Omit<IAutoMovieMotionHumanColliders.IExternal, "pose">[]
    | undefined = fixed ? prepareShapes(rest) : undefined;
  return {
    ...(profile === undefined ? {} : { profile }),
    read: (t: number): IHumanClearanceSubjectsLaid => {
      const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
        fixed ? undefined : prop.snapshot?.(t);
      const rows: readonly Omit<IAutoMovieMotionHumanColliders.IExternal, "pose">[] =
        profile ?? prepareShapes(snapshot?.posed.shapes ?? rest);
      const pose: IAutoMovieRigidTransform = snapshot?.frame ?? prop.frame(t);
      return {
        clear: [],
        external: rows.map(
          (
            row: Omit<IAutoMovieMotionHumanColliders.IExternal, "pose">,
          ): IAutoMovieMotionHumanColliders.IExternal => ({ ...row, pose }),
        ),
      };
    },
  };
}
