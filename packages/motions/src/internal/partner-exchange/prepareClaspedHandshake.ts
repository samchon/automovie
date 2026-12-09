import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HANDSHAKE_INTERRUPTS } from "./HANDSHAKE_INTERRUPTS";

/** Prepare one partner's clasped and pumped handshake. */
export function prepareClaspedHandshake(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams>,
): IAutoMovieMotionHumanPrepared {
  const { partner }: AutoMovieMotionHumanExchange.IHandshakeParams = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  // Both partners name the roles in the same order, so they share one meeting.
  const [initiator, responder] =
    context.subject < partner
      ? [context.subject, partner]
      : [partner, context.subject];
  const meeting: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "handshake",
      roles: [
        { name: "initiator", subject: initiator, side },
        { name: "responder", subject: responder, side },
      ],
    });
  const mine: string = initiator === context.subject
    ? "initiator"
    : "responder";
  const theirs: string = mine === "initiator" ? "responder" : "initiator";
  const frame: IAutoMovieRigidTransform = meeting.frames[mine]!;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    partner,
  );
  const placed: IAutoMovieMotionHumanPosture | undefined = other.posture?.(
    context.offset,
  );
  if (placed === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: `${partner}'s placed posture cannot be read, so the hands cannot be fitted to close on each other`,
      fix: "place the partner's earlier actions first, as AutoMovieMotionHumanChain.pair does",
    });
  const hand = (
    subject: string,
    body: IAutoMovieMotionHumanActionContext["body"],
    posture: IAutoMovieMotionHumanPosture,
    at: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanMeeting.IClaspHand => ({
    subject,
    body,
    posture,
    palm: AutoMovieEngineQuaternion.rotateVector(at.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
    fingers: AutoMovieEngineQuaternion.rotateVector(at.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  });
  const amplitude: number | undefined = meeting.amplitude;
  const clasped: IAutoMovieMotionHumanMeeting.IClasped =
    AutoMovieMotionHumanMeeting.clasp({
      side,
      point: frame.position,
      amplitude: amplitude ?? 0,
      hands: [
        hand(context.subject, context.body, context.entry.posture, frame),
        hand(partner, other.body, placed, meeting.frames[theirs]!),
      ],
      close: true,
    });
  const phases = AutoMovieMotionHumanPhases.sequence<
    "approach" | "ready" | "clasp" | "gripClosed" | "relax" | "shakeEnd" | "release"
  >(context, {
    phases: [
      { name: "approach", length: meeting.time, fixed: true, event: false },
      { name: "ready", length: 0, fixed: true },
      { name: "clasp", length: 0, fixed: true },
      {
        name: "gripClosed",
        length: AutoMovieMotionHumanMeeting.dwell(meeting),
        fixed: true,
      },
      { name: "relax", length: 0, fixed: true },
      { name: "shakeEnd", length: 0, fixed: true },
      { name: "release", length: meeting.time, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "handshake",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases, releaseArm: side }),
    parts: [
      AutoMovieMotionHumanReach.openPalmReturn(context, {
        side,
        phases,
        time: "ready",
        holdEnd: "relax",
        frame,
        clasp: {
          fingers: clasped.fingers,
          ...(amplitude === undefined
            ? {}
            : { pump: { count: context.params.count ?? 2, amplitude } }),
        },
      }),
    ],
    interrupts: HANDSHAKE_INTERRUPTS,
  });
}
