import type { IAutoMovieComposition, IAutoMovieMotionHumanActionContext } from "@automovie/interface";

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
  const feature: IMotionFeatureCase = {
    name: props.name,
    performers: props.performers ?? [{ subject: "a", body: "m-average" }],
    ...(props.props === undefined ? {} : { props: props.props }),
    composition: playHumanOperand.compose(props),
    promises: props.promises,
  };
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
export namespace playHumanOperand {
  /**
   * The composition that plays the declared operations as one action of the
   * performer, after the actions `before` gives.
   *
   * @param props The phases, the operations and who plays them.
   * @returns The composition.
   */
  export function compose(
    props: Pick<IProps, "phases" | "declare" | "subject" | "action" | "before">,
  ): IAutoMovieComposition {
    return (props.before ?? ((chain) => chain))(AutoMovieMotionHumanChain.subject(props.subject ?? "a")).play({
      name: props.action ?? "act",
      template: (context: IAutoMovieMotionHumanActionContext<object>) =>
        LAYER(context, {
          timing: {
            phases: props.phases.map((phase) => ({ fixed: true, event: false, ...phase })),
            names: {},
          },
          groups: [[...props.declare()]],
        } as never),
      params: {},
    }).node;
  }

  /** One phase of the declared clock. */
  export interface IPhase {
    /** The instant it opens at. */
    name: string;

    /** Seconds. */
    length: number;

    /** Whether no manner scales it; `true` when absent. */
    fixed?: boolean;

    /** Whether its opening is published as an event; `false` when absent. */
    event?: boolean;
  }

  /** A case of one performer's operations. */
  export interface IProps {
    /** The case's name, unique in kebab case. */
    name: string;

    /** The phases in order. */
    phases: readonly IPhase[];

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
  }
}

/** One layer of declared operations over the entered body. */
const LAYER = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});
