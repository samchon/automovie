import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanTetherSpan,
} from "../../../../../../packages/motions/src/internal/tethered-props/prepareHumanTetherSpan";
import {
  prepareHumanTetherPull,
} from "../../../../../../packages/motions/src/internal/tethered-props/prepareHumanTetherPull";
import {
  readHumanTetherStretch,
} from "../../../../../../packages/motions/src/internal/tethered-props/readHumanTetherStretch";
import { actingPerformanceState } from "../../../support/motions/actingPerformanceState";
import { testAffordance } from "../../../support/motions/testAffordance";
import { preparedCurve } from "../../../support/motions/preparedCurve";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * Prepared tether readers show a line's ends, length, tautness and drawn
 * points. A prepared pull draws a resting far prop to its lines' lengths.
 * Each far prop records its incoming lines in declaration order.
 *
 * A reel at the origin has its tip at (0, 1, 0), a free `line` of 2 m and a
 * `wind` of 3 m that the reel's spool takes in at 1 cm a degree; a lure rests
 * at (0, 1, 3). An action from 1 s turns the spool 50 degrees a second over its
 * 2 s.
 *
 * Scenarios:
 *
 * 1. At 0.5 s the line runs taut from the tip to the lure, 2 m long, stretched 1
 *    m; the wind is out its full 3 m, taut and unstretched.
 * 2. At 2 s the spool has turned 50 degrees: the wind is 2.5 m out; turned past
 *    its length it is out no line, never less.
 * 3. A lure 1 m off hangs a 2 m line whose middle lies below and halfway
 *    between its anchors.
 * 4. A resting lure is pulled to the free line's 2 m, keeping its height, to (0,
 *    1, 2); the wind pulls it only once paid in, to (0, 1, 2.5) at 2 s; a lure
 *    in a hand, or a prop no line holds, is where it rests.
 * 5. The lure owns two incoming lines from the reel, in declaration order.
 * 6. Refused: an unknown line, prop or point, and a line of no metres.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Reeling and slack, line-driven pulls and manual custody, reverse lookup and malformed line references each have a separate case.
 * @evidence contracts/development/testing.md#behavioral-verification Binds span and pull readers on staged reel and lure fixtures and checks the lure's stored incoming lines. Reads rest and rewound lengths, slack point samples and refused references.
 * @evidence contracts/development/testing.md#independent-expectations A 3 m gap against 2 m of free line produces one metre of stretch. At equal anchor heights the slack line sags below their midpoint. Fifty degrees at 0.01 m per degree reels a 3 m line down to 2.5 m. The pull retains the lure's Y of 1 m and reduces its Z to the paid-out length when no hand owns it.
 */
