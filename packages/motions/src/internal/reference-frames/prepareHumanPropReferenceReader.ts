import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readKeyboardKeyFrame } from "../device-touch/human-typing-passage/readKeyboardKeyFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanPropFrameReader } from "./IHumanPropFrameReader";

/**
 * Bind a known prop without looking its name up again in the performer registry.
 * Articulated sites supply their own findings. Rigid sites use the displayed root.
 */
export function prepareHumanPropReferenceReader(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
  prop: IAutoMovieMotionHumanPropReader,
): IHumanPropFrameReader {
  type CheckedSite = ReturnType<IHumanPropFrameReader["prepareSite"]>;
  type Site = (t: number) => IAutoMovieRigidTransform;
  function rawSite(site: string): Site | undefined {
    // A prop placed without a site reader is rigid: its declared
    // affordance's frame rides its displayed frame.
    const declared: IAutoMovieAffordance | undefined =
      prop.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === site,
      );
    if (declared === undefined) {
      const point: IAutoMovieVector3 | undefined = prop.prop.points[site]?.point;
      if (point === undefined) return undefined;
      return (t: number): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = prop.frame(t);
        return {
          position: AutoMovieCoreRigidTransform.preparePoint(frame)(point),
          rotation: AutoMovieCoreQuaternion.normalize(frame.rotation),
        };
      };
    }
    return (t: number): IAutoMovieRigidTransform => {
      const frame: IAutoMovieRigidTransform = prop.frame(t);
      return {
        position: AutoMovieCoreVector3.add(
          frame.position,
          AutoMovieCoreQuaternion.rotateVector(
            frame.rotation,
            declared.frame.translation,
          ),
        ),
        rotation: AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            frame.rotation,
            declared.frame.rotation,
          ),
        ),
      };
    };
  }
  return {
    type: "prop",
    entity,
    prepareSite(site: string): CheckedSite {
      if (prop.prepareSite !== undefined) return prop.prepareSite(site);
      const raw: Site | undefined = rawSite(site);
      if (raw !== undefined)
        return (film: number): ReturnType<CheckedSite> => ({
          success: true,
          value: raw(film),
        });
      const keyboard = (t: number): ReturnType<CheckedSite> | undefined =>
        readKeyboardKeyFrame(prop.prop, prop.frame(t), site, t);
      return (film: number): ReturnType<CheckedSite> =>
        keyboard(film) ?? refuseHumanMotion(
          {
            performer: context.subject,
            kind: "affordance",
            axis: "target.site",
            value: site,
            reason: entity + " has no site " + site,
            fix: "name a declared point or affordance on the prop",
          },
          film,
        );
    },
    root: (t: number): IAutoMovieRigidTransform => prop.frame(t),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string): Site => {
      const raw: Site | undefined = rawSite(site);
      if (raw === undefined)
        throw new Error("Unknown site " + site + " on prop " + entity);
      return raw;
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
