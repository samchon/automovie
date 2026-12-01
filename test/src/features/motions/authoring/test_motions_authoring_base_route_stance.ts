import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBase } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { humanFramePoint } from "../../../../../packages/motions/src/posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../../../../packages/motions/src/posture/internal/humanFrameTurn";

/**
 * `AutoMovieMotionHumanBase.route` measured from a stated `stance` is the walk
 * the gait law steps from that stance, whatever the act was entered in: an act
 * that stands before it walks (a helped person risen from a chair) times its
 * steps as if it had been entered standing there.
 *
 * On a trained m-average performer, the stance is a quiet stand 1.2 m from the
 * origin facing 90 degrees, and the route a 1.5 m walk from there to a frame
 * turned a further 40 degrees.
 *
 * Scenarios:
 *
 * 1. Measured from the stance, by a performer entered standing at the origin
 *    facing +Z, the route takes the seconds, steps and last footfall it takes
 *    for a performer entered in that stance with no `stance` given, to binary64
 *    rounding.
 * 2. The entry no longer matters: measured from the stance by a performer entered
 *    3 m away facing the other way, the route measures the same.
 */
export async function test_motions_authoring_base_route_stance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieVector3 = { x: 1.2, y: 0, z: 0 };
  const stance: IAutoMovieMotionHumanPosture = standPosture(body, at, 90);
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: humanFramePoint(
        { origin: at, yaw: 90 },
        { x: 0.3, y: 0, z: 1.47 },
      ),
      rotation: humanFrameTurn(130),
    },
  };
  const reference: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(
      motionActionContext(body, {}, { posture: stance }),
      { target },
    );
  function measured(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanBase.IRouted {
    return AutoMovieMotionHumanBase.route(context, { target, stance });
  }
  function same(
    title: string,
    routed: IAutoMovieMotionHumanBase.IRouted,
  ): void {
    TestValidator.predicate(
      `${title}: ${routed.seconds} s and ${routed.steps} steps against ${reference.seconds} s and ${reference.steps}`,
      nclose(routed.seconds, reference.seconds, 1e-9) &&
        routed.steps === reference.steps &&
        nclose(routed.lastFootfall, reference.lastFootfall, 1e-9),
    );
  }

  // 1. Entered standing at the origin facing +Z.
  same("entered at the origin", measured(motionActionContext(body, {})));

  // 2. Entered 3 m away facing the other way.
  same(
    "entered elsewhere",
    measured(
      motionActionContext(
        body,
        {},
        { posture: standPosture(body, { x: -3, y: 0, z: 1 }, 180) },
      ),
    ),
  );
}
