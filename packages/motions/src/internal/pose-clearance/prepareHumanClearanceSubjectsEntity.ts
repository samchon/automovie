import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_PERFORMANCE_PROP_MATERIAL,
} from "../../perform/internal/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type {
  IHumanPerformancePropMaterialReader,
} from "../../perform/internal/IHumanPerformancePropMaterialReader";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import type { IHumanClearanceSubjectReader } from "./IHumanClearanceSubjectReader";
import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { humanClearanceSubjectsPerformerOf } from "../../compose/internal/humanClearanceSubjectsPerformerOf";
import { humanClearanceSubjectsPropOf } from "./humanClearanceSubjectsPropOf";

/*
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
    const place = prepareHumanColliderPlacementPlace(
      segments,
      (_, index): number => index,
    );
    const readBones = performer.prepareBones(bones);
    return {
      profile: segments,
      read: (t: number): IHumanClearanceSubjectsLaid => ({
        clear: place(readBones(t)),
        external: [],
      }),
    };
  }
  const prop: IHumanPerformancePropMaterialReader | undefined =
    humanClearanceSubjectsPropOf(context, id);
  if (prop === undefined) throw missing(id);
  const rest: readonly IAutoMoviePhysicalShape[] | undefined = prop.prop.shapes;
  const fixed: boolean =
    prop.snapshot === undefined ||
    prop[HUMAN_PERFORMANCE_PROP_MATERIAL]?.fixed === true;
  function prepareShapes(
    shapes: readonly IAutoMoviePhysicalShape[] | undefined,
  ): readonly Omit<IAutoMovieMotionHumanColliders.IExternal, "pose">[] {
    if (shapes === undefined || shapes.length === 0) throw missing(id);
    return shapes.map((shape: IAutoMoviePhysicalShape) => ({
      subject: id,
      part: shape.id,
      shapes: [shape],
    }));
  }
  const profile = fixed ? prepareShapes(rest) : undefined;
  return {
    ...(profile === undefined ? {} : { profile }),
    read: (t: number): IHumanClearanceSubjectsLaid => {
      const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
        fixed ? undefined : prop.snapshot?.(t);
      const rows = profile ?? prepareShapes(snapshot?.posed.shapes ?? rest);
      const pose: IAutoMovieRigidTransform = snapshot?.frame ?? prop.frame(t);
      return {
        clear: [],
        external: rows.map(
          (row): IAutoMovieMotionHumanColliders.IExternal => ({ ...row, pose }),
        ),
      };
    },
  };
}

function missing(id: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "subjects",
    value: id,
    reason: `${id} has no colliders the performance places, so no clearance to it can be measured`,
    fix: "name a performer, or a prop that declares collider shapes",
  });
}
