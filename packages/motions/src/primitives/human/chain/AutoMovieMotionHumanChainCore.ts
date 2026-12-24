import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerNode,
  IAutoMovieMotionActionCue,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

/**
 * One performer's immutable track. Supply actions directly to the performer.
 * A modifier addresses the last carrier even after an overlay was appended.
 */
export class AutoMovieMotionHumanChainCore {
  /**
   * @param subject The performer.
   * @param actions The actions placed so far.
   * @param location The position of every play that states none.
   * @param offset The actions of the track before the first of these, as an
   *   overlay counts those of its carrier's track.
   */
  public constructor(
    public readonly subject: string,
    public readonly actions: readonly IAutoMovieMotionPerformance.IAction[] = [],
    public readonly location?: IAutoMovieCompilerLocation,
    private readonly offset: number = 0,
  ) {}

  /**
   * Append what a template returned.
   *
   * @example
   *   AutoMovieMotionHumanChain.subject("ana", location)
   *     .play(AutoMovieMotionHumanEveryday.stand({ hold: 2 }))
   *     .over(AutoMovieMotionHumanEveryday.gesture(stroke));
   */
  public play(
    props: AutoMovieMotionHumanChainCore.IProps,
  ): AutoMovieMotionHumanChainCore {
    const {
      law, binding, name,
      id = `${name}#${this.offset + this.actions.length}`,
      location = this.location,
      ...placement
    } = props;
    if (location === undefined)
      throw new Error(`State the location of the track of "${this.subject}" or of its play "${id}".`);
    return this.derive([
      ...this.actions,
      {
        ...placement,
        id,
        location,
        program: {
          type: "program",
          id: name,
          location,
          parameters: [{ type: "human", name: "actor" }],
          commands: [
            {
              type: "compose",
              id: "action",
              location,
              input: "actor",
              law,
            },
          ],
          outputs: ["action"],
        },
        bindings: [
          {
            type: "human",
            name: "actor",
            performer: this.subject,
            ...(binding === undefined ? {} : { binding }),
          },
        ],
      },
    ]);
  }

  /** Cut the carrier at a cue, a realized share or a proximity crossing. */
  public until(
    until: NonNullable<IAutoMovieMotionPerformance.IAction["until"]>,
  ): AutoMovieMotionHumanChainCore {
    return this.modify({ until });
  }

  /**
   * Align the carrier's start or pin one of its named instants.
   *
   * @example
   *   // Ben takes the mug at the instant Ana offers it.
   *   ben.sync(ana.at("offered"), "taken");
   */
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

  /**
   * Name an instant of the carrier for another track to wait for.
   *
   * @param name The instant. The carrier's decisive one when null.
   * @param offset Signed film seconds after it. None when absent.
   */
  public at(name: string | null, offset?: number): IAutoMovieMotionActionCue {
    return {
      type: "instant",
      performer: this.subject,
      anchor: this.carrier().id,
      name,
      ...(offset === undefined ? {} : { offset }),
    };
  }

  /**
   * Lay an action over the carrier, or actions one after another.
   *
   * An action that states neither `at` nor `pins` begins where the one before it
   * in the same overlay ends; the first begins with the carrier. Separate overlays
   * of one carrier begin together.
   *
   * @example
   *   // Tilt the head on the word, then nod.
   *   ana.over([{ ...tilt, at: word }, nod]);
   *
   * @param overlay One play, several in order, or a track built apart. The plays of
   *   such a track need ids of their own, since both tracks number theirs from 0.
   * @returns The track with the overlay on its last carrier.
   */
  public over(
    overlay:
      | AutoMovieMotionHumanChainCore.IProps
      | readonly AutoMovieMotionHumanChainCore.IProps[]
      | AutoMovieMotionHumanChainCore,
  ): AutoMovieMotionHumanChainCore {
    const carrier: IAutoMovieMotionPerformance.IAction = this.carrier();
    const plays: readonly AutoMovieMotionHumanChainCore.IProps[] | AutoMovieMotionHumanChainCore =
      "name" in overlay ? [overlay] : overlay;
    const track: AutoMovieMotionHumanChainCore = plays instanceof AutoMovieMotionHumanChainCore
      ? plays
      : plays.reduce<AutoMovieMotionHumanChainCore>(
          (built, play) => built.play(play),
          new AutoMovieMotionHumanChainCore(
            this.subject,
            [],
            this.location,
            this.offset + this.actions.length,
          ),
        );
    if (track.subject !== this.subject)
      throw new Error("An overlay must belong to its carrier's performer.");
    let previous: IAutoMovieMotionPerformance.IAction | undefined;
    const src = track.actions;
    const overlaid: IAutoMovieMotionPerformance.IAction[] = new Array(
      src.length,
    );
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
              },
            }
          : { ...action, overlay: carrier.id };
      previous = placed;
      overlaid[i] = placed;
    }
    return this.derive([...this.actions, ...overlaid]);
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
    return this.derive(
      this.actions.map((action: IAutoMovieMotionPerformance.IAction) =>
        action === carrier ? { ...action, ...change } : action,
      ),
    );
  }

  private derive(
    actions: readonly IAutoMovieMotionPerformance.IAction[],
  ): AutoMovieMotionHumanChainCore {
    return new AutoMovieMotionHumanChainCore(
      this.subject,
      actions,
      this.location,
      this.offset,
    );
  }
}

export namespace AutoMovieMotionHumanChainCore {
  /** A play and where it stands on its track. */
  export interface IProps
    extends
      IAutoMovieMotionHumanPlay,
      Partial<IAutoMovieCompilerNode>,
      Pick<IAutoMovieMotionPerformance.IAction, "duration" | "interruptedBy" | "at" | "until" | "pins" | "overlay"> {
    /**
     * Name of this occurrence, unique on the track. The play's name and the
     * number of actions before it when absent, such as `nod#2`.
     */
    readonly id?: string;

    /** Authored position. The track's own when absent. */
    readonly location?: IAutoMovieCompilerLocation;
  }
}
