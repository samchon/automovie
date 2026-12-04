import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetWorn,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareFirstHumanBinding,
} from "../../authoring/internal/prepareFirstHumanBinding";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityReader } from "./IEntityReader";
import { NOWHERE } from "./NOWHERE";

/**
 * Place a prop on the wearer's displayed bone through its authored offset.
 * Express a sampled site in the prop's frame at the same film second before composing.
 * A holder or mount takes precedence over wear.
 */
export function prepareWornFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetWorn,
): IEntityStage {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.prop);
  const wear: IAutoMovieMotionHumanProp.IWorn | undefined = reader.prop.worn;
  const refuse = (film: number): AutoMovieMotionHumanRefusal =>
    new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "target.prop",
      value: target.prop,
      reason: `nobody wears ${target.prop} at ${film} s`,
      fix: "put the prop on in an earlier action, or name it held or by its root",
    });
  if (wear === undefined) {
    const read: IEntityReader = {
      shape: { type: "world", transform: NOWHERE },
      at: (film: number): never => {
        throw refuse(film);
      },
    };
    return (): IEntityReader => read;
  }
  const bone: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget.IEntity> =
    {
      type: "offset",
      of: {
        type: "link",
        ...(wear.subject === context.subject ? {} : { entity: wear.subject }),
        link: wear.bone,
      },
      transform: wear.offset,
    };
  const site: string | undefined = target.site;
  const prepareSite =
    site === undefined
      ? undefined
      : prepareFirstHumanBinding(() => reader.prepareSite?.(site));
  const read: IEntityReader = {
    shape:
      site === undefined
        ? bone
        : { type: "offset", of: bone, transform: NOWHERE },
    at: (film: number): IAutoMovieMotionFrameTarget.IEntity => {
      if (
        reader.holderAt?.(film) !== undefined ||
        reader.mountAt?.(film) !== undefined
      )
        throw refuse(film);
      if (site === undefined) return bone;
      const point: IAutoMovieRigidTransform | undefined =
        prepareSite?.()?.(film);
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "target.site",
          value: site,
          reason: `${target.prop} has no site ${site}`,
          fix: "name a site the prop declares, or its origin",
        });
      return {
        type: "offset",
        of: bone,
        transform: AutoMovieEngineRigidTransform.prepareRelative(
          reader.frame(film),
        )(point),
      };
    },
  };
  return (): IEntityReader => read;
}
