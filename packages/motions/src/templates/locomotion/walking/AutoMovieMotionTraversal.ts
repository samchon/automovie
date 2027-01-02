import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPhasePose,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { brought } from "../../../internal/statement/brought";
import { labelled } from "../../../internal/statement/labelled";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { phaseBody } from "../../../internal/templates/phaseBody";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import type { AutoMovieMotionHandling } from "../../interaction/handling/AutoMovieMotionHandling";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

const { act, at } = labelled("Traversal");

/**
 * Pure-animator locomotion-manipulation and specialized traversal templates built on
 * {@link AutoMovieMotionPosture.phase} and public contact/reach primitives.
 *
 * Covers carrying a level tray while walking, stair carrying, picking up a low object in
 * stride, narrow-corridor pass-by / give-way, crouched duck walking, stepped 180-degree
 * about-face turns, narrow-beam / banked balance stepping, and low-obstacle vault steps.
 */
export namespace AutoMovieMotionTraversal {
  /** Shared locomotion parameters for phase-driven walking traversals. */
  export interface IBaseTravel extends IAutoMovieMotionStart {
    /** Who traverses. */
    readonly body: IAutoMovieMotionBody;

    /** Total forward travel along the starting heading in metres. */
    readonly distance: IAutoMovieStagingNumber;

    /**
     * Number of steps (including the closing step).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps: number;

    /** Total duration across all steps and settling in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Foot that moves first. Defaults to `"left"`. */
    readonly first?: AutoMovieBodySide;

    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Optional swing clearance height in metres. */
    readonly lift?: IAutoMovieStagingNumber;
  }

  /** Walking smoothly while carrying a tray or platter level with both hands. */
  export interface ITrayCarry extends IBaseTravel {
    /** Optional hand-to-tray grips held from `begin` through `end`. */
    readonly grips?: readonly IAutoMovieMotionJoin[];

    /** Optional level-keeping target for the carried tray across the walk. */
    readonly keeps?: AutoMovieMotionReach.IThrough.IPlace | null;
  }

