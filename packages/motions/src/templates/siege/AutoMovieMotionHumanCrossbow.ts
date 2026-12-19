import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { layOnLine } from "../../internal/aimed-line/layOnLine";
import { sightLine } from "../../internal/aimed-line/sightLine";
import { performSided } from "../../internal/layered-action/performSided";
import { THEN_OPERAND } from "../../internal/layered-action/THEN_OPERAND";
import { CROSSBOW_POSES } from "../../internal/siege/CROSSBOW_POSES";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

/**
 * A crossbowman spanning the bow by its stirrup or its crank, loading a bolt,
 * aiming and shooting.
 */
export namespace AutoMovieMotionHumanCrossbow {
  /** The carriages a crossbow is presented to. */
  export type Carriage = "aim" | "ready";

  /** A crossbow spanned with a foot in its stirrup. */
  export interface ISpanStirrup {
    /** The staged crossbow, with its `stirrup` and `string`. */
    crossbow: string;

    /** The hand that pulls the string; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** The foot in the stirrup; opposite of `hand` when absent. */
    foot?: AutoMovieHumanSide;

    /**
     * How far the string is drawn, metres; 5.5 in (0.1397) when absent
     * (Payne-Gallwey 1903, p. 134).
     *
     * @exclusiveMinimum 0
     */
    travel?: number;

    /**
     * How far the trunk leans over the stock, degrees, 0 to 45; 18 when absent
     * (provisional).
     *
     * @minimum 0
     * @maximum 45
     */
    lean?: number;

    /**
     * Seconds of the draw; 0.9 when absent (provisional).
     *
     * @exclusiveMinimum 0
     */
    draw?: number;
  }

  /** A crossbow spanned by its cranequin. */
  export interface ISpanCranequin {
    /** The staged crossbow, with its `crank` and, to steady it, `foreEnd`. */
    crossbow: string;

    /** The hand on the crank; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * How far the crank turns, degrees, up to 30 full turns (10800), the whole
     * draw (Payne-Gallwey 1903, p. 134); one full turn when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 10800
     */
    angle?: number;

    /**
     * Seconds of the winding; 0.7 for each turn and at least 0.4 when absent
     * (provisional).
     *
     * @exclusiveMinimum 0
     */
    wind?: number;

    /**
     * Whether the other hand holds `foreEnd` while the crank turns. It keeps a
     * crossbow it already holds. False when absent.
     */
    steady?: boolean;
  }

  /** A held bolt laid on the string. */
  export interface ILoadBolt {
    /** The crossbow, with its `nock`. */
    crossbow: string;

    /** The held bolt, with its `nock`. */
    bolt: string;

    /** The hand that holds the bolt; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;
  }

  /** A held crossbow brought to a carriage. */
  export interface IAim {
    /** The held crossbow, with its `grip`, `butt` and `rail`. */
    crossbow: string;

    /**
     * The shooting hand, which holds `grip`; the hand that holds the crossbow
     * when absent, or the dominant hand when not one alone does.
     */
    hand?: AutoMovieHumanSide;

    /** What is aimed at; a point 10 m ahead on the heading when absent. */
    target?: IAutoMovieMotionTarget;

    /** The carriage; `aim` when absent. */
    carriage?: Carriage;

    /**
     * Seconds held once there, at least 0; 1 when absent (provisional).
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** One shot from a held crossbow. */
  export type IShoot = Pick<IAim, "crossbow" | "hand" | "target"> &
    (IBolt | { bolt?: undefined; speed?: undefined });

  /** A bolt shot from a crossbow. */
  export interface IBolt {
    /** The bolt, which leaves along its `nock` to `tip`. */
    bolt: string;

    /**
     * The bolt's speed, metres per second.
     *
     * Measured:
     *
     * - 49 with an 80 g bolt and 48.5 with 125 g, from a replica medieval steel bow
     *   of 780 lb drawn 6 in, by its maker.
     * - 69.3 with an 81.3 g bolt, from a replica medieval composite bow of 1200 lb
     *   with a 190 mm power stroke, by its makers (read from a transcription).
     * - 107 with a 23.7 g bolt, from a modern recurve crossbow of 225 lb.
     * - 67 with a 25 g bolt, from a modern crossbow, by Doppler radar (Read, Hazael
     *   and Critchley 2023).
     * - 53 at impact with a 9.5 g bolt, from a pistol crossbow rated 80 lb.
     *
     * @minimum 0
     * @see http://myarmoury.com/talk/viewtopic.php?t=19926&postdays=0&postorder=asc&start=198
     * @see https://myarmoury.com/talk/viewtopic.php?p=331826
     * @see https://doi.org/10.1007/s12024-023-00598-2
     * @see https://www.americanhunter.org/articles/2009/7/20/excalibur-equinox/
     * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC12223339/
     */
    speed: number;
  }

