import {
  AutoMovieEngineChain,
  AutoMovieEngineScheduleCut,
} from "@automovie/engine";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieIntentUntilShare,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineChain` composes immutably: `next` appends to a sequence and
 * `with` to a parallel group, each flattening only a head of its own kind, and
 * every step returns a new chain of the caller's own class.
 *
 * Scenarios:
 *
 * 1. `of(reach).next(turn).next(nod)` is one flat three-part sequence, and the
 *    first chain still holds the lone intent.
 * 2. `next` after `with` nests: the parallel group becomes the sequence's first
 *    part rather than being flattened into it.
 * 3. A subclass adding its own verb keeps that verb after `next` and `with`.
 * 4. A human chain keeps the canonical cut it is given, and the retained-data
 *    adapter still reads an exact legacy cut.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes persistent chain extension, flattening by matching group type, the retained parallel subtree and the subclass verb.
 * @evidence contracts/development/testing.md#behavioral-verification Builds chains from typed intents, reads their returned composition nodes and invokes a subclass verb after both forms of extension.
 * @evidence contracts/development/testing.md#independent-expectations Literal intent, sequence and parallel trees fix order and grouping. Reading the original reach after extension detects mutation, and applying turn twice makes both subclass calls observable in the final tree.
 */
export function test_engine_composition_chain(): void {
  function act(capability: string): IAutoMovieIntent {
    return {
      subject: "a",
      capability,
    };
  }
  function intent(capability: string): IAutoMovieComposition {
    return {
      type: "intent",
      intent: act(capability),
    };
  }

  const first: IAutoMovieChain = AutoMovieEngineChain.of(act("reach"));
  const sequence: IAutoMovieChain = first.next(act("turn")).next(act("nod"));
  TestValidator.equals(
    "next flattens a sequence head and leaves the first chain alone",
    [first.node, sequence.node],
    [
      intent("reach"),
      {
        type: "sequence",
        parts: [intent("reach"), intent("turn"), intent("nod")],
      },
    ],
  );

  TestValidator.equals(
    "next after with nests the parallel group",
    first.with(act("watch")).with(act("wait")).next(act("turn")).node,
    {
      type: "sequence",
      parts: [
        {
          type: "parallel",
          parts: [intent("reach"), intent("watch"), intent("wait")],
        },
        intent("turn"),
      ],
    },
  );

  /** A production chain with a verb of its own. */
  class Performer extends AutoMovieEngineChain {
    public turn(): Performer {
      return this.next(act("turn"));
    }
  }
  const own: Performer = new Performer(first.node).with(act("watch")).turn();
  TestValidator.equals(
    "a subclass keeps its own verb after every step",
    own.turn().node,
    {
      type: "sequence",
      parts: [
        { type: "parallel", parts: [intent("reach"), intent("watch")] },
        intent("turn"),
        intent("turn"),
      ],
    },
  );

  const human: AutoMovieMotionHumanChain =
    AutoMovieMotionHumanChain.subject("a").stand();
  const share: IAutoMovieIntentUntilShare = { type: "share", share: 0.5 };
  const legacy: ILegacyShare = { share: 0.5 };
  const cut: IAutoMovieComposition = human.until(share).node;
  const firstCut: IAutoMovieComposition | undefined =
    cut.type === "sequence" ? cut.parts[0] : undefined;
  TestValidator.predicate(
    "the chain keeps the canonical cut it is given",
    firstCut?.type === "intent" && firstCut.intent.until === share,
  );
  TestValidator.equals(
    "the retained-data adapter still reads a legacy share",
    AutoMovieEngineScheduleCut.normalize(legacy),
    share,
  );
}

interface ILegacyShare {
  share: number;
}
