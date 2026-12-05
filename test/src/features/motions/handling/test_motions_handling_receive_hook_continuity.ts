import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReceive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { motionHumanChannel } from "../../../../../packages/motions/src/internal/action-channels/motionHumanChannel";
import { planHumanAction } from "../../../../../packages/motions/src/internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { handOverLaw } from "../../../../../packages/motions/src/internal/partner-exchange/handOverLaw";
import { handshakeStance } from "../../../../../packages/motions/src/internal/partner-exchange/handshakeStance";
import { readHandshakeGap } from "../../../../../packages/motions/src/internal/partner-exchange/readHandshakeGap";
import { receiveLaw } from "../../../../../packages/motions/src/internal/partner-exchange/receiveLaw";
import { nclose } from "../../internal/nclose";
import { MOTION_HUMAN_PEOPLE } from "../../internal/people/MOTION_HUMAN_PEOPLE";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A recipient opens a fist to take a mug by its handle and carries it into the
 * next action.
 *
 * Scenarios:
 * 1. A standing receiver takes the mug with a hook grip and carries it into
 *    the next stand. Reversing performer declaration order gives the same
 *    displayed events and custody frames.
 * 2. A standing receiver takes a bottle by its neck with a grip that fits
 *    the thumb as well as the fingers.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the recipient's hook closure and carry and a bottle neck grip as the control. Measures the displayed right thumb, the mug's frame and both declared right-hand holds.
 * @evidence contracts/development/testing.md#behavioral-verification Plays pickup, handover and the following stand on stored canonical body parameters. Reads the actual displayed bones and carrier frame around the scheduled grip and observes the complete Motion verdict.
 * @evidence contracts/development/testing.md#independent-expectations At two instants one microsecond apart around the close, neither displayed thumb nor the transferred mug can travel a tenth of a millimetre or turn a tenth of a degree. Reversing the cast order preserves event times within 1e-9 seconds and sampled mug positions within 1e-9 metres per component, with an absolute quaternion dot residual of at most 1e-12. The mug's thumb holds 25 degrees of distal flexion. The bottle's fitted thumb retains 90 degrees. Both continue into the next action and satisfy the Motion audit.
 */