  /**
   * Span a crossbow: brace a foot in its stirrup, lean over the stock and pull
   * the string back to the nut.
   *
   * @param context The performer and the crossbow within reach of a foot and a
   *   hand.
   * @returns The spanning, with `draw` and `spanned`, which is decisive. The
   *   head and the other arm stay free.
   * @mechanics delegated
   */
  export function spanStirrup(
    context: IAutoMovieMotionHumanActionContext<ISpanStirrup>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: ISpanStirrup = context.params;
    const lean: number = p.lean ?? 18;
    return performSided(context, p.hand ?? DOMINANT, (hand: AutoMovieHumanSide) => ({
      decisive: "spanned",
      yields: ["head", ...arm(opposite(hand))],
      timing: {
        phases: [
          { name: "approach", length: 0.5, event: false },
          { name: "draw", length: p.draw ?? 0.9 },
          { name: "spanned", length: 0.5 },
        ],
      },
      body: [
        AutoMovieMotionHumanFoot.plant({
          side: p.foot ?? opposite(hand),
          target: { type: "site", entity: p.crossbow, site: "stirrup" },
          start: "draw",
          end: "spanned",
        }),
        ...(lean > 0
          ? [
              AutoMovieMotionHumanTrunk.lean({
                start: "start",
                end: "end",
                toward: { type: "heading", azimuth: 0 },
                angle: lean,
              }),
            ]
          : []),
      ],
      limbs: [
        AutoMovieMotionHumanGrip.drive({
          target: { type: "site", entity: p.crossbow, site: "string" },
          effector: { type: "hand", side: hand, surface: "grip" },
          mechanism: { type: "slide", travel: p.travel ?? STRING_TRAVEL },
          start: "start",
          time: "draw",
          holdEnd: "spanned",
          end: "end",
        }),
      ],
    }));
  }

  /**
   * Span a crossbow by turning its crank, which draws the string.
   *
   * @param context The performer and the crossbow's crank within reach.
   * @returns The spanning, with `wind` and `spanned`, which is decisive. The
   *   head stays free, and so does the other arm when it holds nothing of the
   *   crossbow.
   * @mechanics delegated
   */
  export function spanCranequin(
    context: IAutoMovieMotionHumanActionContext<ISpanCranequin>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: ISpanCranequin = context.params;
    const angle: number = p.angle ?? 360;
    return performSided(context, p.hand ?? DOMINANT, (hand: AutoMovieHumanSide) => ({
      decisive: "spanned",
      yields: ["head"],
      timing: {
        phases: [
          { name: "approach", length: 0.5, event: false },
          {
            name: "wind",
            length: p.wind ?? {
              type: "longest",
              of: [
                0.4,
                {
                  type: "paced",
                  amount: angle,
                  pace: { amount: 360, seconds: 0.7 },
                },
              ],
            },
          },
          { name: "spanned", length: 0.4 },
        ],
      },
      limbs: [
        steady(context, opposite(hand)),
        AutoMovieMotionHumanGrip.drive({
          target: { type: "site", entity: p.crossbow, site: "crank" },
          effector: { type: "hand", side: hand, surface: "grip" },
          mechanism: { type: "turn", angle },
          start: "start",
          time: "wind",
          holdEnd: "spanned",
          end: "end",
        }),
      ],
    }));
  }

  /**
   * Lay a held bolt's nock on the crossbow's.
   *
   * @param context The performer with the bolt in hand and the crossbow within
   *   reach.
   * @returns The loading, with the events of
   *   `AutoMovieMotionHumanHandling.putDown`.
   * @mechanics delegated
   */
  export function loadBolt(
    context: IAutoMovieMotionHumanActionContext<ILoadBolt>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: ILoadBolt = context.params;
    return AutoMovieMotionHumanHandling.putDown({
      ...context,
      params: {
        prop: p.bolt,
        hand: p.hand,
        onto: { prop: p.crossbow, point: "nock", via: "nock" },
      },
    });
  }

