import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePlanarGeometry,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePlanarPoint,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanMaterialContactPerimeter } from "../material-contact/geometry/humanMaterialContactPerimeter";
import { HUMAN_ON_TOP_LEVEL } from "./HUMAN_ON_TOP_LEVEL";
import { UP } from "./UP";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { readHumanFrameProp } from "./readHumanFrameProp";

/** Test points in the displayed top's own plane and footprint. */
export function prepareHumanOnTop(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "prop">,
  props: IAutoMovieMotionHumanFrame.IOnTopProps,
): (
  query: IAutoMovieMotionHumanFrame.IOnTopQuery,
) => IAutoMovieResult<boolean, IAutoMovieMotionError, boolean | null> {
  type Read = (
    query: IAutoMovieMotionHumanFrame.IOnTopQuery,
  ) => IAutoMovieResult<boolean, IAutoMovieMotionError, boolean | null>;
  const id: string = props.site ?? "surface";
  const bind: () => Read | undefined = prepareFirstHumanBinding((): Read | undefined => {
    const reader: IAutoMovieMotionHumanPropReader | undefined =
      readHumanFrameProp(context, props.prop);
    const surface: IAutoMovieAffordance | undefined =
      reader?.prop.affordances?.find((site) => site.id === id && site.kind === "surface");
    if (reader === undefined || surface === undefined) return undefined;
    const local: IAutoMovieRigidTransform = {
      position: surface.frame.translation,
      rotation: surface.frame.rotation,
    };
    const frame: ReturnType<NonNullable<typeof reader.prepareSite>> | undefined = reader.prepareSite?.(id);
    const outline: readonly IAutoMoviePlanarPoint[] | undefined =
      humanMaterialContactPerimeter(surface)?.map((point) => ({ x: point.x, y: point.z }));
    // vault.ts at 2c653dcd24ccf875a80650c74d3017e8d8fe2265 treats each unstated
    // footprint dimension as unbounded.
    const halfWidth: number = surface.width === undefined
      ? Infinity
      : (surface.width * surface.frame.scale.x) / 2;
    const halfDepth: number = surface.depth === undefined
      ? Infinity
      : (surface.depth * surface.frame.scale.z) / 2;
    return (
      query: IAutoMovieMotionHumanFrame.IOnTopQuery,
    ): ReturnType<Read> => {
      const film: number = context.offset + query.time;
      const placed: ReturnType<NonNullable<typeof frame>> | undefined = frame?.(film);
      if (placed?.value === null && !placed.success)
        return { ...placed, value: null };
      const top: IAutoMovieRigidTransform = placed?.value ??
        AutoMovieCoreRigidTransform.prepareCompose(reader.frame(film))(local);
      function contains(): boolean {
        const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(top.rotation, UP);
        if (up.y < HUMAN_ON_TOP_LEVEL) return false;
        const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
          AutoMovieCoreRigidTransform.inverse(top),
        )(query.point);
        if (Math.abs(point.y) > AutoMovieCoreFilmTolerance.REFINEMENT)
          return false;
        return outline === undefined
          ? Math.abs(point.x) <= halfWidth && Math.abs(point.z) <= halfDepth
          : AutoMovieCorePlanarGeometry.pointInPolygon({ x: point.x, y: point.z }, outline);
      }
      const value: boolean = contains();
      return placed === undefined ? { success: true, value } : { ...placed, value };
    };
  });
  return (query: IAutoMovieMotionHumanFrame.IOnTopQuery): ReturnType<Read> =>
    bind()?.(query) ?? { success: true, value: false };
}
