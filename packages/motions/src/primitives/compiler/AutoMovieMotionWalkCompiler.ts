import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { prepareBaseRopeTraverse } from "../../internal/jump-rope/prepareBaseRopeTraverse";
import { measureFlightBounce } from "../../internal/motion-compiler/flight/bounce/measureFlightBounce";
import { prepareFlightImpact } from "../../internal/motion-compiler/flight/impact/prepareFlightImpact";
import { admitUnsteadyWalk } from "../../internal/step/admitUnsteadyWalk";
import { bindWalkRoute } from "../../internal/step/stepPrepareWalk";

/**
 * Bind support and flight requests before an occurrence supplies its body,
 * scene, entry posture and clock. Recompile after editing the request.
 */
export namespace AutoMovieMotionWalkCompiler {
  export type IWalkResult = ReturnType<ReturnType<typeof bindWalkRoute>>;
  export type ITraverseResult = ReturnType<typeof prepareBaseRopeTraverse>;

  type Bound<Result> = (context: IAutoMovieMotionHumanActionContext) => Result;
  type Walk = { type: "walk"; props: IAutoMovieMotionHumanWalkParams };
  type Traverse = {
    type: "traverse";
    props: Parameters<typeof prepareBaseRopeTraverse>[1];
  };
  type Bounced = { type: "bounced"; props: IAutoMovieMotionHumanFlight.IBed };
  type Impact<Instant extends string> = {
    type: "impact";
    props: IAutoMovieMotionHumanFlight.IImpact<Instant>;
  };

  /**
   * Bind the route options once. Each execution resolves live supports, body
   * measures and entry state against the supplied occurrence.
   */
  export function compile(request: Walk): Bound<IWalkResult>;
  export function compile(request: Traverse): Bound<ITraverseResult>;
  export function compile(request: Bounced): Bound<ReturnType<typeof measureFlightBounce>>;
  export function compile<Instant extends string>(
    request: Impact<Instant>,
  ): Bound<ReturnType<typeof prepareFlightImpact>>;
  export function compile<Instant extends string>(
    request: Walk | Traverse | Bounced | Impact<Instant>,
  ): Bound<IWalkResult | ITraverseResult | ReturnType<typeof measureFlightBounce> | ReturnType<typeof prepareFlightImpact>> {
    switch (request.type) {
      case "walk": {
        const admitted = admitUnsteadyWalk(request.props);
        if (!admitted.success) return () => admitted;
        return bindWalkRoute(request.props);
      }
      case "traverse":
        return (context) => prepareBaseRopeTraverse(context, request.props);
      case "bounced":
        return (context) => measureFlightBounce(context.body.massModel.mass, request.props);
      case "impact":
        return (context) => prepareFlightImpact(context, request.props);
    }
  }
}
