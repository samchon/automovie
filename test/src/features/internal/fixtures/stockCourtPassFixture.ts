import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "@automovie/motions";

import { humanFixtureBody } from "./humanFixtureBody";

/** A stock basketball, cast and two-handed pass and receive for court tests. */
export async function stockCourtPassFixture(): Promise<IStockCourtPassFixture> {
  const body = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "basketball",
  });
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: {
      position: { x: -0.26, y: 0.96 - model.dimensions.diameter! / 2, z: 0.42 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: model.affordances,
    shapes: model.shapes(),
    body: model.body,
  };
  function cast(
    subject: string,
    x: number,
    z: number,
    yaw: number,
  ): IAutoMovieMotionHumanPerformer {
    return {
      subject,
      body,
      at: { x, y: 0, z },
      yaw,
      proficiency: { type: "level", level: "elite" },
    };
  }
  function chestPass(
    gather: number,
    height: number,
  ): AutoMovieMotionHumanChain {
    return AutoMovieMotionHumanChain.subject("passer")
      .pickUp({ prop: "ball", handle: "grip", lift: 0 }, "pickup")
      .stand({ hold: gather }, "gather")
      .ballSport(
        {
          kind: "chestPass",
          prop: "ball",
          at: { x: 0, y: height, z: 1.14 },
          flightSeconds: 0.4,
        },
        "pass",
      )
      .stand({ hold: 0.1 });
  }
  const receive = AutoMovieMotionHumanChain.subject("receiver")
    .stageCatch(CATCH, "receipt")
    .stand({ hold: 0.1 });
  return { body, ball, cast, chestPass, receive, catchParams: CATCH };
}

const CATCH = {
  partner: "pass",
  ball: "ball",
  hands: "two",
  intercept: 0.4,
} as const satisfies IAutoMovieMotionHumanCatchObject.IStageParams;

interface IStockCourtPassFixture {
  body: IAutoMovieMotionHumanBody;
  ball: IAutoMovieMotionHumanProp;
  cast(
    subject: string,
    x: number,
    z: number,
    yaw: number,
  ): IAutoMovieMotionHumanPerformer;
  chestPass(gather: number, height: number): AutoMovieMotionHumanChain;
  receive: AutoMovieMotionHumanChain;
  catchParams: typeof CATCH;
}
