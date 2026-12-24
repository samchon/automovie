import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { here } from "../here";
import { motionSession } from "./humanPerformance";
import { checkMotionFeatureCase } from "../../../executable/cases/feature/checkMotionFeatureCase";
import { playMotionFeatureCase } from "../../../executable/cases/feature/playMotionFeatureCase";
import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";
import type { IMotionCaptureCase } from "../../../executable/internal/IMotionCaptureCase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";

const location = here();

/**
 * Play declared operations of one performer through the performance, twice,
 * and list every finding.
 *
 * The operations are one layer over the entered body on the given phases.
 * The list holds the refusal or the broken bounds every motion keeps (contact,
 * slip, clearance, joint range, continuity and balance), each unkept promise,
 * and each pose that differs between the two plays at the judged seconds. An
 * empty list means the operations keep their promises.
 *
 * @param props The case, the phases and the operations.
 * @param session Open a separate declaration entry for each play.
 * @returns The findings, empty when none.
 */
export function playHumanOperand(props: playHumanOperand.IProps, session: () => AutoMovieCompiler = motionSession): string[] {
  return playHumanOperand.feature({
    name: props.name,
    location: props.location ?? location,
    performers: props.performers ?? [{ subject: "a", body: "m-average" }],
    ...(props.props === undefined ? {} : { props: props.props }),
    composition: playHumanOperand.compose(props),
    promises: props.promises,
  }, session);
}
export namespace playHumanOperand {
  /**
   * Play a whole case, such as an act several performers do together, twice
   * and list every finding as {@link playHumanOperand} does.
   *
   * @param feature The case.
   * @param session Open a separate declaration entry for each play.
   * @returns The findings, empty when none.
   */
  export function feature(feature: IMotionFeatureCase, session: () => AutoMovieCompiler = motionSession): string[] {
    const first: IMotionCaptureCase = checkMotionFeatureCase(session(), feature);
    const findings: string[] = [
      ...(first.diagnostics ?? [])
        .filter(({ severity }) => severity === "error")
        .map((error) => `${"axis" in error ? error.axis : error.path}: ${error.reason}`),
      ...(first.verdicts ?? [])
        .filter(({ passed }) => !passed)
        .map((verdict) => `${verdict.name}: ${verdict.detail}`),
    ];
    const second: IMotionCaptureCase = checkMotionFeatureCase(session(), feature);
    assert.deepEqual(second.verdicts, first.verdicts);
    assert.deepEqual(second.diagnostics, first.diagnostics);
    assert.deepEqual(second.times, first.times);
    assert.deepEqual(second.performers.map(({ id }) => id), first.performers.map(({ id }) => id));
    first.performers.forEach((performer, index): void => {
      for (const { time } of first.times)
        if (JSON.stringify(performer.pose(time)) !== JSON.stringify(second.performers[index]!.pose(time)))
          findings.push(`determinism: ${performer.id} differs between two plays at ${time} s`);
    });
    return findings;
  }

  /**
   * Play declared operations that no body can do and list what the compiler
   * refuses, each as its producer, its kind, the refused value and the reason.
   *
   * @param props The case, without promises, since a refused play shows nothing.
   * @param session Open the declaration entry of the play.
   * @returns The refusals, empty when the compiler plays the operations.
   */
  export function refusals(props: Omit<IProps, "promises">, session: () => AutoMovieCompiler = motionSession): string[] {
    const played = playMotionFeatureCase(session(), {
      name: props.name,
      location: props.location ?? location,
      performers: props.performers ?? [{ subject: "a", body: "m-average" }],
      ...(props.props === undefined ? {} : { props: props.props }),
      composition: compose(props),
      promises: [],
    });
    return played.success ? [] : played.errors.map((error) =>
      `${"producer" in error ? `${error.producer} ${error.kind}` : error.path} ${JSON.stringify(error.value)}: ${error.reason}`);
  }

