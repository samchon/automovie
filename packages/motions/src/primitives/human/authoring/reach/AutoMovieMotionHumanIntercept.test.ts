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
  AutoMovieMotionHumanThrowing,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { THROW_CASE_BALL } from "../../../../executable/cases/THROW_CASE_BALL";
import { here } from "../../../../internal/test/here";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";

const location = here();

describe("AutoMovieMotionHumanIntercept", () => {
  test("take closes the stated hand on a passed ball as it arrives and keeps it, with either hand", (): void => {
    keeps(SIDES.map((side) => caught(`intercept-take-${side}`, (flight) => AutoMovieMotionHumanIntercept.take({ ...flight, side }), [side], true)));
  });

  test("takePaired keeps a passed ball between both palms from the contact on", (): void => {
    keeps([caught("intercept-take-paired", (flight) => AutoMovieMotionHumanIntercept.takePaired(flight), ["left", "right"], true)]);
  });

  test("the receiver returns the same ball and the first passer catches it again", (): void => {
    const pass = (id: string, z: number) => ({
      id, location, ...AutoMovieMotionHumanCourt.chestPass({
        prop: THROW_CASE_BALL.id, at: { ...TARGET, z }, flightDuration: FLIGHT,
        prepare: FLIGHT, attack: FLIGHT, follow: FLIGHT, hold: GIVE - FLIGHT, relax: FLIGHT,
        depth: 0, pitch: 0, marks: {
          ready: { x: 0, y: -1 / 4, z: 1 / 3 },
          stroke: { x: 0, y: -1 / 4, z: 2 / 3 },
          strokeEnd: { x: 1 / 4, y: -1 / 4, z: 3 / 4 },
        },
      }),
    });
    const receive = (performer: string, action: string) => ({
      id: "receive", location, ...AutoMovieMotionHumanThrowing.catchObject({
        ball: THROW_CASE_BALL.id, partner: { performer, action }, intercept: FLIGHT, give: GIVE,
      }),
    });
    const feature: IMotionFeatureCase = {
      name: "intercept-return-pass", location,
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
      ],
      props: [THROW_CASE_BALL], promises: [],
      composition: [
        AutoMovieMotionHumanChain.subject("a").play(pass("serve", TARGET.z)).play(receive("b", "return")),
        AutoMovieMotionHumanChain.subject("b").play(receive("a", "serve")).play(pass("return", 0.42)),
      ],
    };
    const compiler = motionSession();
    const stage = playMotionFeatureCase.stage(compiler, feature);
    const played = playMotionFeatureCase(compiler, feature, stage);
    assert.ok(played.success);
    const reader = played.value;
    const launches = reader.interactions.filter((item) => item.kind === "release");
    assert.deepEqual(launches.map((item) => [item.actor, item.object]), [["a", "ball"], ["b", "ball"]]);
    const caught = launches[0]!.filmSecond + FLIGHT;
    const returned = launches[1]!.filmSecond;
    assert.deepEqual(reader.custody.find((item) => item.carrier === "b")?.interval,
      { start: caught, end: returned });
    const samples = [caught, caught + GIVE, returned, returned + FLIGHT].map((filmSecond) => {
      const left = reader.prop("ball", { filmSecond, side: "left" });
      const right = reader.prop("ball", { filmSecond, side: "right" });
      assert.ok(left.success && right.success);
      const detail = JSON.stringify({ filmSecond, left: left.value, right: right.value });
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(left.value.position[axis] - right.value.position[axis]) < 1e-10, detail);
      // Opposite quaternion signs describe the same rigid orientation.
      const l = left.value.rotation, r = right.value.rotation;
      const sign = l.x * r.x + l.y * r.y + l.z * r.z + l.w * r.w < 0 ? -1 : 1;
      for (const axis of ["x", "y", "z", "w"] as const)
        assert.ok(Math.abs(l[axis] - sign * r[axis]) < 1e-10, detail);
      return { filmSecond, right };
    });
    for (const { filmSecond, right } of samples.reverse())
      assert.deepEqual(reader.prop("ball", { filmSecond, side: "right" }), right);
    const audit = stage.entry.motion.audit.humanVerdicts(reader, { numerator: 240, denominator: 1 });
    assert.ok(audit.success && audit.value.clean, JSON.stringify(audit));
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
            b: { type: "site", prop: THROW_CASE_BALL.id, site: "grip" },
            during: { type: "at", instants: [received("secured")] },
            within: BALL_RADIUS + 0.002,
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
            with: THROW_CASE_BALL.id,
            open: false,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          })),
        ],
      },
    ]);
  });

  test("solve ends the approach at the instant the hands meet the ball, for an early and a late meeting", (): void => {
    keeps([FLIGHT, FLIGHT + 0.1].map((after) => {
      const pass = caught(`intercept-solve-${after}`, (flight) => AutoMovieMotionHumanIntercept.takePaired(flight), ["left", "right"], true, after);
      // The approach ends at the catch, neither before it nor after, and the ball is caught.
      return { ...pass, promises: [...pass.promises, lasts(received("contact"), received("caught"), 0)] };
    }));
  });
});

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** Where the pass is aimed: chest height, a hand's reach ahead of the receiver. */
const TARGET: IAutoMovieVector3 = { x: 0, y: 1.2, z: 2.2 };

