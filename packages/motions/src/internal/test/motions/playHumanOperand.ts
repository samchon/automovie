import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { checkMotionFeatureCase } from "../../../executable/cases/feature/checkMotionFeatureCase";
import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";
import type { IMotionCaptureCase } from "../../../executable/internal/IMotionCaptureCase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";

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
 * @returns The findings, empty when none.
 */
export function playHumanOperand(props: playHumanOperand.IProps): string[] {
  return playHumanOperand.feature({
    name: props.name,
    performers: props.performers ?? [{ subject: "a", body: "m-average" }],
    ...(props.props === undefined ? {} : { props: props.props }),
    composition: playHumanOperand.compose(props),
    promises: props.promises,
  });
}
export namespace playHumanOperand {
  /**
   * Play a whole case, such as an act several performers do together, twice
   * and list every finding as {@link playHumanOperand} does.
   *
   * @param feature The case.
   * @returns The findings, empty when none.
   */
  export function feature(feature: IMotionFeatureCase): string[] {
    const first: IMotionCaptureCase = checkMotionFeatureCase(feature);
    const findings: string[] = [
      ...(first.diagnostics ?? [])
        .filter(({ severity }) => severity === "error")
        .map((error) => `${"axis" in error ? error.axis : error.path}: ${error.reason}`),
      ...(first.verdicts ?? [])
        .filter(({ passed }) => !passed)
        .map((verdict) => `${verdict.name}: ${verdict.detail}`),
    ];
    const second: IMotionCaptureCase = checkMotionFeatureCase(feature);
    first.performers.forEach((performer, index): void => {
      for (const { time } of first.times)
        if (JSON.stringify(performer.pose(time)) !== JSON.stringify(second.performers[index]!.pose(time)))
          findings.push(`determinism: ${performer.id} differs between two plays at ${time} s`);
    });
    return findings;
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
    props: Pick<IProps, "phases" | "declare" | "subject" | "action" | "before" | "playing" | "alongside">,
  ): IAutoMovieComposition {
    const chain: AutoMovieMotionHumanChain = (props.before ?? ((chain) => chain))(AutoMovieMotionHumanChain.subject(props.subject ?? "a")).play({
      ...props.playing,
      name: props.action ?? "act",
      template: (context: IAutoMovieMotionHumanActionContext<object>) => {
        const operations: readonly unknown[] = props.declare();
        return LAYER(context, {
          timing: isPhases(props.phases)
            ? {
                phases: props.phases.map(({ length, ...phase }) => ({
                  fixed: true,
                  event: false,
                  ...phase,
                  length: typeof length === "function" ? length(operations) : length,
                })),
                names: {},
              }
            : props.phases,
          groups: [[...operations]],
        } as never);
      },
      params: {},
    });
    return (props.alongside === undefined ? chain : chain.with(...props.alongside)).node;
  }

  /** One phase of the declared clock. */
  export interface IPhase {
    /** The instant it opens at. */
    name: string;

    /**
     * Seconds, or the length an operation declares, such as the approach that
     * ends as the hands meet a prop, given the declared operations.
     */
    length: number | ((operations: readonly unknown[]) => IAutoMovieMotionHumanOperationLength);

    /** Whether no manner scales it; `true` when absent. */
    fixed?: boolean;

    /** Whether its opening is published as an event; `false` when absent. */
    event?: boolean;
  }

  /** A case of one performer's operations. */
  export interface IProps {
    /** The case's name, unique in kebab case. */
    name: string;

    /**
     * The phases in order, or a clock the operations' own declaration states,
     * such as a gesture's.
     */
    phases: readonly IPhase[] | IAutoMovieMotionHumanPhases.ISequence<string, string>;

    /** The operations, declared afresh for each play. */
    declare: () => readonly unknown[];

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
    before?: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain;

    /**
     * What the composition must know of the action before it is prepared,
     * such as the prop it takes out of flight; nothing when absent.
     */
    playing?: Pick<IAutoMovieMotionHumanPlaying, "anchor" | "catching" | "reads">;

    /** The other performers' actions, played alongside; none when absent. */
    alongside?: readonly IAutoMovieComposition.IPart[];
  }
}

/** Whether the phases are listed by the case rather than a declared clock. */
function isPhases(
  phases: playHumanOperand.IProps["phases"],
): phases is readonly playHumanOperand.IPhase[] {
  return Array.isArray(phases);
}

/** One layer of declared operations over the entered body. */
const LAYER = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});
