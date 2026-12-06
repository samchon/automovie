import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanFrameDelay } from "./HumanFrameDelay";
import { prepareHumanPerformerReferenceReader } from "./prepareHumanPerformerReferenceReader";
import { readHumanFramePerformer as performerOf } from "./readHumanFramePerformer";

/**
 * Another performer's or a prop's reader. A subject the context knows as a
 * performer is read as one; any other is read as a prop, whose reader refuses
 * a subject the performance does not place.
 */
export function prepareHumanFrameScopeOther(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
  delay: HumanFrameDelay,
): IAutoMovieMotionEntityReader {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, entity);
  if (performer !== undefined)
    return prepareHumanPerformerReferenceReader(entity, performer, delay);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  return {
    entity,
    root: (t: number): IAutoMovieRigidTransform => prop.frame(t),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const own: ((t: number) => IAutoMovieRigidTransform) | undefined =
        prop.prepareSite?.(site);
      if (own !== undefined)
        return (t: number): IAutoMovieRigidTransform => own(t);
      // A prop placed without a site reader is rigid: its declared
      // affordance's frame rides its displayed frame.
      const declared: IAutoMovieAffordance | undefined =
        prop.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === site,
        );
      if (declared === undefined) {
        const point: IAutoMovieVector3 | undefined = prop.prop.points[site]?.point;
        if (point === undefined)
          throw new Error(`The prop ${entity} reads no site ${site}`);
        return (t: number): IAutoMovieRigidTransform => {
          const frame: IAutoMovieRigidTransform = prop.frame(t);
          return {
            position: AutoMovieEngineRigidTransform.preparePoint(frame)(point),
            rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
          };
        };
      }
      return (t: number): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = prop.frame(t);
        return {
          position: AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              declared.frame.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              frame.rotation,
              declared.frame.rotation,
            ),
          ),
        };
      };
    },
    segment: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    rate: (): (() => null) => (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (t: number): boolean => prop.restsThrough?.(t) ?? false,
  };
}
