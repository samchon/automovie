import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { admitPutDown } from "../../../../../packages/motions/src/handling/internal/admitPutDown";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";

/** The held object task's position bound, metres. */
const PLACEMENT: number = 0.01;

/**
 * A lateral grip deposits a carton with its origin on the marked point.
 *
 * Scenarios:
 *
 * 1. Saved and tagged destinations keep their single destination.
 * 2. A free attitude carries the origin onto the mark by `placed` and keeps it
 *    there through `release` and the following stand.
 * 3. An authored attitude does the same on the same mark.
 * 4. A mark beyond the arm's reach refuses instead of a near placement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the lateral grip, free and fixed attitude, retained origin and infeasible mark cases.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the public chain and performance against a stock carton and a stored body, then samples the displayed origin after placement and release.
 * @evidence contracts/development/testing.md#independent-expectations Compares the world-space origin directly with the authored mark at the ordinary held-object task bound of 0.01 m. A mark 3 m in front exceeds the actor's arm reach.
 */
export async function test_motions_handling_put_down_origin(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({ width: 0.43, height: 0.33, depth: 0.36 }),
    { at: { x: -0.32, y: 0.73, z: 0.37 }, yaw: 0 },
  );
  const mark: IAutoMovieVector3 = { x: 0, y: 0.86, z: 0.57 };
  const on: IAutoMovieMotionHumanPutDown.IParamsOn = {
    bone: "head",
    offset: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const onto: IAutoMovieMotionHumanPutDown.IParamsOnto = {
    prop: "receiver",
    point: "seat",
    via: "base",
  };
  TestValidator.equals(
    "a saved wearer placement keeps the exact bone frame",
    admitPutDown({ prop: "carton", on }),
    { type: "bone", prop: "carton", on },
  );
  TestValidator.equals(
    "a named receiver placement keeps the exact two socket identities",
    admitPutDown({ type: "socket", prop: "carton", onto }),
    { type: "socket", prop: "carton", onto },
  );

  function rehearse(options: IMarkedWorld): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "marked-carton",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: -0.32, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      props: [carton],
      composition: AutoMovieMotionHumanChain.subject("actor")
        .stand({ hold: 0.4 })
        .pickUp({ prop: "carton", handle: "right", hand: "left" })
        .walk({ to: { x: -0.32, y: 0, z: 0.2 } })
        .putDown(
          options.type === undefined
            ? { ...options, type: undefined, prop: "carton", hand: "left" }
            : { ...options, type: "world", prop: "carton", hand: "left" },
        )
        .stand({ hold: 0.4 }).node,
    });
  }

  for (const [mode, options] of [
    ["free", { to: mark }],
    [
      "authored",
      {
        type: "world",
        to: mark,
        yaw: 0,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    ],
  ] as const) {
    const scene: AutoMovieMotionHumanPerformance = rehearse(options);
    const deposit: IAutoMovieMotionHumanSegment = scene
      .segments("actor")
      .find(
        (segment: IAutoMovieMotionHumanSegment): boolean =>
          segment.name === "putDown",
      )!;
    for (const name of ["placed", "release"]) {
      const seconds: number =
        deposit.start +
        deposit.plan.events.find(
          (event: IAutoMovieMotionEvent): boolean => event.name === name,
        )!.share *
          deposit.plan.duration;
      // Just before `placed` the hand still carries the carton, so the mark
      // is reached by the grip, not by a jump when the hold ends.
      for (const second of [seconds - 1e-6, seconds + 1e-6]) {
        const position: IAutoMovieVector3 = scene.prop(
          "carton",
          second,
        ).position;
        TestValidator.predicate(
          `${mode} origin around ${name} at ${second}: ${JSON.stringify(position)}`,
          vclose(position, mark, PLACEMENT),
        );
      }
    }
    TestValidator.predicate(
      `${mode} origin during the following stand`,
      vclose(scene.prop("carton", scene.duration).position, mark, PLACEMENT),
    );
  }

  let refused: boolean = false;
  try {
    rehearse({ to: { x: 0, y: 0.86, z: 3 } });
  } catch (error: unknown) {
    refused = error instanceof AutoMovieMotionHumanRefusal;
  }
  TestValidator.predicate("the impossible mark refuses", refused);
}

interface IMarkedWorld extends Omit<
  IAutoMovieMotionHumanPutDown.IWorld,
  "prop" | "hand" | "type"
> {
  type?: "world";
}
