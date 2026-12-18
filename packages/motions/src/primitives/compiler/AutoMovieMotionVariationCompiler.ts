import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanVariationProfile } from "../../internal/seeded-variation/prepareHumanVariationProfile";
import { varyHumanCoordination } from "../../internal/seeded-variation/varyHumanCoordination";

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
        return (context) => prepareHumanVariationProfile(context.body, query.props);
      case "coordination":
        return (context) => varyHumanCoordination(context, query.props);
    }
  }

  type IBinder<T> = (
    context: IAutoMovieMotionHumanActionContext,
  ) => IAutoMovieResult<T, IAutoMovieMotionError, null>;
}