export function test_motions_handling_receive_hook_continuity(): void {
  const fixture = MOTION_HUMAN_PEOPLE["f-average"];
  const canonical = AutoMovieHumanCanonicalBody.prepare(fixture.params, {
    id: "passage-body",
    mass: fixture.mass,
  });
  const body = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
    canonical.anthropometry,
  );
  const spacing =
    readHandshakeGap(body, body) + 2 * handshakeStance(body, "right").sternum;
  const shoulder = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
  const performers: IAutoMovieMotionHumanPerformer[] = [
    {
      subject: "giver",
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      body,
      proficiency: { type: "level", level: "trained" },
    },
    {
      subject: "receiver",
      at: { x: 0.16, y: 0, z: spacing },
      yaw: 165,
      body,
      proficiency: { type: "level", level: "trained" },
    },
  ];
  let firstMug:
    | {
        events: number[];
        frames: { seconds: number; frame: IAutoMovieRigidTransform }[];
      }
    | undefined;

  for (const [kind, reversed] of [
    ["mug", false],
    ["mug", true],
    ["waterBottle", false],
  ] as const) {
    const archetype = AutoMovieArchetypeDrinkware.create({
      id: kind,
      kind,
      ...(kind === "waterBottle" ? { height: 0.229 } : {}),
    });
    const giver = AutoMovieMotionHumanChain.subject("giver")
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 0.3, sway: 0 },
      })
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: kind, handle: "body", hand: "right" },
      });
    const receiver = AutoMovieMotionHumanChain.subject("receiver").play({
      name: "stand",
      template: (context) => {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "hold", length: context.params.hold, fixed: true }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [
            AutoMovieMotionHumanHand.shape(context, {
              phases,
              side: "right",
              shape: "fist",
              start: "start",
            }),
          ],
        });
      },
      params: { hold: 0.9 },
    });
    const handle = kind === "mug" ? "handle" : "neck";
    const exchange = AutoMovieMotionHumanChain.together<
      [IAutoMovieMotionHumanHandoverAction.IParams, IAutoMovieMotionHumanReceive.IParams]
    >([
      {
        chain: giver,
        playing: {
          name: "handOver",
          template: (context) => prepareTransfer(handOverLaw, context),
          params: {
            prop: kind,
            handle,
            hand: "right",
            receiverHand: "right",
            to: "receiver",
          },
          anchor: "offer.giver",
        },
      },
      {
        chain: receiver,
        playing: {
          name: "receive",
          template: (context) => prepareTransfer(receiveLaw, context),
          params: {
            prop: kind,
            handle,
            hand: "right",
            giverHand: "right",
            partner: "giver",
          },
          anchor: "offer.receiver",
        },
      },
    ]);
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "ordinary-bottle-passage",
      performers: reversed ? performers.slice().reverse() : performers,
      props: [
        AutoMovieMotionHumanObject.prop(kind, archetype, {
          at: { x: shoulder.x, y: body.measure.hipHeight + 0.12, z: 0.36 },
          yaw: 0,
        }),
      ],
      composition: {
        type: "sequence",
        parts: [
          exchange.node,
          AutoMovieMotionHumanChain.subject("receiver").play({
            name: "stand",
            template: (context) => {
              AutoMovieMotionHumanBase.requireStanding(context);
              const phases = AutoMovieMotionHumanPhases.sequence(context, {
                phases: [
                  { name: "hold", length: context.params.hold, fixed: true },
                ],
              });
              const base = AutoMovieMotionHumanBase.entered(context, { phases });
              return AutoMovieMotionHumanAuthoring.prepare(context, {
                phases,
                base: {
                  ...base,
                  // Keep the received right-arm grip under existing custody.
                  tracks: base.tracks.filter((track) => {
                    if (track.type !== "joint") return true;
                    const channel = motionHumanChannel(track.bone);
                    return channel !== "rightArm" && channel !== "rightHand";
                  }),
                  contacts: base.contacts.filter(
                    ({ part }) => part !== "rightHand",
                  ),
                },
                parts: [],
              });
            },
            params: { hold: 0.6 },
            anchor: "result",
          }).node,
        ],
      },
    });
    const segments = performance.segments("receiver");
    const receiving = segments.find((part) => part.id === "offer.receiver")!;
    const hold = receiving.motion.holds.find((item) => item.prop === kind);
    assert.equal(hold?.side, "right", kind + " active hand");
    assert.ok(
      hold?.fingers?.rightThumbMetacarpal !== undefined &&
        hold.fingers.rightThumbProximal !== undefined &&
        hold.fingers.rightThumbDistal !== undefined,
      kind + " stored thumb",
    );
    assert.equal(
      hold?.fingers?.rightThumbDistal?.[0],
      kind === "mug" ? 25 : 90,
      kind + " distal thumb in the grip",
    );
    const grip = receiving.offset + hold!.start * receiving.motion.end;
    const before = grip - 0.0000005;
    const after = grip + 0.0000005;
    const receiverBones = performance
      .preparePerformer("receiver")
      .prepareBones(kind === "mug" ? ["rightThumbDistal", "rightHand"] : ["rightThumbDistal"]);
    const thumbBefore = receiverBones(
      before,
    )[AutoMovieEngineBoneIndex.rightThumbDistal]!;
    const thumbAfter = receiverBones(
      after,
    )[AutoMovieEngineBoneIndex.rightThumbDistal]!;
    assert.ok(
      AutoMovieEngineVector3.distance(
        thumbBefore.worldPosition,
        thumbAfter.worldPosition,
      ) < 0.0001 &&
        AutoMovieEngineQuaternion.angle(
          thumbBefore.worldRotation,
          thumbAfter.worldRotation,
        ) <
          Math.PI / 1800,
      kind + " thumb continues through closing",
    );
    const continuation = segments.find((part) => part.id === "result")!;
    if (kind === "mug") {
      const propAt = performance.prop(kind);
      const propBefore = propAt(before);
      const propAfter = propAt(after);
      assert.ok(
        AutoMovieEngineVector3.distance(
          propBefore.position,
          propAfter.position,
        ) < 0.0001 &&
          AutoMovieEngineQuaternion.angle(
            propBefore.rotation,
            propAfter.rotation,
          ) <
            Math.PI / 1800,
        kind + " prop continues through custody",
      );
      const offered = performance.time({
        of: "offer.giver",
        event: "offered",
      });
      const closed = performance.time({
        of: "offer.receiver",
        event: "gripClosed",
      });
      const release = performance.time({
        of: "offer.giver",
        event: "release",
      });
      const taken = performance.time({
        of: "offer.receiver",
        event: "taken",
      });
      assert.ok(
        Math.abs(closed - grip) < 1e-9,
        `gripClosed ${closed} s is the hold's start ${grip} s`,
      );
      // The receiver's reach ends no earlier than the giver's offer: the
      // shared plan closes the grip at the later of the two.
      assert.ok(
        closed >= offered - 1e-9,
        `gripClosed ${closed} s is not before offered ${offered} s`,
      );
      assert.ok(closed < release && release < taken);

      const offer = performance
        .segments("giver")
        .find((part) => part.id === "offer.giver")!;
      const approach = (offer.offset + offered) / 2;
      const carry = (release + taken) / 2;
      const following = continuation.entryTime + 0.05;
      const giverBones = performance.preparePerformer("giver").prepareBones([
        "rightHand",
      ]);
      function relative(
        subject: string,
        seconds: number,
      ): IAutoMovieRigidTransform {
        const hand = (subject === "giver" ? giverBones : receiverBones)(
          seconds,
        )[
          AutoMovieEngineBoneIndex.rightHand
        ]!;
        const prop = propAt(seconds);
        const inverse = AutoMovieEngineQuaternion.inverse(hand.worldRotation);
        return {
          position: AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(prop.position, hand.worldPosition),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(inverse, prop.rotation),
        };
      }
      function carriedBy(
        subject: string,
        earlier: number,
        later: number,
      ): void {
        const a = relative(subject, earlier);
        const b = relative(subject, later);
        // A held prop rides its hand's prepared trajectory, whose three frame
        // points each lie within the solver's millimetre of the displayed
        // hand (`prepareHumanGripHand`): the frame turns by at most two of
        // them over a hand length, and the prop's point moves by the socket's
        // millimetre plus that turn over its own distance from the socket.
        // Two readings differ by at most twice that.
        const point: number = 0.001;
        const turn: number = (2 * point) / body.measure.hand;
        const reach: number = Math.max(
          AutoMovieEngineVector3.length(a.position),
          AutoMovieEngineVector3.length(b.position),
        );
        assert.ok(
          AutoMovieEngineVector3.distance(a.position, b.position) <
            2 * (point + reach * turn) &&
            AutoMovieEngineQuaternion.angle(a.rotation, b.rotation) < 2 * turn,
          `mug keeps its offset in the ${subject}'s hand`,
        );
      }
      carriedBy("giver", approach, before);
      carriedBy("receiver", after, carry);
      carriedBy("receiver", carry, following);
      assert.ok(
        AutoMovieEngineVector3.distance(
          relative("giver", after).position,
          relative("giver", following).position,
        ) > 0.01,
        "the returning empty giver no longer carries the mug",
      );
      const events = [
        ["offered", offered],
        ["gripClosed", closed],
        ["release", release],
        ["taken", taken],
      ] as const;
      const samples = [
        ["approach", approach],
        ["before grip", before],
        ["after grip", after],
        ["carry", carry],
        ["following stand", following],
      ] as const;
      const observed = {
        events: events.map(([, seconds]) => seconds),
        frames: samples.map(([, seconds]) => ({
          seconds,
          frame: propAt(seconds),
        })),
      };
      if (reversed) {
        assert.ok(firstMug, "the original mug take precedes the reversed take");
        for (const [i, [event, seconds]] of events.entries()) {
          const expected = firstMug.events[i]!;
          assert.ok(
            nclose(seconds, expected, 1e-9),
            `reversed cast mug ${event}: ${seconds} s vs ${expected} s, delta ${seconds - expected} s (limit 1e-9 s)`,
          );
        }
        for (const [i, [phase, seconds]] of samples.entries()) {
          const { frame } = observed.frames[i]!;
          const reference = firstMug.frames[i]!;
          const expected: IAutoMovieRigidTransform = reference.frame;
          const expectedSeconds: number = reference.seconds;
          if (!vclose(frame.position, expected.position, 1e-9)) {
            const { x, y, z } = AutoMovieEngineVector3.subtract(
              frame.position,
              expected.position,
            );
            assert.fail(
              `reversed cast mug ${phase} at ${seconds} s vs ${expectedSeconds} s: position delta [${x}, ${y}, ${z}] m (limit 1e-9 m per component)`,
            );
          }
          if (!qclose(frame.rotation, expected.rotation, 1e-12)) {
            const dot = AutoMovieEngineQuaternion.dot(
              frame.rotation,
              expected.rotation,
            );
            const angle = AutoMovieEngineQuaternion.angle(
              frame.rotation,
              expected.rotation,
            );
            assert.fail(
              `reversed cast mug ${phase} at ${seconds} s vs ${expectedSeconds} s: rotation delta ${angle} rad, absolute dot residual ${Math.abs(Math.abs(dot) - 1)} (limit 1e-12)`,
            );
          }
        }
      } else firstMug = observed;
    }
    const poseAt = performance.pose("receiver");
    function playedThumb(time: number) {
      return poseAt(time)
        .joints.find((joint) => joint.bone === "rightThumbDistal");
    }
    const thumbEntry = playedThumb(receiving.entryTime - 0.0000005)?.flexion;
    assert.ok(
      thumbEntry !== undefined &&
        thumbEntry !== null &&
        nclose(thumbEntry, 50, 1e-9),
      kind + " starts with the thumb flexed in the fist",
    );
    // The held digits carry across the cut unchanged: each clinical angle
    // within a billionth of a degree.
    const thumbOut = playedThumb(continuation.entryTime - 0.0000005);
    const thumbIn = playedThumb(continuation.entryTime + 0.0000005);
    assert.ok(
      thumbOut !== undefined &&
        thumbIn !== undefined &&
        (["flexion", "abduction", "twist"] as const).every((axis) =>
          thumbOut[axis] === null || thumbIn[axis] === null
            ? thumbOut[axis] === thumbIn[axis]
            : nclose(thumbOut[axis]!, thumbIn[axis]!, 1e-9),
        ),
      kind + " thumb continues into stand",
    );
    assert.deepEqual(
      [],
      AutoMovieMotionHumanVerdicts.read(performance, 24).findings,
      kind + " motion findings",
    );
  }
}

/** Prepare one role's planned motion with its original cut table and events. */
function prepareTransfer<Params extends object>(
  law: Pick<IAutoMovieMotionHumanActionLaw<Params>, "plan" | "interrupts">,
  context: IAutoMovieMotionHumanActionContext<Params>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(context);
  return {
    ...prepareHumanPlan(planHumanAction(plan, context)),
    end: plan.end,
    interrupts: law.interrupts,
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  };
}
