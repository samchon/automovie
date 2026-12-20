import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieArchetypeGlove } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartIntercept,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCourt,
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanObject,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { THROW_CASE_BALL } from "../../../../executable/cases/THROW_CASE_BALL";
import { requireArchetypeFixture } from "../../../../internal/object-affordances/requireArchetypeFixture";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

describe("AutoMovieMotionHumanIntercept", () => {
  test("take closes the stated hand on a passed ball as it arrives and keeps it, with either hand", (): void => {
    keeps(SIDES.map((side) => caught(`intercept-take-${side}`, (flight) => AutoMovieMotionHumanIntercept.take({ ...flight, side }), [side], true)));
  });

  test("takePaired keeps a passed ball between both palms from the contact on", (): void => {
    keeps([caught("intercept-take-paired", (flight) => AutoMovieMotionHumanIntercept.takePaired(flight), ["left", "right"], true)]);
  });

  test("takeGloved keeps a passed ball in the pocket of the glove worn on the hand", (): void => {
    keeps([
      {
        ...caught(
          "intercept-take-gloved",
          (flight) =>
            AutoMovieMotionHumanIntercept.takeGloved({
              ...flight,
              side: "left",
              target: { type: "worn", prop: "glove", site: "pocket" },
            }),
          ["left"],
          false,
        ),
        props: [THROW_CASE_BALL, glove()],
        promises: [
          ...order(),
          // The ball, gripped at its centre, rests on the pocket.
          {
            type: "meet",
            a: { type: "site", prop: "glove", site: "pocket" },
            b: { type: "site", prop: THROW_CASE_BALL.subject, site: "grip" },
            during: { type: "at", instants: [received("secured")] },
            within: BALL_RADIUS + AutoMovieCoreFilmTolerance.RIGID,
          },
        ],
      },
    ]);
  });

  test("give stops a passed ball with open hands and lets it go, keeping none of it", (): void => {
    keeps([
      {
        ...caught(
          "intercept-give",
          (flight) => AutoMovieMotionHumanIntercept.give({ ...flight, sides: ["left", "right"] }),
          ["left", "right"],
          false,
        ),
        promises: [
          ...order(),
          ...SIDES.map((side): IMotionFeaturePromise => ({
            type: "contact",
            subject: "b",
            part: `${side}Hand`,
            kind: "grip",
            with: THROW_CASE_BALL.subject,
            open: false,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          })),
        ],
      },
    ]);
  });

  test("solve ends the approach at the instant the hands meet the ball, for an early and a late meeting", (): void => {
    keeps([FLIGHT, FLIGHT + 0.1].map((after) => ({
      ...caught(`intercept-solve-${after}`, (flight) => AutoMovieMotionHumanIntercept.takePaired({ ...flight, after }), ["left", "right"], true),
      // Neither instant comes before the other: the approach ends at the catch.
      promises: [
        { type: "order", instants: [received("contact"), received("caught")] },
        { type: "order", instants: [received("caught"), received("contact")] },
      ],
    })));
  });
});

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** Where the pass is aimed: chest height, a hand's reach ahead of the receiver. */
const TARGET: IAutoMovieVector3 = { x: 0, y: 1.2, z: 2.2 };

/** The pass's flight, seconds, which is also when the receiver meets it. */
const FLIGHT = 0.42;

/** The ball's radius, metres, from its sphere. */
const BALL_RADIUS: number = THROW_CASE_BALL.shapes!.flatMap((shape) => (shape.kind === "sphere" ? [shape.radius] : []))[0]!;

/** An event of the receiver's catch. */
function received(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "b", event, action: "act" };
}

/** The passer lets go before the receiver meets the ball, which comes before it is secured. */
function order(): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "order",
      instants: [
        { type: "event", subject: "a", event: "release", action: "chestPass" },
        received("caught"),
        received("secured"),
      ],
    },
  ];
}

/**
 * A partner passes the ball from the chest, and the receiver standing opposite
 * meets it out of its flight with the declared catch. When `keep` holds, the
 * passer has let go and the receiving hands hold the ball once it is secured.
 */
function caught(
  name: string,
  declare: (
    flight: Omit<IAutoMovieMotionHumanPartIntercept<string>["props"], "receiver">,
  ) => IAutoMovieMotionHumanPartIntercept<string>,
  hands: readonly AutoMovieHumanSide[],
  keep: boolean,
): playHumanOperand.IProps {
  return {
    name,
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    subject: "b",
    playing: { catching: { prop: THROW_CASE_BALL.subject, hands } },
    alongside: [
      AutoMovieMotionHumanChain.subject("a").play({
        name: "chestPass",
        anchor: "pass",
        template: AutoMovieMotionHumanCourt.chestPass,
        params: { prop: THROW_CASE_BALL.subject, at: TARGET, flightDuration: FLIGHT },
      }),
    ],
    phases: [
      { name: "approach", length: ([operation]) => AutoMovieMotionHumanIntercept.solve(operation as IAutoMovieMotionHumanPartIntercept) },
      { name: "contact", length: 1.15, event: true },
    ],
    declare: () => [
      declare({
        prop: THROW_CASE_BALL.subject,
        against: "pass",
        after: FLIGHT,
        start: "start",
        time: "contact",
        end: "end",
      }),
    ],
    promises: [
      ...order(),
      ...(keep
        ? [
            {
              type: "contact",
              subject: "a",
              part: "rightHand",
              with: THROW_CASE_BALL.subject,
              open: false,
              during: { type: "at", instants: [received("secured")] },
            } as const,
            ...hands.map(
              (side) =>
                ({
                  type: "contact",
                  subject: "b",
                  part: `${side}Hand`,
                  with: THROW_CASE_BALL.subject,
                  open: true,
                  during: { type: "at", instants: [received("secured")] },
                }) as const,
            ),
          ]
        : []),
    ],
  };
}

/**
 * A fielder's glove worn on the receiver's left hand, its wrist opening seated
 * on the hand with the pocket on the palm side: the canonical left hand has its
 * fingers along +X and its palm toward -Y.
 */
function glove(): NonNullable<IMotionFeatureCase["props"]>[number] {
  const model = requireArchetypeFixture(AutoMovieArchetypeGlove.create({ kind: "fielder" }));
  const opening: IAutoMovieVector3 = model.affordance("hand").frame.translation;
  const { rotation } = AutoMovieGeometryTransform.facing({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 });
  return {
    ...AutoMovieMotionHumanObject.prop("glove", model, { at: { x: 0, y: 0, z: 0 }, yaw: 0 }),
    worn: {
      subject: "b",
      bone: "leftHand",
      offset: {
        position: AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(rotation, opening), -1),
        rotation,
      },
    },
  };
}

/**
 * Require each played case to keep its promises, judging all of them together
 * so one failure hides no other.
 */
function keeps(cases: readonly playHumanOperand.IProps[]): void {
  assert.deepEqual(
    Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    Object.fromEntries(cases.map(({ name }) => [name, []])),
  );
}