  /**
   * Walk smoothly while carrying a tray or platter level with both hands, then stop cleanly.
   *
   * Uses reduced torso yaw and steady two-hand carrying arm channels via
   * {@link AutoMovieMotionPosture.phase}, optionally attaching prop grips via
   * {@link AutoMovieMotionContact.hold} and level-keeping wishes via
   * {@link AutoMovieMotionReach.bring}.
   *
   * @returns The act with `begin`, step beat moments (`off<n>`, `mid<n>`, `land<n>`),
   *   `settled`, and `end`.
   */
  export function trayCarry(props: ITrayCarry): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      steps: count,
      duration,
      first = "left",
      support,
      lift = 0.07,
      grips = [],
      keeps = null,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const arms = phaseBody.trayCarryChannels(body);
    const beatFor = (
      swing: AutoMovieBodySide,
      isClosing: boolean,
    ): IAutoMovieStagingPhasePose.IBeat => {
      const { swingChain, stanceChain, stance } = phaseBody.legPair(chains, swing);
      const swayX: number = stance === "left" ? 0.015 : -0.015;
      const landAdvance: number = isClosing ? 0.5 : 1;
      return {
        weight: 1,
        advance: landAdvance,
        keys: [
          {
            name: "off",
            phase: 0.2,
            root: { progress: 0.15, offset: { x: swayX, y: -0.01 }, yaw: 0 },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
            ],
          },
          {
            name: "mid",
            phase: 0.6,
            root: { progress: isClosing ? 0.28 : 0.55, offset: { x: swayX, y: 0.005 }, yaw: 0 },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
            ],
          },
          {
            name: "land",
            phase: 1,
            root: { progress: landAdvance, offset: { x: 0, y: -0.01 }, yaw: 0 },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
            ],
          },
        ],
      };
    };
    const walkPhase = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.phase({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: distance,
        chains,
        repeat: {
          count,
          cycle: [beatFor(first, false), beatFor(second, false)],
          last: [beatFor(first, true), beatFor(second, true)],
        },
        settle: {
          weight: 0.4,
          advance: 0,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { progress: 0, offset: { x: 0, y: 0 }, yaw: 0 },
              channels: arms,
              targets: phaseBody.bothPlanted(chains),
            },
          ],
        },
      });
    if (grips.length === 0 && keeps === null) {
      return walkPhase(start.id, start.from, start.until);
    }
    return act(start, () => ({
      moments: [after("end", at("way/walks/end"), 0)],
      way: [
        walkPhase("walks", at("begin")),
        ...grips.map((grip, index): StatementDraft =>
          AutoMovieMotionContact.hold({
            ...grip,
            id: `grips${index}`,
            location: start.location,
            from: at("begin"),
            lasts: at("end"),
            stance: UNSTATED,
          })),
        ...(keeps === null
          ? []
          : [brought("keeps", start.location, at("begin"), keeps, at("end"))]),
      ],
    }));
  }

  /** Walking across elevation steps (stairs) while carrying a load. */
  export interface IStairCarry extends IBaseTravel {
    /**
     * Vertical elevation change per step in metres (positive ascending, negative descending).
     */
    readonly rise: IAutoMovieStagingNumber;

    /** Authored arm carrying posture preset. Defaults to `"twoHand"`. */
    readonly carryPosture?: "twoHand" | "leftArm" | "rightArm" | "none";

    /** Optional hand-to-load grips held across the stair traversal. */
    readonly grips?: readonly IAutoMovieMotionJoin[];
  }

  /**
   * Walk across elevation steps (up or down stairs) while carrying a load.
   *
   * Raises or lowers each footfall and the pelvis declaratively by multiples of `rise` via
   * symbolic sums without local arithmetic.
   *
   * @returns The act with `begin`, step beat moments (`off<n>`, `mid<n>`, `land<n>`),
   *   `settled`, and `end`.
   */
  export function stairCarry(props: IStairCarry): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      rise: rawRise,
      steps: count,
      duration,
      first = "left",
      support,
      lift = 0.14,
      carryPosture = "twoHand",
      grips = [],
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const rise: IAutoMovieStagingNumber = sharedNumber("@Posture/stairRise", rawRise);
    const postureChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 10),
      phaseBody.channel(body, "chest", "twist", 0),
      ...(carryPosture === "twoHand"
        ? [
            ...phaseBody.armChannels(body, "left", 28, 10, -8, 86, -10, 0),
            ...phaseBody.armChannels(body, "right", 28, 10, -8, 86, -10, 0),
          ]
        : carryPosture === "leftArm"
          ? phaseBody.armChannels(body, "left", 16, 14, 0, 72, 0, 0)
          : carryPosture === "rightArm"
            ? phaseBody.armChannels(body, "right", 16, 14, 0, 72, 0, 0)
            : []),
    ];
    const finalLevel: number = count === 1 ? 1 : count - 1;
    const stepBeats: IAutoMovieStagingPhasePose.IBeat[] = Array.from(
      { length: count },
      (_, index): IAutoMovieStagingPhasePose.IBeat => {
        const swing: AutoMovieBodySide = index % 2 === 0 ? first : second;
        const isClosing: boolean = count > 1 && index === count - 1;
        const { swingChain, stanceChain, stance } = phaseBody.legPair(chains, swing);
        const swayX: number = stance === "left" ? 0.02 : -0.02;
        const landAdvance: number = isClosing ? 0.5 : 1;
        const prevLevel: number = index;
        const nextLevel: number = isClosing ? count - 1 : index + 1;
        const offY: IAutoMovieStagingNumber = phaseBody.offsetBy(
          phaseBody.scale(rise, prevLevel),
          -0.015,
        );
        const midY: IAutoMovieStagingNumber = phaseBody.scale(
          rise,
          (prevLevel + nextLevel) * 0.5,
        );
        const landY: IAutoMovieStagingNumber = phaseBody.scale(rise, nextLevel);
        return {
          weight: 1,
          advance: landAdvance,
          keys: [
            {
              name: "off",
              phase: 0.2,
              root: { progress: 0.15, offset: { x: swayX, y: offY }, yaw: 0 },
              channels: postureChannels,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
              ],
            },
            {
              name: "mid",
              phase: 0.6,
              root: { progress: isClosing ? 0.28 : 0.55, offset: { x: swayX, y: midY }, yaw: 0 },
              channels: postureChannels,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
              ],
            },
            {
              name: "land",
              phase: 1,
              root: { progress: landAdvance, offset: { x: 0, y: landY }, yaw: 0 },
              channels: postureChannels,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                {
                  chain: swingChain.upper,
                  site: swingChain.sites[0],
                  mode: "plant",
                  progress: landAdvance,
                  offset: { y: landY },
                },
              ],
            },
          ],
        };
      },
    );
    const [firstBeat, ...restBeats] = stepBeats;
    const stairPhase = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.phase({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: distance,
        chains,
        repeat: {
          count,
          cycle: [firstBeat!, ...restBeats],
        },
        settle: {
          weight: 0.4,
          advance: 0,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { progress: 0, offset: { x: 0, y: phaseBody.scale(rise, finalLevel) }, yaw: 0 },
              channels: postureChannels,
              targets: phaseBody.bothPlanted(chains),
            },
          ],
        },
      });
    if (grips.length === 0) {
      return stairPhase(start.id, start.from, start.until);
    }
    return act(start, () => ({
      moments: [after("end", at("way/stairs/end"), 0)],
      way: [
        stairPhase("stairs", at("begin")),
        ...grips.map((grip, index): StatementDraft =>
          AutoMovieMotionContact.hold({
            ...grip,
            id: `grips${index}`,
            location: start.location,
            from: at("begin"),
            lasts: at("end"),
            stance: UNSTATED,
          })),
      ],
    }));
  }

  /** Approaching and picking up a low or floor object smoothly in stride. */
  export interface IStridePick extends Omit<IBaseTravel, "steps"> {
    /**
     * Number of strides across approach, dip-pick, and follow-through.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly steps?: number;

    /** Hand performing the in-stride pick. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide;

    /** Pelvis crouch depth during the pick beat in metres. Defaults to `0.24`. */
    readonly crouch?: IAutoMovieStagingNumber;

    /** Optional prop handover attached at the pick moment and carried through recovery. */
    readonly pick?: {
      readonly grip: IAutoMovieMotionJoin;
      readonly support?: AutoMovieMotionHandling.IRest | null;
      readonly closes?: AutoMovieMotionClosing.IGrasp | null;
      readonly holds?: AutoMovieMotionWhen | null;
    };
  }

  /**
   * Approach a low object, dip in stride to grasp it, and rise smoothly into carrying posture.
   *
   * @returns The act with `begin`, stride beat moments, `settled`, and `end`.
   */
  export function stridePick(props: IStridePick): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      steps: count = 3,
      duration,
      first = "left",
      hand = "right",
      crouch: rawCrouch = 0.24,
      support,
      lift = 0.08,
      pick,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const offHand: AutoMovieBodySide = otherOf(hand);
    const crouch: IAutoMovieStagingNumber = sharedNumber("@Posture/pickCrouch", rawCrouch);
    const pickIndex: number = count === 2 ? 0 : count - 2;
    const approachChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 8),
      ...phaseBody.armChannels(body, hand, 18, 8, 0, 22, 0, 0),
      ...phaseBody.armChannels(body, offHand, -6, 10, 0, 18, 0, 0),
    ];
    const dipChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 32),
      phaseBody.channel(body, "head", "nod", 18),
      ...phaseBody.armChannels(body, hand, 68, 6, 0, 14, -8, 0),
      ...phaseBody.armChannels(body, offHand, -18, 16, 0, 24, 0, 0),
    ];
    const carryChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 0),
      phaseBody.channel(body, "head", "nod", 0),
      ...phaseBody.armChannels(body, hand, 22, 10, 0, 78, 0, 0),
      ...phaseBody.armChannels(body, offHand, 0, 6, 0, 12, 0, 0),
    ];
    const beats: IAutoMovieStagingPhasePose.IBeat[] = Array.from(
      { length: count },
      (_, index): IAutoMovieStagingPhasePose.IBeat => {
        const swing: AutoMovieBodySide = index % 2 === 0 ? first : second;
        const isClosing: boolean = index === count - 1;
        const isPick: boolean = index === pickIndex;
        const afterPick: boolean = index > pickIndex;
        const { swingChain, stanceChain, stance, swingSign } = phaseBody.legPair(chains, swing);
        const swayX: number = stance === "left" ? 0.025 : -0.025;
        const landAdvance: number = isClosing ? 0.5 : 1;
        if (isPick) {
          return {
            weight: 1.25,
            advance: landAdvance,
            keys: [
              {
                name: "off",
                phase: 0.2,
                root: { progress: 0.15, offset: { x: swayX, y: phaseBody.scale(crouch, -0.35) }, yaw: -3 * swingSign },
                channels: approachChannels,
                targets: [
                  { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                  { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
                ],
              },
              {
                name: "mid",
                phase: 0.55,
                root: { progress: 0.55, offset: { x: swayX, y: phaseBody.scale(crouch, -0.75) }, yaw: 0 },
                channels: dipChannels,
                targets: [
                  { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                  { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
                ],
              },
              {
                name: "land",
                phase: 1,
                root: { progress: landAdvance, offset: { x: 0, y: phaseBody.negate(crouch) }, yaw: 4 * swingSign },
                channels: dipChannels,
                targets: [
                  { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                  { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
                ],
              },
            ],
          };
        }
        const ch = afterPick ? carryChannels : approachChannels;
        const startY: IAutoMovieStagingNumber = afterPick ? phaseBody.scale(crouch, -0.4) : -0.015;
        return {
          weight: 1,
          advance: landAdvance,
          keys: [
            {
              name: "off",
              phase: 0.2,
              root: { progress: 0.15, offset: { x: swayX, y: startY }, yaw: -3 * swingSign },
              channels: ch,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
              ],
            },
            {
              name: "mid",
              phase: 0.6,
              root: { progress: isClosing ? 0.28 : 0.55, offset: { x: swayX, y: 0.01 }, yaw: 0 },
              channels: ch,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
              ],
            },
            {
              name: "land",
              phase: 1,
              root: { progress: landAdvance, offset: { x: 0, y: -0.01 }, yaw: 3 * swingSign },
              channels: ch,
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
              ],
            },
          ],
        };
      },
    );
    const [firstBeat, ...restBeats] = beats;
    const stridePhase = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.phase({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: distance,
        chains,
        repeat: { count, cycle: [firstBeat!, ...restBeats] },
        settle: {
          weight: 0.4,
          advance: 0,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { progress: 0, offset: { x: 0, y: 0 }, yaw: 0 },
              channels: carryChannels,
              targets: phaseBody.bothPlanted(chains),
            },
          ],
        },
      });
    if (pick === undefined) {
      return stridePhase(start.id, start.from, start.until);
    }
    const graspMoment: string = `way/stride/land${pickIndex + 1}`;
    return act(start, () => ({
      moments: [
        after("picked", at(graspMoment), 0),
        after("end", at("way/stride/end"), 0),
      ],
      way: [
        stridePhase("stride", at("begin")),
        AutoMovieMotionContact.handOver({
          id: "takes",
          location: start.location,
          from: at("begin"),
          giver: pick.support === undefined || pick.support === null
            ? null
            : {
                ...pick.support,
                b: AutoMovieMotionFrame.facing(pick.support.b),
                end: { over: 0, clear: pick.support.clear },
              },
          receiver: pick.grip,
          arrives: at(`stride/land${pickIndex + 1}`),
          overlap: 0,
          lasts: pick.holds === undefined ? at("end") : pick.holds,
          place: null,
          stance: UNSTATED,
        }),
        ...(pick.closes === undefined || pick.closes === null
          ? []
          : [
              AutoMovieMotionClosing.close({
                ...pick.closes,
                id: "closes",
                location: start.location,
                from: at("begin"),
                arrives: at(`stride/land${pickIndex + 1}`),
                closes: at(`stride/land${pickIndex + 1}`),
                lasts: pick.holds === undefined ? at("end") : pick.holds,
              }),
            ]),
      ],
    }));
  }

  /** Narrow-corridor sidestep and torso turn while passing or giving way. */
  export interface IPassBy extends Omit<IBaseTravel, "steps"> {
    /**
     * Lateral sidestep displacement in metres (+X left, -X right).
     */
    readonly sidestep: IAutoMovieStagingNumber;

    /**
     * Authored torso and pelvis turn angle in degrees during the pass. Defaults to `55`.
     */
    readonly turn?: IAutoMovieStagingNumber;

    /**
     * Number of steps across entry sidestep, pass, and return.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly steps?: number;

    /** Whether to step back to the original lateral line at the end. Defaults to `true`. */
    readonly returnToLine?: boolean;
  }

  /**
   * Narrow-corridor sidestep and torso turn while passing another actor, or give way in place
   * (`distance: 0`) by stepping laterally aside, turning the shoulders narrow, and returning.
   *
   * Also covers `giveWay`.
   *
   * @returns The act with `begin`, step beat moments (`off<n>`, `mid<n>`, `land<n>`),
   *   `settled`, and `end`.
   */
  export function passBy(props: IPassBy): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      sidestep: rawSidestep,
      duration,
      turn: rawTurn = 55,
      steps: count = 4,
      first = "left",
      support,
      lift = 0.06,
      returnToLine = true,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const sidestep: IAutoMovieStagingNumber = sharedNumber("@Posture/passSidestep", rawSidestep);
    const turn: IAutoMovieStagingNumber = sharedNumber("@Posture/passTurn", rawTurn);
    const halfStep: IAutoMovieStagingNumber = phaseBody.scale(sidestep, 0.5);
    const rootTurn: IAutoMovieStagingNumber = phaseBody.scale(turn, 0.55);
    const chestTurn: IAutoMovieStagingNumber = phaseBody.scale(turn, 0.45);
    const tuckedArms = (twist: IAutoMovieStagingNumber): readonly IAutoMovieStagingPhasePose.IChannel[] => [
      phaseBody.channel(body, "chest", "twist", twist),
      ...phaseBody.armChannels(body, "left", 10, 4, 0, 42, 0, 0),
      ...phaseBody.armChannels(body, "right", 10, 4, 0, 42, 0, 0),
    ];
    const finalX: IAutoMovieStagingNumber = returnToLine ? 0 : sidestep;
    const beats: IAutoMovieStagingPhasePose.IBeat[] = Array.from(
      { length: count },
      (_, index): IAutoMovieStagingPhasePose.IBeat => {
        const swing: AutoMovieBodySide = index % 2 === 0 ? first : second;
        const isFirst: boolean = index === 0;
        const isLast: boolean = index === count - 1;
        const { swingChain, stanceChain } = phaseBody.legPair(chains, swing);
        const landAdvance: number = isLast ? 0.5 : 1;
        const targetX: IAutoMovieStagingNumber = isLast
          ? finalX
          : isFirst
            ? halfStep
            : sidestep;
        const yaw: IAutoMovieStagingNumber = isLast && returnToLine ? 0 : rootTurn;
        const twist: IAutoMovieStagingNumber = isLast && returnToLine ? 0 : chestTurn;
        return {
          weight: 1,
          advance: landAdvance,
          keys: [
            {
              name: "off",
              phase: 0.2,
              root: { progress: 0.15, offset: { x: isFirst ? 0 : sidestep, y: -0.015 }, yaw: isFirst ? 0 : rootTurn },
              channels: tuckedArms(isFirst ? 0 : chestTurn),
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
              ],
            },
            {
              name: "mid",
              phase: 0.6,
              root: { progress: isLast ? 0.28 : 0.55, offset: { x: targetX, y: 0.005 }, yaw },
              channels: tuckedArms(twist),
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
              ],
            },
            {
              name: "land",
              phase: 1,
              root: { progress: landAdvance, offset: { x: targetX, y: -0.015 }, yaw },
              channels: tuckedArms(twist),
              targets: [
                { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                {
                  chain: swingChain.upper,
                  site: swingChain.sites[0],
                  mode: "plant",
                  progress: landAdvance,
                  offset: { x: targetX },
                },
              ],
            },
          ],
        };
      },
    );
    const [firstBeat, ...restBeats] = beats;
    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      ...(support !== undefined ? { support } : {}),
      duration,
      travel: distance,
      chains,
      repeat: { count, cycle: [firstBeat!, ...restBeats] },
      settle: {
        weight: 0.4,
        advance: 0,
        keys: [
          {
            name: "settled",
            phase: 1,
            root: { progress: 0, offset: { x: finalX, y: 0 }, yaw: 0 },
            channels: phaseBody.upperRestChannels(body),
            targets: phaseBody.bothPlanted(chains),
          },
        ],
      },
    });
  }

  /** Crouched traversal under low overhead clearance. */
  export interface IDuckWalk extends IBaseTravel {
    /** Pelvis lowering depth in metres during the crouched steps. Defaults to `0.26`. */
    readonly crouch?: IAutoMovieStagingNumber;

    /** Forward chest flexion in degrees while ducking. Defaults to `28`. */
    readonly trunkLean?: IAutoMovieStagingNumber;

    /** Whether to rise upright during the final settle beat. Defaults to `true`. */
    readonly riseAtEnd?: boolean;
  }

  /**
   * Traverse under low overhead clearance in a crouched walk, rising smoothly at the end
   * unless `riseAtEnd: false`.
   *
   * @returns The act with `begin`, step beat moments (`off<n>`, `mid<n>`, `land<n>`),
   *   `settled`, and `end`.
   */
  export function duckWalk(props: IDuckWalk): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      steps: count,
      duration,
      crouch: rawCrouch = 0.26,
      trunkLean: rawLean = 28,
      first = "left",
      support,
      lift = 0.07,
      riseAtEnd = true,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const crouch: IAutoMovieStagingNumber = sharedNumber("@Posture/duckCrouch", rawCrouch);
    const lean: IAutoMovieStagingNumber = sharedNumber("@Posture/duckLean", rawLean);
    const lowY: IAutoMovieStagingNumber = phaseBody.negate(crouch);
    const midY: IAutoMovieStagingNumber = phaseBody.offsetBy(lowY, 0.02);
    const duckChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", lean),
      phaseBody.channel(body, "head", "nod", -15),
      ...phaseBody.armChannels(body, "left", 16, 18, 0, 52, 0, 0),
      ...phaseBody.armChannels(body, "right", 16, 18, 0, 52, 0, 0),
    ];
    const beatFor = (
      swing: AutoMovieBodySide,
      isClosing: boolean,
    ): IAutoMovieStagingPhasePose.IBeat => {
      const { swingChain, stanceChain, stance, swingSign } = phaseBody.legPair(chains, swing);
      const swayX: number = stance === "left" ? 0.03 : -0.03;
      const landAdvance: number = isClosing ? 0.5 : 1;
      return {
        weight: 1,
        advance: landAdvance,
        keys: [
          {
            name: "off",
            phase: 0.2,
            root: { progress: 0.15, offset: { x: swayX, y: lowY }, yaw: -4 * swingSign },
            channels: duckChannels,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
            ],
          },
          {
            name: "mid",
            phase: 0.6,
            root: { progress: isClosing ? 0.28 : 0.55, offset: { x: swayX, y: midY }, yaw: 0 },
            channels: duckChannels,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
            ],
          },
          {
            name: "land",
            phase: 1,
            root: { progress: landAdvance, offset: { x: 0, y: lowY }, yaw: 4 * swingSign },
            channels: duckChannels,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
            ],
          },
        ],
      };
    };
    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      ...(support !== undefined ? { support } : {}),
      duration,
      travel: distance,
      chains,
      repeat: {
        count,
        cycle: [beatFor(first, false), beatFor(second, false)],
        last: [beatFor(first, true), beatFor(second, true)],
      },
      settle: {
        weight: 0.5,
        advance: 0,
        keys: [
          {
            name: "settled",
            phase: 1,
            root: { progress: 0, offset: { x: 0, y: riseAtEnd ? 0 : lowY }, yaw: 0 },
            channels: riseAtEnd ? phaseBody.upperRestChannels(body, true) : duckChannels,
            targets: phaseBody.bothPlanted(chains),
          },
        ],
      },
    });
  }

  /** Clean 180-degree in-place turn with stepped feet. */
  export interface IAboutFace extends IAutoMovieMotionStart {
    /** Who turns around. */
    readonly body: IAutoMovieMotionBody;

    /** Total duration across all turn steps and settling in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Direction of the 180-degree turn (`"left"` = +180 deg, `"right"` = -180 deg). Defaults to `"left"`. */
    readonly direction?: AutoMovieBodySide;

    /** Authored lateral foot swap span in metres. Defaults to `0.18`. */
    readonly stepWidth?: IAutoMovieStagingNumber;

    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Swing foot clearance in metres. Defaults to `0.06`. */
    readonly lift?: IAutoMovieStagingNumber;
  }

  /**
   * Perform a clean 180-degree in-place turn with three stepped foot placements and zero foot slide.
   *
   * @returns The act with `begin`, step beat moments (`off1`..`land3`), `settled`, and `end`.
   */
  export function aboutFace(props: IAboutFace): IAutoMovieStagingGroup {
    const {
      body,
      duration,
      direction = "left",
      stepWidth: rawWidth = 0.18,
      support,
      lift = 0.06,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const width: IAutoMovieStagingNumber = sharedNumber("@Posture/turnWidth", rawWidth);
    const halfWidth: IAutoMovieStagingNumber = phaseBody.scale(width, 0.5);
    const lead: AutoMovieBodySide = direction;
    const trail: AutoMovieBodySide = otherOf(direction);
    const leadSign: 1 | -1 = lead === "left" ? 1 : -1;
    const halfYaw: number = 90 * leadSign;
    const fullYaw: number = 180 * leadSign;
    const leadChain = lead === "left" ? chains[0] : chains[1];
    const trailChain = trail === "left" ? chains[0] : chains[1];
    const leftSwapX: IAutoMovieStagingNumber = phaseBody.negate(width);
    const rightSwapX: IAutoMovieStagingNumber = width;
    const leadFullX: IAutoMovieStagingNumber = lead === "left" ? leftSwapX : rightSwapX;
    const trailFullX: IAutoMovieStagingNumber = trail === "left" ? leftSwapX : rightSwapX;
    const leadMidX: IAutoMovieStagingNumber = lead === "left" ? phaseBody.negate(halfWidth) : halfWidth;
    const midZ: IAutoMovieStagingNumber = phaseBody.negate(halfWidth);

    const beat1: IAutoMovieStagingPhasePose.IBeat = {
      weight: 1,
      keys: [
        {
          name: "off",
          phase: 0.2,
          root: { offset: { y: -0.015 }, yaw: 15 * leadSign },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
          ],
        },
        {
          name: "mid",
          phase: 0.6,
          root: { offset: { y: 0.005 }, yaw: 55 * leadSign },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "swing", progress: 0.5, lift, yaw: halfYaw },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { offset: { y: -0.01 }, yaw: halfYaw },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            {
              chain: leadChain.upper,
              site: leadChain.sites[0],
              mode: "plant",
              offset: { x: leadMidX, z: midZ },
              yaw: halfYaw,
            },
          ],
        },
      ],
    };
    const beat2: IAutoMovieStagingPhasePose.IBeat = {
      weight: 1,
      keys: [
        {
          name: "off",
          phase: 0.2,
          root: { offset: { y: -0.015 }, yaw: 105 * leadSign },
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant", yaw: halfYaw },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
          ],
        },
        {
          name: "mid",
          phase: 0.6,
          root: { offset: { y: 0.005 }, yaw: 145 * leadSign },
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant", yaw: halfYaw },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "swing", progress: 0.5, lift, yaw: fullYaw },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { offset: { y: -0.01 }, yaw: fullYaw },
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant", yaw: halfYaw },
            {
              chain: trailChain.upper,
              site: trailChain.sites[0],
              mode: "plant",
              offset: { x: trailFullX, z: 0 },
              yaw: fullYaw,
            },
          ],
        },
      ],
    };
    const beat3: IAutoMovieStagingPhasePose.IBeat = {
      weight: 0.9,
      keys: [
        {
          name: "off",
          phase: 0.2,
          root: { offset: { y: -0.01 }, yaw: fullYaw },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant", yaw: fullYaw },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant", yaw: halfYaw },
          ],
        },
        {
          name: "mid",
          phase: 0.6,
          root: { offset: { y: 0.005 }, yaw: fullYaw },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant", yaw: fullYaw },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "swing", progress: 0.5, lift, yaw: fullYaw },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { offset: { y: -0.01 }, yaw: fullYaw },
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant", yaw: fullYaw },
            {
              chain: leadChain.upper,
              site: leadChain.sites[0],
              mode: "plant",
              offset: { x: leadFullX, z: 0 },
              yaw: fullYaw,
            },
          ],
        },
      ],
    };
    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      ...(support !== undefined ? { support } : {}),
      duration,
      chains,
      repeat: { count: 3, cycle: [beat1, beat2, beat3] },
      settle: {
        weight: 0.4,
        keys: [
          {
            name: "settled",
            phase: 1,
            root: { offset: { y: 0 }, yaw: fullYaw },
            channels: phaseBody.upperRestChannels(body),
            targets: phaseBody.bothPlanted(chains, fullYaw),
          },
        ],
      },
    });
  }

  /** Narrow-beam or sloped-bank traversal using authored lean and outstretched arm posture. */
  export interface IBalanceStep extends IBaseTravel {
    /**
     * Authored bank/slope roll angle in degrees (0 for a level narrow beam, non-zero for a
     * banked slope). Purely authored — zero gravity or equilibrium solving. Defaults to `0`.
     */
    readonly bank?: IAutoMovieStagingNumber;

    /**
     * Authored outward arm abduction angle in degrees for balanced posture. Defaults to `72`.
     */
    readonly armSpread?: IAutoMovieStagingNumber;
  }

  /**
   * Traverse a narrow beam or banked slope with deliberate tandem-style steps, authored
   * bank lean, and outstretched arms — purely kinematic, zero physics.
   *
   * Also covers `bankWalk`.
   *
   * @returns The act with `begin`, step beat moments (`off<n>`, `mid<n>`, `land<n>`),
   *   `settled`, and `end`.
   */
  export function balanceStep(props: IBalanceStep): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      steps: count,
      duration,
      bank: rawBank = 0,
      armSpread: rawSpread = 72,
      first = "left",
      support,
      lift = 0.09,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const bank: IAutoMovieStagingNumber = sharedNumber("@Posture/balanceBank", rawBank);
    const spread: IAutoMovieStagingNumber = sharedNumber("@Posture/balanceSpread", rawSpread);
    const chestCounter: IAutoMovieStagingNumber = phaseBody.scale(bank, -0.6);
    const beatFor = (
      swing: AutoMovieBodySide,
      isClosing: boolean,
    ): IAutoMovieStagingPhasePose.IBeat => {
      const { swingChain, stanceChain, swingSign } = phaseBody.legPair(chains, swing);
      const landAdvance: number = isClosing ? 0.5 : 1;
      const leftAbd: IAutoMovieStagingNumber = phaseBody.offsetBy(spread, 6 * swingSign);
      const rightAbd: IAutoMovieStagingNumber = phaseBody.offsetBy(spread, -6 * swingSign);
      const arms: readonly IAutoMovieStagingPhasePose.IChannel[] = [
        phaseBody.channel(body, "chest", "lean", chestCounter),
        phaseBody.channel(body, "chest", "flexion", 6),
        ...phaseBody.armChannels(body, "left", 8, leftAbd, 0, 14, -8, 0),
        ...phaseBody.armChannels(body, "right", 8, rightAbd, 0, 14, -8, 0),
      ];
      return {
        weight: 1,
        advance: landAdvance,
        keys: [
          {
            name: "off",
            phase: 0.25,
            root: { progress: 0.15, offset: { x: 0, y: -0.02 }, roll: bank },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
            ],
          },
          {
            name: "mid",
            phase: 0.65,
            root: { progress: isClosing ? 0.28 : 0.55, offset: { x: 0, y: 0.005 }, roll: bank },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift },
            ],
          },
          {
            name: "land",
            phase: 1,
            root: { progress: landAdvance, offset: { x: 0, y: -0.02 }, roll: bank },
            channels: arms,
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
            ],
          },
        ],
      };
    };
    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      ...(support !== undefined ? { support } : {}),
      duration,
      travel: distance,
      chains,
      repeat: {
        count,
        cycle: [beatFor(first, false), beatFor(second, false)],
        last: [beatFor(first, true), beatFor(second, true)],
      },
      settle: {
        weight: 0.5,
        advance: 0,
        keys: [
          {
            name: "settled",
            phase: 1,
            root: { progress: 0, offset: { x: 0, y: 0 }, roll: 0 },
            channels: phaseBody.upperRestChannels(body),
            targets: phaseBody.bothPlanted(chains),
          },
        ],
      },
    });
  }

  /** Step-over or low-obstacle vault using a phase arc and hand plant/release. */
  export interface IVaultStep extends IAutoMovieMotionStart {
    /** Who vaults over the low obstacle. */
    readonly body: IAutoMovieMotionBody;

    /** Total forward distance across the obstacle in metres. */
    readonly distance: IAutoMovieStagingNumber;

    /** Authored obstacle clearance arc height in metres (e.g. `0.36`). */
    readonly clearance: IAutoMovieStagingNumber;

    /** Total duration across gather, vault arc, landing, and settle in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Leg leading over the obstacle first. Defaults to `"left"`. */
    readonly lead?: AutoMovieBodySide;

    /** Hand planting on the obstacle during the vault beat. Defaults to the opposite side of `lead`. */
    readonly plantHand?: AutoMovieBodySide;

    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Optional explicit hand-to-obstacle contact held during the vault pass. */
    readonly handPlant?: IAutoMovieMotionJoin;
  }

  /**
   * Step over or vault a low obstacle using an authored phase arc with hand plant and release.
   *
   * @returns The act with `begin`, vault step moments (`off1`..`land3`), `settled`, and `end`.
   */
  export function vaultStep(props: IVaultStep): IAutoMovieStagingGroup {
    const {
      body,
      distance,
      clearance: rawClearance,
      duration,
      lead = "left",
      plantHand = otherOf(lead),
      support,
      handPlant,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const freeHand: AutoMovieBodySide = otherOf(plantHand);
    const clearance: IAutoMovieStagingNumber = sharedNumber("@Posture/vaultClearance", rawClearance);
    const hipRise: IAutoMovieStagingNumber = phaseBody.scale(clearance, 0.45);
    const { swingChain: leadChain, stanceChain: trailChain } = phaseBody.legPair(chains, lead);

    const gatherArms: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 18),
      ...phaseBody.armChannels(body, plantHand, 62, 12, 0, 18, -32, 0),
      ...phaseBody.armChannels(body, freeHand, 18, 22, 0, 42, 0, 0),
    ];
    const plantArms: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 22),
      ...phaseBody.armChannels(body, plantHand, 36, 16, 0, 14, -45, 0),
      ...phaseBody.armChannels(body, freeHand, -10, 34, 0, 36, 0, 0),
    ];
    const releaseArms: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 8),
      ...phaseBody.armChannels(body, plantHand, 14, 14, 0, 28, -8, 0),
      ...phaseBody.armChannels(body, freeHand, 10, 14, 0, 24, 0, 0),
    ];

    const beat1: IAutoMovieStagingPhasePose.IBeat = {
      weight: 0.85,
      advance: 0.3,
      keys: [
        {
          name: "off",
          phase: 0.3,
          root: { progress: 0.1, offset: { y: -0.08 } },
          channels: gatherArms,
          targets: phaseBody.bothPlanted(chains),
        },
        {
          name: "mid",
          phase: 0.65,
          root: { progress: 0.2, offset: { y: -0.10 } },
          channels: gatherArms,
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "swing", progress: 0.5, lift: 0.08 },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { progress: 0.3, offset: { y: -0.12 } },
          channels: gatherArms,
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant", progress: 0.3 },
          ],
        },
      ],
    };
    const beat2: IAutoMovieStagingPhasePose.IBeat = {
      weight: 1.2,
      advance: 0.45,
      keys: [
        {
          name: "off",
          phase: 0.2,
          root: { progress: 0.1, offset: { y: -0.06 } },
          channels: plantArms,
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
          ],
        },
        {
          name: "mid",
          phase: 0.6,
          root: { progress: 0.25, offset: { y: hipRise } },
          channels: plantArms,
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "swing", progress: 0.55, lift: clearance },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { progress: 0.45, offset: { y: -0.04 } },
          channels: releaseArms,
          targets: [
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant", progress: 0.45 },
          ],
        },
      ],
    };
    const beat3: IAutoMovieStagingPhasePose.IBeat = {
      weight: 1,
      advance: 0.25,
      keys: [
        {
          name: "off",
          phase: 0.2,
          root: { progress: 0.05, offset: { y: -0.04 } },
          channels: releaseArms,
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant" },
          ],
        },
        {
          name: "mid",
          phase: 0.6,
          root: { progress: 0.15, offset: { y: phaseBody.scale(clearance, 0.2) } },
          channels: releaseArms,
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "swing", progress: 0.55, lift: clearance },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { progress: 0.25, offset: { y: -0.02 } },
          channels: phaseBody.upperRestChannels(body),
          targets: [
            { chain: leadChain.upper, site: leadChain.sites[0], mode: "plant" },
            { chain: trailChain.upper, site: trailChain.sites[0], mode: "plant", progress: 0.25 },
          ],
        },
      ],
    };
    const vaultPhase = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.phase({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: distance,
        chains,
        repeat: { count: 3, cycle: [beat1, beat2, beat3] },
        settle: {
          weight: 0.4,
          advance: 0,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { progress: 0, offset: { x: 0, y: 0 }, yaw: 0 },
              channels: phaseBody.upperRestChannels(body),
              targets: phaseBody.bothPlanted(chains),
            },
          ],
        },
      });
    if (handPlant === undefined) {
      return vaultPhase(start.id, start.from, start.until);
    }
    return act(start, () => ({
      moments: [
        after("planted", at("way/vault/land1"), 0),
        after("released", at("way/vault/land2"), 0),
        after("end", at("way/vault/end"), 0),
      ],
      way: [
        vaultPhase("vault", at("begin")),
        AutoMovieMotionContact.hold({
          ...handPlant,
          id: "plant",
          location: start.location,
          from: at("begin"),
          arrives: at("vault/land1"),
          lasts: at("vault/land2"),
          stance: UNSTATED,
        }),
      ],
    }));
  }
}