  /**
   * Require each played case to keep its promises and each stated outcome to
   * be as expected, judging all of them together so one failure hides no
   * other.
   *
   * @param cases The cases to play, each judged by {@link feature}.
   * @param stated Outcomes read off a film, each with the value it must have.
   */
  export function keeps(
    cases: readonly IMotionFeatureCase[],
    stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>> = {},
  ): void {
    assert.deepEqual(
      {
        stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
        played: Object.fromEntries(cases.map((played) => [played.name, feature(played)])),
      },
      {
        stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
        played: Object.fromEntries(cases.map(({ name }) => [name, []])),
      },
    );
  }

  /**
   * The composition that plays the declared operations as one action of the
   * performer, after the actions `before` gives.
   *
   * @param props The phases, the operations and who plays them.
   * @returns The composition.
   */
  export function compose(
    props: Pick<IProps, "phases" | "declare" | "subject" | "action" | "before" | "playing" | "alongside" | "location">,
  ): AutoMovieMotionHumanChainCore | readonly AutoMovieMotionHumanChainCore[] {
    const prefix = AutoMovieMotionHumanChain.subject(props.subject ?? "a");
    const track = props.before?.(prefix) ?? prefix;
    const operations = props.declare();
    const name = props.action ?? "act";
    const chain = track.play({
      name, id: props.playing?.anchor ?? name, location: props.location ?? location,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "operations", over: ["base"] }],
        policy: {},
      },
      binding: {
        timing: isPhases(props.phases)
          ? {
              phases: props.phases.map(({ length, ...phase }) => ({
                fixed: true, event: false, ...phase,
                length: typeof length === "function" ? length(operations) : length,
              })),
            }
          : props.phases,
        groups: { operations },
      },
    });
    return props.alongside === undefined ? chain : [chain, ...props.alongside.flat()];
  }

  /** One phase of the declared clock. */
  export interface IPhase {
    /** The instant it opens at. */
    name: string;

    /**
     * Seconds, or the length an operation declares, such as the approach that
     * ends as the hands meet a prop, given the declared operations.
     */
    length: number | ((operations: readonly IAutoMovieMotionHumanOperand[]) => IAutoMovieMotionHumanOperationLength);

    /** Whether no manner scales it; `true` when absent. */
    fixed?: boolean;

    /** Whether its opening is published as an event; `false` when absent. */
    event?: boolean;
  }

  /** A case of one performer's operations. */
  export interface IProps {
    /** The case's name, unique in kebab case. */
    name: string;
    location?: IAutoMovieCompilerLocation;

    /**
     * The phases in order, or a clock the operations' own declaration states,
     * such as a gesture's.
     */
    phases: readonly IPhase[] | IAutoMovieMotionHumanPhases.ISequence<string, string>;

    /** The operations, declared afresh for each play. */
    declare: () => readonly IAutoMovieMotionHumanOperand[];

    /** What the operations promise, at least one. */
    promises: readonly IMotionFeaturePromise[];

    /** The people; one `m-average` performer `a` when absent. */
    performers?: IMotionFeatureCase["performers"];

    /** Who plays the operations; `a` when absent. */
    subject?: string;

    /** The action's name, for events of a named action; `act` when absent. */
    action?: string;

    /** The props on the stage. */
    props?: IMotionFeatureCase["props"];

    /**
     * The performer's actions before the operations, such as taking up the
     * tool they use; none when absent.
     */
    before?: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore;

    /** The placed id selected by an answering action. */
    playing?: { anchor: string };

    /** One or more independently placed tracks. */
    alongside?: readonly (AutoMovieMotionHumanChainCore | readonly AutoMovieMotionHumanChainCore[])[];
  }
}

/** Whether the phases are listed by the case rather than a declared clock. */
function isPhases(
  phases: playHumanOperand.IProps["phases"],
): phases is readonly playHumanOperand.IPhase[] {
  return Array.isArray(phases);
}
