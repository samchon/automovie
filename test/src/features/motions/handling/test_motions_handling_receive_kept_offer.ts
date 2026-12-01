import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanHandover,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanMutual,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import people from "../../internal/MOTION_HUMAN_PEOPLE.json";
import { handshake } from "../../../../../packages/motions/src/handling/internal/handshake";

/**
 * A withdrawn or declined offer keeps the mug with the giver and signals no
 * handover, and the receiver's hand keeps out of its own thigh.
 *
 * Scenarios:
 *
 * 1. Withdraw: the giver pulls the offer back as the receiver's hand arrives. The
 *    receiver publishes only `stopped`, neither `gripClosed` nor `taken`, names
 *    no contact, grips and holds nothing, and a cue on either event refuses.
 *    The giver publishes `offered` and `offerEnd`, no `release`, so a cue on it
 *    refuses, and leaves the mug held. The mug keeps one offset in the giver's
 *    right hand from the offer through the giver's next stand.
 * 2. Decline: the receiver's hand stays where it is and publishes no event; the
 *    giver pulls the offer back after the shared hold, with the same signals
 *    and custody.
 * 3. In both, the take's verdicts over the receiver's action read no tangle on the
 *    receiver: the withdrawn reach leaves and regains the hang without sweeping
 *    the fingertips into the thigh they hang against.
 */
export function test_motions_handling_receive_kept_offer(): void {
  const fixture = people["f-average"];
  const canonical = AutoMovieHumanCanonicalBody.prepare(
    fixture.params as IAutoMovieHumanParameters,
    { id: "kept-offer-body", mass: fixture.mass },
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

  const outcomes: readonly IAutoMovieMotionHumanHandover.Outcome[] = [
    "withdraw",
    "decline",
  ];
  for (const outcome of outcomes) {
    const exchange = AutoMovieMotionHumanChain.mutual(
      AutoMovieMotionHumanMutual.handOver,
      {
        giver: AutoMovieMotionHumanChain.subject("giver")
          .stand({ hold: 0.3, sway: 0 })
          .act("pickUp", { prop: "mug", handle: "body", hand: "right" }),
        receiver: AutoMovieMotionHumanChain.subject("receiver").stand({
          hold: 0.3,
          sway: 0,
        }),
      },
      {
        prop: "mug",
        handle: "handle",
        hand: "right",
        receiverHand: "right",
        outcome,
      },
      "offer",
    );
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "kept-offer",
      performers: [
        {
          subject: "giver",
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          body,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "receiver",
          at: { x: 0, y: 0, z: spacing },
          yaw: 180,
          body,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        AutoMovieMotionHumanObject.prop(
          "mug",
          AutoMovieArchetypeDrinkware.create({ id: "mug", kind: "mug" }),
          {
            at: { x: shoulder.x, y: body.measure.hipHeight + 0.12, z: 0.36 },
            yaw: 0,
          },
        ),
      ],
      composition: {
        type: "sequence",
        parts: [
          exchange.node,
          AutoMovieMotionHumanChain.subject("giver").stand(
            { hold: 0.6, sway: 0 },
            "after",
          ).node,
        ],
      },
    });
    const giving = performance
      .segments("giver")
      .find((part) => part.id === "offer.giver")!;
    const receiving = performance
      .segments("receiver")
      .find((part) => part.id === "offer.receiver")!;
    const after = performance
      .segments("giver")
      .find((part) => part.id === "after")!;

    // Signals: nothing the receiver plays or names says the mug was taken,
    // and the giver never lets go. A withdrawing receiver's hand only stops
    // short; the giver's hold at the meeting still ends.
    TestValidator.equals(
      `${outcome}: the receiver's events`,
      receiving.plan.events.map((e) => e.name),
      outcome === "withdraw" ? ["stopped"] : [],
    );
    TestValidator.predicate(
      `${outcome}: the receiver names no contact`,
      receiving.plan.contact === undefined,
    );
    TestValidator.equals(
      `${outcome}: the giver's events`,
      giving.plan.events.map((e) => e.name),
      ["offered", "offerEnd"],
    );
    function unplayed(of: string, event: string): boolean {
      try {
        performance.instant({ of, event });
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "event" &&
          error.value === event
        );
      }
    }
    TestValidator.predicate(
      `${outcome}: a cue on the receiver's grip or taking refuses`,
      unplayed("offer.receiver", "taken") &&
        unplayed("offer.receiver", "gripClosed"),
    );
    TestValidator.predicate(
      `${outcome}: a cue on the giver's release refuses`,
      unplayed("offer.giver", "release"),
    );

    // Holds: the receiver's hand never closes on the mug; the giver's keeps it.
    TestValidator.predicate(
      `${outcome}: the receiver grips and holds nothing`,
      !receiving.plan.contacts.some(
        (c) => c.kind === "grip" && c.support.kind === "prop",
      ) && (receiving.plan.holds ?? []).length === 0,
    );
    TestValidator.predicate(
      `${outcome}: the giver leaves the mug held in the right hand`,
      (giving.plan.holds ?? []).some(
        (h) => h.prop === "mug" && h.side === "right",
      ),
    );

    // Custody: a rigidly held mug keeps one offset in the holding hand. The
    // mug rides the prepared hand trajectory, knotted to the arm solver's
    // millimetre per point over points a hand length apart, so the offset
    // read against the displayed hand may drift 2 mm and 0.02 rad at most.
    function relative(seconds: number): IAutoMovieRigidTransform {
      const hand = performance.bones("giver", seconds).get("rightHand")!;
      const frame = performance.prop("mug", seconds);
      const inverse = AutoMovieEngineQuaternion.inverse(hand.worldRotation);
      return {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(frame.position, hand.worldPosition),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
      };
    }
    const offered: number = performance.instant({
      of: "offer.giver",
      event: "offered",
    });
    const reference: IAutoMovieRigidTransform = relative(offered);
    for (const seconds of [
      (giving.entryTime + offered) / 2,
      (offered + giving.end) / 2,
      giving.end,
      after.entryTime + 0.3,
      after.end,
    ]) {
      const held: IAutoMovieRigidTransform = relative(seconds);
      TestValidator.predicate(
        `${outcome}: the giver's hand carries the mug at ${seconds.toFixed(3)} s`,
        AutoMovieEngineVector3.distance(held.position, reference.position) <
          0.002 &&
          AutoMovieEngineQuaternion.angle(held.rotation, reference.rotation) <
            0.02,
      );
    }

    // The receiver's own body over its action: a reach that leaves and
    // regains the hang keeps the fingers out of the thigh they hang against.
    TestValidator.equals(
      `${outcome}: the receiver's action reads no tangle`,
      AutoMovieMotionHumanVerdicts.read(performance, 24, {
        from: receiving.start,
        to: receiving.end,
      })
        .findings.filter(
          (finding) =>
            finding.subject === "receiver" && finding.check === "tangle",
        )
        .map((finding) => finding.where),
      [],
    );
  }
}
