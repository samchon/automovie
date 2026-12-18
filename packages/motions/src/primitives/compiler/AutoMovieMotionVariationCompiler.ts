import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareVariationProfile } from "../../internal/motion-compiler/variation/prepareVariationProfile";
import { varyCoordination } from "../../internal/motion-compiler/variation/varyCoordination";

/** Compile a variation request before the performer is known. */
export namespace AutoMovieMotionVariationCompiler {
  /** Select a service now and read the body or skill only at binding. */
  export function compile(
    query: IAutoMovieMotionHumanVariation.IProfileQuery,
  ): IBinder<IAutoMovieMotionHumanVariationProfiled>;
  export function compile(
    query: IAutoMovieMotionHumanVariation.ICoordinationQuery,
  ): IBinder<IAutoMovieMotionHumanVariation.ICoordinated>;
  export function compile(
    query: IAutoMovieMotionHumanVariation.IQuery,
  ): IBinder<IAutoMovieMotionHumanVariationProfiled | IAutoMovieMotionHumanVariation.ICoordinated>;
  export function compile(
    query: IAutoMovieMotionHumanVariation.IQuery,
  ): IBinder<IAutoMovieMotionHumanVariationProfiled | IAutoMovieMotionHumanVariation.ICoordinated> {
    switch (query.type) {
      case "profile":
        return (context) => prepareVariationProfile(context.body, query.props);
      case "coordination":
        return (context) => varyCoordination(context, query.props);
    }
  }

  type IBinder<T> = (
    context: IAutoMovieMotionHumanActionContext,
  ) => IAutoMovieResult<T, IAutoMovieMotionError, null>;
}
