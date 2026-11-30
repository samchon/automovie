import {
  AutoMovieEngineKinematics,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanJuggle,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanThrowCatch } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * The palms move inward to release, outward to catch, and down to scoop the
 * caught ball under the next throw, even when read out of order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Checks the two hands' release, catch, scoop and rest positions under a translated heading.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public juggle law on a stored body and checks displayed palm positions at the event times, between events and at the action's end.
 * @evidence contracts/development/testing.md#independent-expectations The hand spacing, heading and 6 cm scoop determine the lateral and vertical positions. Each palm keeps its opening depth throughout.
 */
export async function test_motions_exercise_juggle_hand_track(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const root: IAutoMovieVector3 = { x: 0.34, y: 0, z: -0.58 };
  const yaw: number = 30;
  const balls: string[] = ["amber", "blue", "green"];
  const props: IAutoMovieMotionHumanProp[] = balls.map((subject) => ({
    subject,
    frame: { position: root, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    affordances: [
      {
        id: "grip",
        kind: "handle",
        frame: AutoMovieEngineTransform.identity(),
        extent: null,
        aperture: 0.08,
      },
    ],
  }));
  const plan = AutoMovieMotionHumanThrowCatch.juggle.plan(
    motionActionContext<IAutoMovieMotionHumanJuggle.IParams>(
      body,
      { pattern: "cascade", balls, height: 0.6, throws: 4 },
      { at: root, yaw, props },
    ),
  );
  const release = plan.launches![0]!;
  const caught: number = release.seconds + release.aim!.seconds;
  const rethrow: number = plan.launches![3]!.seconds;
  const stature: number = body.measure.stature;
  const span: number = 0.11 * stature;
  const palmHeight: number = 0.58 * stature;
  const cosine: number = Math.sqrt(3) / 2;
  const leftward: IAutoMovieVector3 = { x: cosine, y: 0, z: -0.5 };
  const forward: IAutoMovieVector3 = { x: 0.5, y: 0, z: cosine };

  function palmFromRoot(
    seconds: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieVector3 {
    const { bones } = motionActionContext.display(body, plan.posture(seconds));
    const palm =
      body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
        palm,
        bones.get(palm.bone)!,
      ),
      root,
    );
  }
  const openingDepth = {
    left: AutoMovieEngineVector3.dot(palmFromRoot(0, "left"), forward),
    right: AutoMovieEngineVector3.dot(palmFromRoot(0, "right"), forward),
  };

  function check(
    label: string,
    seconds: number,
    side: AutoMovieHumanSide,
    lateral: number,
    dip: number = 0,
  ): void {
    const palm: IAutoMovieVector3 = palmFromRoot(seconds, side);
    TestValidator.predicate(
      label,
      vclose(
        {
          x: AutoMovieEngineVector3.dot(palm, leftward),
          y: palm.y,
          z: AutoMovieEngineVector3.dot(palm, forward),
        },
        { x: lateral, y: palmHeight - dip, z: openingDepth[side] },
        1e-4,
      ),
    );
  }

  check(
    "the left palm scoops halfway between catch and throw",
    (caught + rethrow) / 2,
    "left",
    span,
    0.06,
  );
  check("the left palm returns to its rest point", plan.duration, "left", span);
  check(
    "the right palm starts the first throw at its inside point",
    release.seconds,
    "right",
    -span * 0.8,
  );
  check("the left palm reaches outside to catch", caught, "left", span * 1.2);
  check(
    "the left palm rethrows from its inside point",
    rethrow,
    "left",
    span * 0.8,
  );
}
