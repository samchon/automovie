import type {
  IAutoMovieCompilerNode,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

/**
 * One performer's immutable track. Supply actions directly to the performer.
 * A modifier addresses the last carrier even after an overlay was appended.
 */
export class AutoMovieMotionHumanChainCore {
  public constructor(
    public readonly subject: string,
    public readonly actions: readonly IAutoMovieMotionPerformance.IAction[] = [],
  ) {}

  /** Bind a declared composition to this performer at a named occurrence. */
  public play(
    props: AutoMovieMotionHumanChainCore.IProps,
  ): AutoMovieMotionHumanChainCore {
    const { law, binding, name, ...placement } = props;
    return new AutoMovieMotionHumanChainCore(this.subject, [
      ...this.actions,
      {
        ...placement,
        program: {
          type: "program",
          id: name,
          location: props.location,
          parameters: [{ type: "human", name: "actor" }],
          commands: [{
            type: "compose",
            id: "action",
            location: props.location,
            input: "actor",
            law,
          }],
          outputs: ["action"],
        },
        bindings: [{
          type: "human",
          name: "actor",
          performer: this.subject,
          ...(binding === undefined ? {} : { binding }),
        }],
      },
    ]);
  }

  /** Cut the carrier at a cue, a realized share or a proximity crossing. */
  public until(
    until: NonNullable<IAutoMovieMotionPerformance.IAction["until"]>,
  ): AutoMovieMotionHumanChainCore {
    return this.modify({ until });
  }

  /** Align the carrier's start or pin one of its named instants. */
  public sync(
    at: IAutoMovieMotionPerformance.IStart,
    align?: string,
  ): AutoMovieMotionHumanChainCore {
    if (align === undefined) return this.modify({ at });
    const carrier: IAutoMovieMotionPerformance.IAction = this.carrier();
    return this.modify({
      pins: [...(carrier.pins ?? []), { name: align, at }],
    });
  }

  /** Build the overlay immediately. Only its declarations survive. */
  public over(
    build: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
  ): AutoMovieMotionHumanChainCore {
    const carrier: IAutoMovieMotionPerformance.IAction = this.carrier();
    const track: AutoMovieMotionHumanChainCore = build(
      new AutoMovieMotionHumanChainCore(this.subject),
    );
    if (track.subject !== this.subject)
      throw new Error("An overlay must belong to its carrier's performer.");
    let previous: IAutoMovieMotionPerformance.IAction | undefined;
    const src = track.actions;
    const overlaid: IAutoMovieMotionPerformance.IAction[] = new Array(src.length);
    for (let i: number = 0; i < src.length; ++i) {
      const action: IAutoMovieMotionPerformance.IAction = src[i]!;
      if (action.overlay !== undefined) {
        overlaid[i] = action;
        continue;
      }
      const placed: IAutoMovieMotionPerformance.IAction =
        previous !== undefined && action.at === undefined && !action.pins?.length
          ? {
              ...action,
              overlay: carrier.id,
              at: {
                type: "instant",
                performer: this.subject,
                anchor: previous.id,
                name: "end",
                calls: [],
                iterations: [],
              },
            }
          : { ...action, overlay: carrier.id };
      previous = placed;
      overlaid[i] = placed;
    }
    return new AutoMovieMotionHumanChainCore(this.subject, [
      ...this.actions,
      ...overlaid,
    ]);
  }

  private carrier(): IAutoMovieMotionPerformance.IAction {
    for (let i: number = this.actions.length - 1; i >= 0; i--) {
      const action: IAutoMovieMotionPerformance.IAction = this.actions[i]!;
      if (action.overlay === undefined) return action;
    }
    throw new Error("Append an action first.");
  }

  private modify(
    change: Pick<IAutoMovieMotionPerformance.IAction, "at" | "until" | "pins">,
  ): AutoMovieMotionHumanChainCore {
    const carrier: IAutoMovieMotionPerformance.IAction = this.carrier();
    return new AutoMovieMotionHumanChainCore(
      this.subject,
      this.actions.map((action: IAutoMovieMotionPerformance.IAction) =>
        action === carrier ? { ...action, ...change } : action,
      ),
    );
  }
}

export namespace AutoMovieMotionHumanChainCore {
  /** The occurrence id and the reusable program name are independent. */
  export interface IProps extends IAutoMovieCompilerNode,
    Pick<IAutoMovieMotionPerformance.IAction, "role" | "duration" | "interruptedBy"> {
    readonly name: string;
    readonly law: IAutoMovieMotionHumanComposition<string, string>;
    readonly binding?: IAutoMovieMotionHumanBinding<string, string>;
  }
}
