import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetHeld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrace,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/**
 * Work, craft and first-aid action templates.
 *
 * Pass each function as the template to `AutoMovieMotionHumanChain.play`.
 */
export namespace AutoMovieMotionHumanTasks {
  /**
   * Bring a held infant into the elbow crook and rock it there.
   *
   * The support hand reaches the infant at `held`. The entry base stays
   * in place and the carrying grip persists at the `relax` cut.
   *
   * @param context The held prop, free support hand and cradle clock.
   * @returns The prepared cradle, decisive at `held`.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld prop, occupied support
   *   hand, missing nape or crook site, or invalid timing or sway.
   * @see AutoMovieMotionHumanCustody.cradle
   * @mechanics delegated
   */
  export function holdInfant(
    context: IAutoMovieMotionHumanActionContext<IHoldInfant>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, hand, approachSeconds, holdSeconds, sway }: IHoldInfant =
      context.params;
    const crook: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
      prop,
      side: hand,
      axis: "prop",
    });
    AutoMovieMotionHumanEntry.free(context, {
      side: crook === "left" ? "right" : "left",
      axis: "hand",
    });
    AutoMovieMotionHumanRefusal.Bound.above(
      "approachSeconds",
      approachSeconds,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "held" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "held", length: holdSeconds, fixed: true, event: false },
        { name: "relax", length: 0, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.cradle(context, {
          phases,
          time: "held",
          prop,
          crook,
          sway,
        }),
      ],
      decisive: "held",
      family: "holdInfant",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "any", window: { start: "relax", end: 1 }, keep: ["grip"] },
        ],
      }),
    });
  }

  /**
   * Paint a continuous stroke with a brush already held and aligned.
   *
   * Stage its bristles at the first point before entry. The `stroke` event
   * opens the stroke. Its material point follows the surface frame at the
   * constant pace set by the course length and the authored duration. The
   * surface and color are scene inputs. Continue with another stroke at the
   * end, preserving the grip. Skill and seed preserve the authored course
   * and duration.
   *
   * @param context The entering grip, brush, surface and stroke.
   * @returns The prepared stroke on the entry supports.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld brush, missing tip,
   *   circular dependency on the brush, invalid duration or path, or a
   *   waypoint beyond the holding arm's fit.
   * @see https://www.benjaminmoore.com/en-ca/interior-exterior-paints-stains/how-to-advice/painting-101/paint-trim
   * @mechanics delegated
   */
  export function paintStroke(
    context: IAutoMovieMotionHumanActionContext<IPaintStroke>,
  ): IAutoMovieMotionHumanPrepared {
    const { brush, tip, surface, path, seconds }: IPaintStroke =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "stroke", length: seconds, fixed: true }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "stroke",
          end: "end",
          frame: surface,
          effector: { type: "held", prop: brush, site: tip },
          path,
        }),
      ],
      decisive: "stroke",
      family: "paintStroke",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "paintStroke",
            window: { start: 1, end: 1 },
            keep: ["grip"],
          },
        ],
      }),
    });
  }

  /**
   * Lower, pull and lift a short hand hoe over a raised bed.
   *
   * Enter with the blade's material point at `raised` and the hoe turned
   * for the pull. The blade reaches the soil at `bite`, travels to
   * `pullEnd`, and clears the soil at `lifted`. The path follows the bed's
   * frame. Approach, pull and lift times are the authored seconds. The
   * performer stays on the entry supports and keeps the hoe in hand.
   *
   * @param context The held hoe, bed frame, waypoints and phase lengths.
   * @returns The prepared hand-hoe stroke, decisive at `bite`.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld hoe, missing blade
   *   site, nonadvancing phases or a blade point outside the arm's fit.
   * @see https://extension.umn.edu/gardening-minnesota/controlling-weeds-home-gardens
   * @mechanics delegated
   */
  export function hoeBed(
    context: IAutoMovieMotionHumanActionContext<IHoeBed>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      hoe, blade, bed, raised, bite, pullEnd, lifted, lowerSeconds,
      pullSeconds, liftSeconds,
    }: IHoeBed = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "bite" | "pullEnd" | "lifted" | "end" | "lower"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lower", length: lowerSeconds, fixed: true, event: false },
        { name: "bite", length: pullSeconds, fixed: true },
        { name: "pullEnd", length: liftSeconds, fixed: true },
        { name: "lifted", length: 0, fixed: true },
      ],
    });
    const ratio: (time: number) => number = phases.linear("start", "end");
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "start",
          end: "end",
          frame: bed,
          effector: { type: "held", prop: hoe, site: blade },
          path: { type: "polyline", points: [raised, bite, pullEnd, lifted] },
          ratios: [
            0,
            ratio(phases.time("bite")),
            ratio(phases.time("pullEnd")),
            1,
          ],
        }),
      ],
      decisive: "bite",
    });
  }

  /**
   * Bed a brick, hold it square, then open the laying hand and withdraw.
   *
   * The brick enters held. Its bedding site aligns with the receiving
   * frame at `bedded`. The grip ends at `released` after the bedding
   * dwell, leaving the brick at rest. The other hand stays as it entered.
   * Provide a fixed frame on the course with the bedding site's desired
   * attitude. The clock holds the specified seconds through every phase.
   *
   * @param context The brick, holding hand, bedding frames and phase lengths.
   * @returns The prepared placement and timed custody release.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, a missing
   *   placement site, an infeasible approach, or a timing refusal.
   * @see https://stacks.cdc.gov/view/cdc/217924/cdc_217924_DS1.pdf#page=50
   * @mechanics delegated
   */
  export function setBrick(
    context: IAutoMovieMotionHumanActionContext<ISetBrick>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      brick, side, beddingSite, course, approachSeconds, bedSeconds,
      withdrawSeconds,
    }: ISetBrick = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "bedded" | "released" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "bedded", length: bedSeconds, fixed: true },
        { name: "released", length: withdrawSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.place(context, {
          phases,
          prop: brick,
          side,
          via: beddingSite,
          target: { type: "rest", on: course },
          freedom: { type: "fixed" },
          start: "start",
          time: "bedded",
          holdEnd: "released",
          end: "end",
        }),
      ],
      decisive: "bedded",
    });
  }

  /**
   * Carry a rigid work load, such as a plank or stretcher, to its next mark.
   *
   * Use the same frame, load poses, ordered holders and phase lengths in each
   * participating act. Place the first holder's act before the other acts at
   * the same film second. Each performer enters on both feet and follows a
   * local floor route, or stays planted when no route is supplied. Stage each
   * hand on its named site at entry. The load reaches `carried` at the end
   * of travel and stays there through the settle. A grip with no end carries
   * into the next act. Stage a stretcher's passenger separately.
   *
   * @param context The standing performer, common load course and local route.
   * @returns The carry plan with the arrival cue at `carried`.
   * @throws {AutoMovieMotionHumanRefusal} For an unsuitable base or floor route,
   *   invalid clock, absent holder or site, discontinuous custody, or a grip
   *   beyond reach on the route.
   * @see https://stacks.cdc.gov/view/cdc/213018
   * @see https://www.ferno.com/product/paraguard%E2%84%A2-excel-rescue-stretcher?hl=en-us
   * @see https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/blenkernel/intern/constraint.cc#L1137-L1142
   * @mechanics delegated
   */
  export function carryWorkLoad(
    context: IAutoMovieMotionHumanActionContext<ICarryWorkLoad>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      load, frame, departure, arrival, holders, route, travelSeconds, settleSeconds,
    }: ICarryWorkLoad = context.params;
    const phases: IAutoMovieMotionHumanPhases<WorkCarryInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "carry", length: travelSeconds, fixed: true },
          { name: "carried", length: settleSeconds, fixed: true },
        ],
      });
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const base: IAutoMovieMotionHumanPreparedPart = route === undefined
      ? AutoMovieMotionHumanBase.entered(context, { phases })
      : AutoMovieMotionHumanBase.travel(context, {
          ...route,
          phases,
          armSwing: 0,
          start: "carry",
          end: "carried",
        });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanCustody.share(
          AutoMovieMotionHumanAuthoring.over(context, [base]),
          {
            phases,
            prop: load,
            frame,
            holders,
            path: [
              { time: "carry", pose: departure },
              { time: "carried", pose: arrival },
            ],
          },
        ),
      ],
      decisive: "carried",
      family: "carryWorkLoad",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "any",
            window: { start: 1, end: 1 },
            keep: ["stanceFoot", "grip"],
          },
        ],
      }),
    });
  }

  /**
   * Reach to an underbody inspection point while lying on a creeper.
   *
   * Enter already lying on the support, with a free working hand and a
   * stationary vehicle. The palm reaches the supplied frame at `contact`,
   * stays through `withdraw`, and returns to its entry posture at the end.
   * The other arm and the entry bearing contacts stay in place.
   *
   * @param context The lying entry, working hand, inspection frame and clock.
   * @returns The supported reach, decisive at `contact`.
   * @throws {AutoMovieMotionHumanRefusal} For a non-lying entry, occupied hand,
   *   invalid timing, unavailable target or an unreachable contact.
   * @see https://www.ccohs.ca/oshanswers/safety_haz/garages/working_under.html
   * @mechanics delegated
   */
  export function workUnderCar(
    context: IAutoMovieMotionHumanActionContext<IWorkUnderCar>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, target, approachSeconds, holdSeconds, withdrawSeconds }: IWorkUnderCar =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "contact" | "withdraw" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "contact", length: holdSeconds, fixed: true },
        { name: "withdraw", length: withdrawSeconds, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.lie(context, { phases });
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side,
          recourse: [],
          back: "end",
          stages: [
            {
              type: "goal",
              start: "contact",
              end: "withdraw",
              touch: true,
              goal: {
                effector: { type: "hand", side, surface: "palm" },
                target,
                align: "contact",
                track: "frozen",
              },
            },
          ],
        }),
      ],
      decisive: "contact",
    });
  }

  /**
   * Guide one pass of a held bandage roll around a staged limb.
   *
   * Enter with the roll's named material point at the first waypoint. The
   * pass starts at `wrap`, follows the course in the receiving limb's frame,
   * and ends at `wrapped`. The roll keeps its entry grip and turn relative
   * to the limb. Supply the free end and the visible wrap as scene inputs.
   * Skill and seed preserve the course and seconds.
   *
   * @param context The entering roll grip, receiving frame and one timed pass.
   * @returns The prepared wrapping stroke, decisive at `wrapped`.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld roll, missing site,
   *   invalid path or timing, circular target or an unreachable waypoint.
   * @see https://www.stjohn.org.nz/first-aid/first-aid-library/immediate-first-aid1/dressings-and-bandages/
   * @mechanics delegated
   */
  export function wrapBandage(
    context: IAutoMovieMotionHumanActionContext<IWrapBandage>,
  ): IAutoMovieMotionHumanPrepared {
    const { roll, site, limb, path, seconds }: IWrapBandage = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "wrap" | "wrapped" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "wrap", length: seconds, fixed: true },
          { name: "wrapped", length: 0, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "wrap",
          end: "wrapped",
          frame: limb,
          effector: { type: "held", prop: roll, site },
          path,
        }),
      ],
      decisive: "wrapped",
      family: "wrapBandage",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "wrapBandage",
            window: { start: 1, end: 1 },
            keep: ["grip"],
          },
        ],
      }),
    });
  }

  /**
   * Stage one hand-sewn running stitch with a needle already in a pinch grip.
   *
   * The needle point enters at `pierced`, passes beneath the fabric at
   * `underFabric`, reemerges at `emerged` and draws clear at `drawn`.
   * Stage the tool's opening attitude so its shaft can pass the authored
   * stitch. Digit keys can guide the pinch or free thread. Supply the thread
   * and fabric state from the scene.
   *
   * @param context The held needle, fabric frame, path, clock and digit keys.
   * @returns The prepared needle-arm and digit tracks, decisive at `pierced`.
   * @throws {AutoMovieMotionHumanRefusal} For a missing grip or tip, a
   *   nonadvancing stitch, an unfittable trace or invalid digit contacts.
   * @see https://extension.usu.edu/sanpete/files/Sewing_Curriculum_1.pdf#page=10
   * @mechanics delegated
   */
  export function sewStitch(
    context: IAutoMovieMotionHumanActionContext<ISewStitch>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      needle, tip, fabric, ready, pierced, underFabric, emerged, drawn,
      insertSeconds, passSeconds, emergeSeconds, drawSeconds, side, digits,
    }: ISewStitch = context.params;
    const phases: IAutoMovieMotionHumanPhases<SewInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "insert", length: insertSeconds, fixed: true, event: false },
          { name: "pierced", length: passSeconds, fixed: true },
          { name: "underFabric", length: emergeSeconds, fixed: true },
          { name: "emerged", length: drawSeconds, fixed: true },
          { name: "drawn", length: 0, fixed: true },
        ],
      });
    const ratio: (time: number) => number = phases.linear("start", "end");
    const trace: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "start",
        end: "end",
        frame: fabric,
        effector: { type: "held", prop: needle, site: tip },
        path: {
          type: "polyline",
          points: [ready, pierced, underFabric, emerged, drawn],
        },
        ratios: [
          0,
          ratio(phases.time("pierced")),
          ratio(phases.time("underFabric")),
          ratio(phases.time("emerged")),
          1,
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        trace,
        AutoMovieMotionHumanHand.sequence(
          AutoMovieMotionHumanAuthoring.over(context, [trace]),
          { phases, side, prop: needle, keys: digits },
        ),
      ],
      decisive: "pierced",
    });
  }

  /**
   * Stage one knit stitch against a needle held steady in the other hand.
   *
   * Start with the working needle aligned at `ready`. It passes into the
   * waiting loop at `inserted`, receives yarn at `wrapped`, draws it through
   * at `drawn`, and clears the old loop at `slipped`. The digit keys
   * coordinate the working hand with the moving needle. Both rigid grips
   * persist. Supply the loop and its transfer as part of the scene.
   *
   * @param context Both entry grips, the working tip's fixed-second waypoints
   *   in the resting needle's frame, and the working hand's digit keys.
   * @returns The prepared needle and digit tracks, decisive at `drawn`.
   * @throws {AutoMovieMotionHumanRefusal} For missing needle custody or
   *   tip, a nonadvancing stitch, an unfittable trace or invalid digit keys.
   * @see https://media.craftyarncouncil.com/?q=node%2F313
   * @mechanics delegated
   */
  export function knitStitch(
    context: IAutoMovieMotionHumanActionContext<IKnitStitch>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      needle, tip, restingNeedle, ready, inserted, wrapped, drawn, slipped,
      insertSeconds, wrapSeconds, drawSeconds, slipSeconds, side, digits,
    }: IKnitStitch = context.params;
    const phases: IAutoMovieMotionHumanPhases<KnitInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "insert", length: insertSeconds, fixed: true, event: false },
          { name: "inserted", length: wrapSeconds, fixed: true },
          { name: "wrapped", length: drawSeconds, fixed: true },
          { name: "drawn", length: slipSeconds, fixed: true },
          { name: "slipped", length: 0, fixed: true },
        ],
      });
    const ratio: (time: number) => number = phases.linear("start", "end");
    const trace: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "start",
        end: "end",
        frame: restingNeedle,
        effector: { type: "held", prop: needle, site: tip },
        path: {
          type: "polyline",
          points: [ready, inserted, wrapped, drawn, slipped],
        },
        ratios: [
          0,
          ratio(phases.time("inserted")),
          ratio(phases.time("wrapped")),
          ratio(phases.time("drawn")),
          1,
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        trace,
        AutoMovieMotionHumanHand.sequence(
          AutoMovieMotionHumanAuthoring.over(context, [trace]),
          { phases, side, prop: needle, keys: digits },
        ),
      ],
      decisive: "drawn",
    });
  }

  /**
   * Stage the rescuer's initial two-palm placement from an existing kneel.
   *
   * Supply the two resting palm frames for the hand stack on the stationary
   * casualty. The palms arrive at `handsPlaced` and stay through the end.
   * Position the knees and torso so that both goals fit from that base.
   * The fixed clock lets the placement precede a separate press action.
   *
   * @param context The prepared kneeling entry, palm goals and cue lengths.
   * @returns The prepared reach, decisive at `handsPlaced`.
   * @throws {AutoMovieMotionHumanRefusal} On `base` unless kneeling,
   *   for absent targets, an infeasible palm placement, or invalid timing.
   * @see https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines
   * @mechanics delegated
   */
  export function cprReach(
    context: IAutoMovieMotionHumanActionContext<ICprReach>,
  ): IAutoMovieMotionHumanPrepared {
    const { leftPalm, rightPalm, reachSeconds, holdSeconds }: ICprReach =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "handsPlaced" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: reachSeconds, fixed: true, event: false },
        { name: "handsPlaced", length: holdSeconds, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.kneel(context, { phases });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanReach.both(context, {
          left: {
            phases,
            side: "left",
            recourse: [],
            stages: [
              {
                type: "goal",
                start: "handsPlaced",
                end: "end",
                touch: true,
                goal: {
                  effector: { type: "hand", side: "left", surface: "palm" },
                  target: leftPalm,
                  align: "contact",
                  track: "frozen",
                },
              },
            ],
          },
          right: {
            phases,
            side: "right",
            recourse: [],
            stages: [
              {
                type: "goal",
                start: "handsPlaced",
                end: "end",
                touch: true,
                goal: {
                  effector: { type: "hand", side: "right", surface: "palm" },
                  target: rightPalm,
                  align: "contact",
                  track: "frozen",
                },
              },
            ],
          },
        }),
      ],
      decisive: "handsPlaced",
    });
  }

  /**
   * Stage the casualty's chest wall response under a live pressing hand.
   *
   * Enter supine. The `compressionWindow` event opens the shot's response
   * window. The sternum yields to the pressing frame and recoils when it
   * leaves. The pressing performer supplies the cadence, contact and
   * release. The casualty's existing lying supports stay in place.
   *
   * @param context The casualty, pressing frame, depth limit and window.
   * @returns The lying base with one live chest compression track.
   * @throws {AutoMovieMotionHumanRefusal} On `base` unless lying, on
   *   `by` for a missing frame, and on `depth` outside the body's yield.
   *   The clock refuses a nonpositive duration.
   * @see https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support-
   * @mechanics delegated
   */
  export function cprChestResponse(
    context: IAutoMovieMotionHumanActionContext<ICprChestResponse>,
  ): IAutoMovieMotionHumanPrepared {
    const { by, depth, seconds }: ICprChestResponse = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "compressionWindow" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "compressionWindow", length: seconds, fixed: true }],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.lie(context, { phases });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanBearing.compress(context, {
          phases,
          site: { type: "site", site: "sternum" },
          by,
          depth,
          start: "compressionWindow",
          end: "end",
        }),
      ],
    });
  }

  /** An infant cradled in its carrying arm. */
  export interface IHoldInfant {
    /** The infant prop already held at entry. */
    prop: string;
    /** The carrying hand, inferred from entry custody when absent. */
    hand?: AutoMovieHumanSide;
    /** Positive seconds from entry to the cradle. */
    approachSeconds: number;
    /** Seconds in the cradle before the end cut. */
    holdSeconds: number;
    /** Rocking during the hold, absent for a still hold. */
    sway?: IAutoMovieMotionHumanCustody.ISway;
  }

  /** A brush and its paced, surface-relative stroke. */
  export interface IPaintStroke {
    /** The held brush subject. */
    brush: string;
    /** The material site on the bristles. */
    tip: string;
    /** The surface frame, read live. */
    surface: IAutoMovieMotionFrameTarget;
    /** Bristle waypoints in metres in that frame. */
    path: IAutoMovieMotionHumanTracePolyline;
    /** Seconds from the first bristle waypoint to the last. */
    seconds: number;
  }

  /** One hand-hoe draw, with points in metres in the bed frame. */
  export interface IHoeBed {
    /** The held hoe subject. */
    hoe: string;
    /** The blade's material site. */
    blade: string;
    /** The bed frame, read live. */
    bed: IAutoMovieMotionFrameTarget;
    /** Blade position on entry. */
    raised: IAutoMovieVector3;
    /** Blade position at first soil contact. */
    bite: IAutoMovieVector3;
    /** Blade position at the end of the pull. */
    pullEnd: IAutoMovieVector3;
    /** Blade position clear of the soil. */
    lifted: IAutoMovieVector3;
    /** Seconds to first contact. */
    lowerSeconds: number;
    /** Seconds along the bed. */
    pullSeconds: number;
    /** Seconds to lift clear. */
    liftSeconds: number;
  }

  /** A single brick laid by the hand already holding it. */
  export interface ISetBrick {
    /** The held brick subject. */
    brick: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The material site on the brick's bearing face. */
    beddingSite: string;
    /** The matching bedding frame on the fixed course. */
    course: IAutoMovieMotionFrameTarget;
    /** Seconds for transport and final approach. */
    approachSeconds: number;
    /** Seconds held on the course before release. */
    bedSeconds: number;
    /** Seconds from release until the hand returns. */
    withdrawSeconds: number;
  }

  /** One carry of a rigid shared load over a fixed course. */
  export interface ICarryWorkLoad {
    /** Free rigid prop with a named site for each grip. */
    load: string;
    /** World frame or the root of a stationary fixture framing both keys. */
    frame: IAutoMovieMotionFrameTarget;
    /** Load pose in `frame` at the start of the carry. */
    departure: IAutoMovieRigidTransform;
    /** Load pose in `frame` at `carried`. */
    arrival: IAutoMovieRigidTransform;
    /** Ordered grips shared by all actors, with subjects when there is a partner. */
    holders: readonly IAutoMovieMotionHumanCustody.IHolder<WorkCarryInstant>[];
    /** This performer's floor route. Absent for a carry between planted marks. */
    route?: Omit<IAutoMovieMotionHumanBase.IRoute, "armSwing">;
    /** Seconds from departure to arrival, enough for each performer's route. */
    travelSeconds: number;
    /** Seconds holding the arrival mark before the action ends. */
    settleSeconds: number;
  }

  /** Instants on every performer's copy of the common carry clock. */
  export type WorkCarryInstant = "start" | "carry" | "carried" | "end";

  /** One supported arm reach under a stationary vehicle. */
  export interface IWorkUnderCar {
    /** The free working hand. */
    side: AutoMovieHumanSide;
    /** Palm contact frame with its +Y facing out from the vehicle surface. */
    target: IAutoMovieMotionFrameTarget;
    /** Seconds to reach the contact. */
    approachSeconds: number;
    /** Seconds holding the contact. */
    holdSeconds: number;
    /** Seconds returning the palm to the entry posture. */
    withdrawSeconds: number;
  }

  /** One pass of a rigid roll with the bandage strip staged in the scene. */
  export interface IWrapBandage {
    /** The bandage roll already in hand. */
    roll: string;
    /** The material point on the roll guided around the limb. */
    site: string;
    /** The receiving limb's frame, read live. */
    limb: IAutoMovieMotionFrameTarget;
    /** Ordered waypoints in metres in the limb's frame. */
    path: IAutoMovieMotionHumanTracePolyline;
    /** Fixed seconds from the first waypoint to the last. */
    seconds: number;
  }

  /** A hand-sewn stitch, with points in metres in the fabric frame. */
  export interface ISewStitch {
    /** The needle held by the stitching hand. */
    needle: string;
    /** Its point site. */
    tip: string;
    /** The frame of the seam at this stitch. */
    fabric: IAutoMovieMotionFrameTarget;
    /** The needle point on entry. */
    ready: IAutoMovieVector3;
    /** The point marking needle entry into the seam. */
    pierced: IAutoMovieVector3;
    /** The waypoint beneath the fabric before the needle rises. */
    underFabric: IAutoMovieVector3;
    /** The point where the needle emerges. */
    emerged: IAutoMovieVector3;
    /** The point after the needle is drawn clear. */
    drawn: IAutoMovieVector3;
    /** Seconds until needle entry. */
    insertSeconds: number;
    /** Seconds from entry to the waypoint beneath the fabric. */
    passSeconds: number;
    /** Seconds from below the fabric to emergence. */
    emergeSeconds: number;
    /** Seconds to draw clear. */
    drawSeconds: number;
    /** The needle hand. */
    side: AutoMovieHumanSide;
    /** That hand's ordered digit keys on the stitch clock. */
    digits: readonly IAutoMovieMotionHumanHand.ISequenceKey<SewInstant>[];
  }

  /** One knit stitch, with points in metres in the resting needle's frame. */
  export interface IKnitStitch {
    /** The working needle's subject. */
    needle: string;
    /** Its point site. */
    tip: string;
    /** The needle already held by the other hand. */
    restingNeedle: IAutoMovieMotionFrameTargetHeld;
    /** Working point on entry. */
    ready: IAutoMovieVector3;
    /** Working point inside the old loop. */
    inserted: IAutoMovieVector3;
    /** Working point at the yarn pickup. */
    wrapped: IAutoMovieVector3;
    /** Working point after drawing the yarn through. */
    drawn: IAutoMovieVector3;
    /** Working point clear of the old loop. */
    slipped: IAutoMovieVector3;
    /** Seconds to enter the old loop. */
    insertSeconds: number;
    /** Seconds to gather the yarn. */
    wrapSeconds: number;
    /** Seconds to draw the yarn through. */
    drawSeconds: number;
    /** Seconds to clear the old loop. */
    slipSeconds: number;
    /** The working hand. */
    side: AutoMovieHumanSide;
    /** Its ordered digit keys on the stitch clock. */
    digits: readonly IAutoMovieMotionHumanHand.ISequenceKey<KnitInstant>[];
  }

  /** A prepositioned rescuer's palm placement. */
  export interface ICprReach {
    /** The left palm's contact frame, +Y facing the palm. */
    leftPalm: IAutoMovieMotionFrameTarget;
    /** The right palm's contact frame, +Y facing the palm. */
    rightPalm: IAutoMovieMotionFrameTarget;
    /** Seconds from the entry posture to the hand stack. */
    reachSeconds: number;
    /** Seconds to hold the hand stack. */
    holdSeconds: number;
  }

  /** A lying casualty's response under a separately placed pressing frame. */
  export interface ICprChestResponse {
    /** The press contact, such as the lower rescuer palm's site, read live. */
    by: IAutoMovieMotionFrameTarget;
    /** The depth limit in metres, within the body's compressible range. */
    depth: number;
    /** Fixed seconds to read the contact. */
    seconds: number;
  }

  /** Instants of the running stitch, including needle entry and emergence. */
  export type SewInstant =
    | "start"
    | "insert"
    | "pierced"
    | "underFabric"
    | "emerged"
    | "drawn"
    | "end";

  /** Instants of the knit stitch, from entry through slipping the old loop. */
  export type KnitInstant =
    | "start"
    | "insert"
    | "inserted"
    | "wrapped"
    | "drawn"
    | "slipped"
    | "end";
}
