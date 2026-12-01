import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanMutual,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import assert from "node:assert/strict";

import people from "../../internal/MOTION_HUMAN_PEOPLE.json";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { handshake } from "../../../../../packages/motions/src/handling/internal/handshake";

/**
 * A recipient reaches from a chin rest to a mug's hook grip and carries it into
 * the next action. The same performance with a bottle neck checks the existing
 * grip that fits the thumb as well as the fingers. The mug also checks the
 * played event times and custody in both declaration orders.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the recipient's hook closure and carry and a bottle neck grip as the control. Measures the displayed right thumb, the mug's frame and both declared right-hand holds.
 * @evidence contracts/development/testing.md#behavioral-verification Plays pickup, handover and the following stand on stored canonical body parameters. Reads the actual displayed bones and carrier frame around the scheduled grip and observes the complete Motion verdict.
 * @evidence contracts/development/testing.md#independent-expectations At two instants one microsecond apart around the close, neither displayed thumb nor the transferred mug can travel a tenth of a millimetre or turn a tenth of a degree. The mug's thumb holds 25 degrees of distal flexion. The bottle's fitted thumb retains 90 degrees. Both continue into the next action and satisfy the Motion audit.
 */
export function test_motions_handling_receive_hook_continuity(): void {
  const fixture = people["f-average"];
  const canonical = AutoMovieHumanCanonicalBody.prepare(
    fixture.params as IAutoMovieHumanParameters,
    { id: "passage-body", mass: fixture.mass },
  );
  const body = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
    canonical.anthropometry,
  );
  const spacing =
    handshake.gap(body, body) +
    2 * handshake.stance(body).sternum;
  const shoulder = body.rest.get("rightUpperArm")!;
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
    | { events: number[]; frames: IAutoMovieRigidTransform[] }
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
      .stand({ hold: 0.3, sway: 0 })
      .act("pickUp", { prop: kind, handle: "body", hand: "right" });
    const receiver = AutoMovieMotionHumanChain.subject("receiver").rest({
      right: "chinRest",
      hold: 0.9,
    });
    const exchange = AutoMovieMotionHumanChain.mutual(
      AutoMovieMotionHumanMutual.handOver,
      reversed ? { receiver, giver } : { giver, receiver },
      {
        prop: kind,
        handle: kind === "mug" ? "handle" : "neck",
        hand: "right",
        receiverHand: "right",
      },
      "offer",
    );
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
          AutoMovieMotionHumanChain.subject("receiver").stand(
            { hold: 0.6, sway: 0 },
            "result",
          ).node,
        ],
      },
    });
    const segments = performance.segments("receiver");
    const receiving = segments.find((part) => part.id === "offer.receiver")!;
    const hold = receiving.plan.holds?.find((item) => item.prop === kind);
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
    const grip = receiving.start + hold!.from * receiving.plan.duration;
    const before = grip - 0.0000005;
    const after = grip + 0.0000005;
    const thumbBefore = performance
      .bones("receiver", before)
      .get("rightThumbDistal")!;
    const thumbAfter = performance
      .bones("receiver", after)
      .get("rightThumbDistal")!;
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
      const propBefore = performance.prop(kind, before);
      const propAfter = performance.prop(kind, after);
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
      const offered = performance.instant({
        of: "offer.giver",
        event: "offered",
      });
      const closed = performance.instant({
        of: "offer.receiver",
        event: "gripClosed",
      });
      const release = performance.instant({
        of: "offer.giver",
        event: "release",
      });
      const taken = performance.instant({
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
      const approach = (offer.start + offered) / 2;
      const carry = (release + taken) / 2;
      const following = continuation.entryTime + 0.05;
      function relative(
        subject: string,
        seconds: number,
      ): IAutoMovieRigidTransform {
        const hand = performance.bones(subject, seconds).get("rightHand")!;
        const prop = performance.prop(kind, seconds);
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
      const observed = {
        events: [offered, closed, release, taken],
        frames: [approach, before, after, carry, following].map((seconds) =>
          performance.prop(kind, seconds),
        ),
      };
      // Declaration order changes no result: the same instants and frames to
      // well below a micrometre or a microsecond.
      if (reversed)
        assert.ok(
          firstMug !== undefined &&
            observed.events.every((seconds, i) =>
              nclose(seconds, firstMug!.events[i]!, 1e-9),
            ) &&
            observed.frames.every(
              (frame, i) =>
                vclose(frame.position, firstMug!.frames[i]!.position, 1e-9) &&
                qclose(frame.rotation, firstMug!.frames[i]!.rotation, 1e-12),
            ),
          "mug events and frames do not depend on the declaration order",
        );
      else firstMug = observed;
    }
    function playedThumb(time: number) {
      return performance
        .pose("receiver", time)
        .joints.find((joint) => joint.bone === "rightThumbDistal");
    }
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