export async function test_motions_perform_tether(): Promise<void> {
  const line: IAutoMovieMotionHumanTether = {
    id: "line",
    from: "tip",
    to: { prop: "lure", point: "eye" },
    length: { kind: "free", metres: 2 },
  };
  const wind: IAutoMovieMotionHumanTether = {
    id: "wind",
    from: "tip",
    to: { prop: "lure", point: "eye" },
    length: {
      kind: "driven",
      metres: 3,
      per: 0.01,
      articulation: { prop: "reel", point: "spool" },
    },
  };
  const reel: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "reel",
      {
        affordances: [
          testAffordance("tip", "handle", P(0, 1, 0)),
          testAffordance("spool", "crank", P(0, 0.5, 0), undefined, {
            travel: 3600,
          }),
        ],
      },
      { at: P(0, 0, 0), yaw: 0 },
    ),
    tethers: [line, wind],
  };
  function lure(at: IAutoMovieVector3): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop(
      "lure",
      { affordances: [testAffordance("eye", "handle", P(0, 0, 0))] },
      { at, yaw: 0 },
    );
  }
  const reeling: readonly actingPerformanceState.IAction[] = [
    {
      start: 1,
      end: 3,
      duration: 2,
      motion: {
        drives: [
          {
            prop: "reel",
            articulation: "spool",
            travel: preparedCurve.line(2, [0], [100]),
          },
        ],
      },
    },
  ];
  const self: IHumanPerformanceState =
    await actingPerformanceState([reel, lure(P(0, 1, 3))], reeling);
  const [reelState, lureState] = self.props;
  function span(
    id: string,
    seconds: number,
    within: IHumanPerformanceState = self,
    subject: string = "reel",
  ): IAutoMovieMotionHumanTether.ISpan {
    return prepareHumanTetherSpan(
      {
        ...within,
        props: within.props.map((state) => ({
          ...state,
          display: { frame: () => state.prop.frame },
        })),
      },
      subject,
      id,
    )(seconds);
  }

  // 1. Taut lines.
  const free = span("line", 0.5);
  const full = span("wind", 0.5);
  TestValidator.predicate(
    "taut lines",
    near(free.from, P(0, 1, 0)) &&
      near(free.to, P(0, 1, 3)) &&
      free.length === 2 &&
      free.taut &&
      free.points.length === 2 &&
      Math.abs(readHumanTetherStretch(free) - 1) <= LINE &&
      full.length === 3 &&
      full.taut &&
      readHumanTetherStretch(full) === 0,
  );

  // 2. A driven line.
  const greedy: IAutoMovieMotionHumanProp = {
    ...reel,
    tethers: [
      {
        ...wind,
        length: {
          kind: "driven",
          metres: 3,
          per: 1,
          articulation: { prop: "reel", point: "spool" },
        },
      },
    ],
  };
  const over = await actingPerformanceState(
    [greedy, lure(P(0, 1, 3))],
    reeling,
  );
  TestValidator.predicate(
    "the reel takes the line in",
    Math.abs(span("wind", 2).length - 2.5) <= LINE &&
      span("wind", 2, over).length === 0,
  );

  // 3. A slack line.
  const near1 = await actingPerformanceState([reel, lure(P(0, 1, 1))], reeling);
  const slack = span("line", 0.5, near1);
  const middle: IAutoMovieVector3 | undefined =
    slack.points[(slack.points.length - 1) / 2];
  TestValidator.predicate(
    "a slack line hangs",
    !slack.taut &&
      slack.length === 2 &&
      slack.points.length > 2 &&
      near(slack.points[0]!, P(0, 1, 0)) &&
      near(slack.points.at(-1)!, P(0, 1, 1)) &&
      middle !== undefined &&
      Math.abs(middle.x) <= LINE &&
      Math.abs(middle.z - 0.5) <= LINE &&
      middle.y < 1,
  );

  // 4. Pulls.
  const rest: IAutoMovieRigidTransform = lureState!.prop.frame;
  function tethered(
    lines: readonly IAutoMovieMotionHumanPerformanceState.ITethered[],
    grips: IAutoMovieMotionHumanPerformanceState.IGrip[] = [],
  ): IHumanPerformanceState {
    return {
      ...self,
      props: [reelState!, { ...lureState!, tethered: lines, grips }],
    };
  }
  function pulled(
    within: IHumanPerformanceState,
    seconds: number,
  ): IAutoMovieVector3 {
    return prepareHumanTetherPull(within, within.props[1]!)
      .apply(seconds, rest, undefined, []).position;
  }
  const held: IHumanPerformanceState = tethered(
    [{ owner: reel, tether: line }],
    [{ subject: "actor", side: "right", start: 0, end: 5 }],
  );
  TestValidator.predicate(
    "pulled to the lines",
    near(pulled(tethered([{ owner: reel, tether: line }]), 0.5), P(0, 1, 2)) &&
      near(
        pulled(tethered([{ owner: reel, tether: wind }]), 0.5),
        P(0, 1, 3),
      ) &&
      near(
        pulled(tethered([{ owner: reel, tether: wind }]), 2),
        P(0, 1, 2.5),
      ) &&
      near(pulled(held, 0.5), P(0, 1, 3)) &&
      prepareHumanTetherPull(self, reelState!)
        .apply(0.5, reel.frame, undefined, []) === reel.frame,
  );

  // 5. Lines by far prop.
  const incoming = lureState!.tethered;
  TestValidator.predicate(
    "lines by far prop",
    reelState!.tethered.length === 0 &&
      incoming.length === 2 &&
      incoming[0]!.owner === reel &&
      incoming[0]!.tether === line &&
      incoming[1]!.tether === wind,
  );

  // 6. Refusals.
  const dead: IAutoMovieMotionHumanProp = {
    ...reel,
    tethers: [{ ...line, length: { kind: "free", metres: 0 } }],
  };
  const pointless: IAutoMovieMotionHumanProp = {
    ...reel,
    tethers: [{ ...line, from: "butt" }],
  };
  const none = await actingPerformanceState([dead, lure(P(0, 1, 3))], reeling);
  const blind = await actingPerformanceState(
    [pointless, lure(P(0, 1, 3))],
    reeling,
  );
  TestValidator.predicate(
    "refused lines",
    refused(() => span("cast", 0.5), "cast") &&
      refused(() => span("line", 0.5, self, "rod"), "rod") &&
      refused(() => span("line", 0.5, blind), "butt") &&
      refused(() => span("line", 0.5, none), 0),
  );
}

/**
 * How far a line's end, length or pulled place may stand from its closed form,
 * metres: a few sums and a reel's product, far above their rounding.
 */
const LINE: number = 1e-12;

/** A point. */
function P(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** Whether two points agree within the line bound. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= LINE &&
    Math.abs(a.y - b.y) <= LINE &&
    Math.abs(a.z - b.z) <= LINE
  );
}

/** Whether a task refuses a tether with the value. */
function refused(task: () => unknown, value: string | number): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "tether" &&
      error.value === value
    );
  }
}