  /**
   * Bring a held crossbow to the line of aim or the ready carriage and hold it.
   *
   * @param context The performer with the crossbow in hand.
   * @returns The aim, `aimed` decisive 0.7 s after the start (provisional). The
   *   head and the other arm stay free.
   * @mechanics delegated
   */
  export function aim(
    context: IAutoMovieMotionHumanActionContext<IAim>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IAim = context.params;
    return performSided(context, p.hand ?? holding(p.crossbow), (hand: AutoMovieHumanSide) => ({
      decisive: "aimed",
      yields: ["head", ...arm(opposite(hand))],
      timing: {
        phases: [
          { name: "raise", length: 0.7, event: false },
          { name: "aimed", length: p.hold ?? 1, fixed: true },
        ],
      },
      limbs: [
        AutoMovieMotionHumanReach.arm({
          side: hand,
          stages: [
            layOnLine(
              stock(p.crossbow),
              sightLine(`${hand}Eye`, p.target),
              CROSSBOW_POSES[p.carriage ?? "aim"],
              "aimed",
            ),
          ],
        }),
      ],
      effects: [
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: p.crossbow,
          sides: [hand],
          start: "start",
          end: "end",
        }),
      ],
    }));
  }

  /**
   * Shoot a held crossbow.
   *
   * The trigger breaks on the line of aim at `break`, 0.12 s after the start,
   * where the bolt leaves. The stock kicks for 0.08 s to `risen` and is back on
   * the line 0.25 s later (provisional).
   *
   * @param context The performer with the crossbow in hand.
   * @returns The shot, `break` decisive. The head and the other arm stay free.
   * @mechanics delegated
   */
  export function shoot(
    context: IAutoMovieMotionHumanActionContext<IShoot>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IShoot = context.params;
    const bow: IAutoMovieMotionHumanEffectorHeld = stock(p.crossbow);
    return performSided<"press" | "break" | "risen" | "start" | "end">(
      context,
      p.hand ?? holding(p.crossbow),
      (hand: AutoMovieHumanSide) => {
        const line: ReturnType<typeof sightLine> = sightLine(`${hand}Eye`, p.target);
        return {
          decisive: "break",
          yields: ["head", ...arm(opposite(hand))],
          timing: {
            phases: [
              { name: "press", length: 0.12, event: false },
              { name: "break", length: 0.08 },
              { name: "risen", length: 0.25 },
            ],
          },
          limbs: [
            AutoMovieMotionHumanReach.arm({
              side: hand,
              stages: [
                layOnLine(bow, line, CROSSBOW_POSES.aim, "break"),
                layOnLine(bow, line, CROSSBOW_POSES.recoil, "risen"),
                layOnLine(bow, line, CROSSBOW_POSES.aim, "end"),
              ],
            }),
          ],
          effects: [
            AutoMovieMotionHumanCustody.prepareCarry({
              prop: p.crossbow,
              sides: [hand],
              start: "start",
              end: "end",
            }),
            ...(p.bolt === undefined
              ? []
              : [
                  AutoMovieMotionHumanCustody.loose({
                    prop: p.bolt,
                    time: "break" as const,
                    line: { type: "own", from: "nock", to: "tip" },
                    speed: p.speed,
                  }),
                ]),
          ],
        };
      },
    );
  }

  /** The string's draw, metres (Payne-Gallwey, The Crossbow, 1903, p. 134). */
  const STRING_TRAVEL: number = 5.5 * 0.0254;

  /** The hand that holds the crossbow, or the dominant one when not one alone does. */
  function holding(crossbow: string): IAutoMovieMotionHumanSideRule {
    return { type: "holder", prop: crossbow, otherwise: DOMINANT };
  }

  /** The dominant hand. */
  const DOMINANT: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand" };

  /** The other hand keeps the crossbow it holds, or steadies it when asked. */
  function steady(
    context: IAutoMovieMotionHumanActionContext<ISpanCranequin>,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand<"start" | "wind" | "spanned" | "end"> {
    const crossbow: string = context.params.crossbow;
    return {
      type: "holdsProp",
      side,
      prop: crossbow,
      [THEN_OPERAND]: AutoMovieMotionHumanCustody.prepareCarry({
        prop: crossbow,
        sides: [side],
        start: "start",
        end: "end",
      }),
      ...(context.params.steady !== true
        ? {}
        : {
            otherwise: AutoMovieMotionHumanGrip.on({
              side,
              target: { type: "site", entity: crossbow, site: "foreEnd" },
              start: "start",
              time: "wind",
              release: "spanned",
              back: "end",
              take: false,
            }),
          }),
    };
  }

  /** The stock's line, from the butt to the rail, held at the grip. */
  function stock(crossbow: string): IAutoMovieMotionHumanEffectorHeld {
    return {
      type: "held",
      prop: crossbow,
      site: "grip",
      axis: { from: "butt", to: "rail" },
    };
  }

  /** The other side. */
  function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "right" ? "left" : "right";
  }

  /** An arm with its hand. */
  function arm(
    side: AutoMovieHumanSide,
  ): ["leftArm", "leftHand"] | ["rightArm", "rightHand"] {
    return side === "left"
      ? ["leftArm", "leftHand"]
      : ["rightArm", "rightHand"];
  }
}