/** The pass's flight, seconds, which is also when the receiver meets it. */
const FLIGHT = 0.42;

/** Both performers stay planted through the end of the receiver's give. */
const GIVE = 1.15;

/** The ball's radius, metres, from its sphere. */
const BALL_RADIUS: number = 0.085;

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
  duration = FLIGHT,
): playHumanOperand.IProps {
  return {
    name,
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    subject: "b",
    location,
    alongside: [
      AutoMovieMotionHumanChain.subject("a").play({
        id: "chestPass", location,
        ...AutoMovieMotionHumanCourt.chestPass({
          prop: THROW_CASE_BALL.id, at: TARGET, flightDuration: duration,
          // Hold the follow-through until one beat before the receiver
          // settles, then return to rest while the feet stay planted.
          prepare: FLIGHT, attack: FLIGHT, follow: duration, hold: GIVE - FLIGHT, relax: FLIGHT,
          depth: 0, pitch: 0,
          marks: {
            ready: { x: 0, y: -1 / 4, z: 1 / 3 },
            stroke: { x: 0, y: -1 / 4, z: 2 / 3 },
            strokeEnd: { x: 1 / 4, y: -1 / 4, z: 3 / 4 },
          },
        }),
      }),
    ],
    phases: [
      { name: "approach", length: ([operation]) => {
        assert.ok(operation && operation.type === "intercept");
        return AutoMovieMotionHumanIntercept.solve(operation);
      } },
      { name: "contact", length: GIVE, event: true },
    ],
    declare: () => [
      declare({
        prop: THROW_CASE_BALL.id,
        against: { performer: "a", action: "chestPass" },
        after: duration,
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
              with: THROW_CASE_BALL.id,
              open: false,
              during: { type: "at", instants: [received("secured")] },
            } as const,
            ...hands.map(
              (side) =>
                ({
                  type: "contact",
                  subject: "b",
                  part: `${side}Hand`,
                  with: THROW_CASE_BALL.id,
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
  const model = AutoMovieArchetypeGlove.create({ location: here(),
    kind: "fielder", mass: 0.6, thickness: 0.07,
  }, 1);
  return AutoMovieMotionHumanObject.prop({
    id: "glove", location, subject: model,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    worn: {
      subject: "b", bone: "leftHand", anchor: "hand",
      offset: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 },
      },
    },
  });
}

/**
 * Require each case to keep its promises for two receivers with unlike
 * proportions, judging all of them together so one failure hides no other.
 */
function keeps(received: readonly playHumanOperand.IProps[]): void {
  const cases = UNLIKE_PEOPLE.flatMap((body) => received.map((row): playHumanOperand.IProps => ({
    ...row,
    name: `${row.name}-${body}`,
    performers: row.performers!.map((person) => person.subject === "b" ? { ...person, body } : person),
  })));
  assert.deepEqual(
    Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    Object.fromEntries(cases.map(({ name }) => [name, []])),
  );
}
