import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActionRow,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanActions,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";

/**
 * Check the authoring tree for a cut carrier and synchronized overlay.
 *
 * Scenarios:
 *
 * 1. Cut the last carrier intent, mark only the overlay and synchronize the
 *    parallel group to the event using latency on the carrier.
 * 2. Keep the original carrier. Refuse a second synchronization and a cut authored
 *    after synchronization.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify the selected intent, cue, latency and invalid orderings.
 * @evidence contracts/development/testing.md#behavioral-verification The immutable composition builder's node structure is inspected before any action is planned.
 * @evidence contracts/development/testing.md#independent-expectations The expected sequence and timing fields are written directly from the requests and compared with the original carrier.
 */
export function test_motions_chain_action_composition(): void {
  const original: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    "lead",
  ).stand({ hold: 2 }, "base");
  const preserved: AutoMovieMotionHumanChain = original;
  const cut: AutoMovieMotionHumanChain = original.until({
    type: "share",
    share: 0.5,
  });
  const composed: AutoMovieMotionHumanChain = cut
    .over(
      (overlay: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
        overlay.gesture({ kind: "palmsTogether" }, "gesture"),
    )
    .sync({
      of: "score",
      event: "beat",
      index: 2,
      offset: 0.25,
      latency: "reaction",
    });
  const node: IAutoMovieComposition = composed.node;
  if (node.type !== "sequence") throw new Error("Expected a chain sequence");
  const timed: IAutoMovieComposition | undefined = node.parts.at(-1);
  if (timed?.type !== "at" || timed.part.type !== "parallel")
    throw new Error("Expected a timed carrier and overlay");
  const [carrier, overlay] = timed.part.parts;
  if (carrier?.type !== "intent" || overlay?.type !== "sequence")
    throw new Error("Expected the primary intent and the overlay sequence");
  const gesture: IAutoMovieComposition | undefined = overlay.parts[0];
  const until: IAutoMovieIntent["until"] = carrier.intent.until;
  TestValidator.equals(
    "resolve the requested cue and default start alignment",
    {
      anchor: timed.anchor,
      event: timed.event,
      index: timed.index,
      offset: timed.offset,
      align: timed.align,
    },
    { anchor: "score", event: "beat", index: 2, offset: 0.25, align: "start" },
  );
  TestValidator.predicate(
    "only the last carrier is cut and only the nested overlay is marked",
    carrier.intent.anchor === "base" &&
      carrier.intent.parameters?.latency === "reaction" &&
      carrier.intent.parameters.over === undefined &&
      until !== undefined &&
      until.type === "share" &&
      until.share === 0.5 &&
      gesture?.type === "intent" &&
      gesture.intent.anchor === "gesture" &&
      gesture.intent.parameters?.over === true &&
      gesture.intent.parameters.latency === undefined,
  );
  const earlier: IAutoMovieComposition | undefined =
    preserved.node.type === "sequence"
      ? preserved.node.parts.at(-1)
      : preserved.node;
  TestValidator.predicate(
    "the earlier intent remains uncut and sync is a one-time wrapper",
    earlier?.type === "intent" &&
      earlier.intent.until === undefined &&
      throwsError(
        (): unknown => composed.sync({ of: "other" }),
        "already synced",
      ) &&
      throwsError(
        (): unknown => composed.until({ type: "share", share: 0.75 }),
        "cut it first",
      ),
  );

  const quiet: IAutoMovieMotionHumanActionLaw<
    Omit<IAutoMovieMotionHumanStand.IParams, "sway">
  > = AutoMovieMotionHumanActionRow.of(
    "quiet",
    AutoMovieMotionHumanActions.stand,
    { sway: 0 },
  );
  const Registered: AutoMovieMotionHumanChain.IExtension<
    { quiet: typeof quiet },
    AutoMovieMotionHumanChain
  > = AutoMovieMotionHumanChain.extend({ quiet });
  const extended: AutoMovieMotionHumanChain = Registered.subject("lead")
    .quiet({ hold: 0.6 }, "still")
    .stand({ hold: 0.4 }, "finish");
  const legacy: AutoMovieMotionHumanChain = extended;
  const authored: IAutoMovieComposition = legacy.node;
  TestValidator.predicate(
    "a typed row continues as the concrete chain with its registered name",
    extended instanceof AutoMovieMotionHumanChain &&
      authored.type === "sequence" &&
      authored.parts[0]?.type === "intent" &&
      authored.parts[0].intent.capability === "quiet" &&
      authored.parts[0].intent.anchor === "still",
  );
}
