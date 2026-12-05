import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import type { IBoardContext as IHumanSupportFrameBoardContext } from "../../../../../packages/motions/src/internal/carrier-support/human-support-frame/IBoardContext";
import { board as humanSupportFrameBoard } from "../../../../../packages/motions/src/internal/carrier-support/human-support-frame/board";
import { contact as humanSupportFrameContact } from "../../../../../packages/motions/src/internal/carrier-support/human-support-frame/contact";
import { floor as humanSupportFrameFloor } from "../../../../../packages/motions/src/internal/carrier-support/human-support-frame/floor";
import { prepareAt as humanSupportFramePrepareAt } from "../../../../../packages/motions/src/internal/carrier-support/human-support-frame/prepareAt";
import { plan as humanSupportCarryPlan } from "../../../../../packages/motions/src/internal/carrier-support/human-support-carry/plan";

namespace part_human_support_frame_board {
  /** The gait's speed the props are boarded at, m/s. */
  const GAIT: number = 1.2;

  /** How far past or short of the gait's speed the props move, m/s. */
  const OVER: number = 1e-3;

  /**
   * `HumanSupportFrame.board` refuses stepping from the ground onto a prop that
   * moves faster at the action's start than the gait can match, naming the
   * prop's speed and the feasible range up to the gait's; a prop no faster is
   * boarded, and a body already standing on the prop is not boarding.
   *
   * Scenarios, props translating along +X at constant speeds, boarded at 1.2
   * m/s:
   *
   * 1. A prop 1 mm/s slower than the gait is boarded.
   * 2. One 1 mm/s faster is refused on `on` with its speed and the range 0 to 1.2
   *    m/s.
   * 3. The same fast prop is not refused for a body already standing on it.
   */
  export function verify(): void {
    function context(
      supports: IHumanSupportFrameBoardContext["entry"]["supports"],
    ): IHumanSupportFrameBoardContext {
      return {
        entry: { supports },
        offset: 0.5,
        prop: (
          subject: string,
        ): ReturnType<IHumanSupportFrameBoardContext["prop"]> => ({
          frame: (seconds: number): IAutoMovieRigidTransform => ({
            position: {
              x: (subject === "fast" ? GAIT + OVER : GAIT - OVER) * seconds,
              y: 0,
              z: 0,
            },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          }),
        }),
        performer: (subject: string): never => {
          throw new Error(`no performer ${subject}`);
        },
      };
    }
    humanSupportFrameBoard(context([]), "slow", GAIT);
    humanSupportFrameBoard(
      context([
        {
          part: "leftFoot",
          kind: "plant",
          support: { kind: "prop", subject: "fast" },
        },
      ]),
      "fast",
      GAIT,
    );
    let refusal: AutoMovieMotionHumanRefusal | undefined;
    try {
      humanSupportFrameBoard(context([]), "fast", GAIT);
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) refusal = error;
    }
    TestValidator.predicate(
      "a prop faster than the gait",
      refusal !== undefined &&
        refusal.kind === "base" &&
        refusal.axis === "on" &&
        refusal.feasible?.kind === "range" &&
        refusal.feasible.minimum === 0 &&
        refusal.feasible.maximum === GAIT &&
        nclose(Number(refusal.value), GAIT + OVER, 1e-9),
    );
  }
}

namespace part_human_support_frame_floor {
  /** Rounding of a forward-kinematics chain, metres. */
  const ROUNDING: number = 1e-9;

  /**
   * `HumanSupportFrame`'s entry readings: `contact` is what an entry part bears
   * on, the ground when it declares none; `floor` is the height of the floor
   * the planted feet touch, the lowest of their sole sockets, the ground's 0
   * with no foot planted; `prepareAt` reads a ground support as a still frame at its
   * height.
   *
   * The body is built whole (`humanFixtureBody`): the sole sockets are read
   * from the entry's pose by forward kinematics.
   *
   * Scenarios, the average man standing quiet:
   *
   * 1. His feet bear on the ground, as does a part with no contact; a left foot
   *    planted on a cart bears on the cart.
   * 2. Standing 0.5 m higher raises the floor by 0.5 m; with neither foot planted
   *    the floor is 0.
   * 3. The ground support at 1 s is still, at the origin.
   */
  export async function verify(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const low: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
      body,
      {},
    );
    const high: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {}, { at: { x: 0, y: 0.5, z: 0 } });
    const onCart: Pick<IAutoMovieMotionHumanActionContext, "entry"> = {
      entry: {
        ...low.entry,
        supports: [
          {
            part: "leftFoot",
            kind: "plant",
            support: { kind: "prop", subject: "cart" },
          },
        ],
      },
    };
    TestValidator.equals(
      "the contacts",
      [
        humanSupportFrameContact(low, "leftFoot"),
        humanSupportFrameContact(low, "leftHand"),
        humanSupportFrameContact(onCart, "leftFoot"),
      ],
      [
        { kind: "ground" },
        { kind: "ground" },
        { kind: "prop", subject: "cart" },
      ],
    );
    const lifted: IAutoMovieMotionHumanEntryState = {
      ...low.entry,
      feet: {
        left: { ...low.entry.feet.left, planted: false },
        right: { ...low.entry.feet.right, planted: false },
      },
    };
    TestValidator.predicate(
      "the floor",
      nclose(
        humanSupportFrameFloor(body, high.entry),
        humanSupportFrameFloor(body, low.entry) + 0.5,
        ROUNDING,
      ) && humanSupportFrameFloor(body, lifted) === 0,
    );
    const frame = humanSupportFramePrepareAt(low)(1);
    TestValidator.equals(
      "the ground",
      [frame.support, frame.position, frame.velocity, frame.acceleration],
      [
        { kind: "ground" },
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
      ],
    );
    const reads: number[] = [];
    const riding: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(
        body,
        {},
        {
          supports: [
            {
              part: "leftFoot",
              kind: "plant",
              support: { kind: "prop", subject: "cart" },
            },
          ],
          props: [
            {
              subject: "cart",
              frame: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              points: {},
              motion: (seconds: number): IAutoMovieRigidTransform => {
                reads.push(seconds);
                return {
                  position: { x: seconds, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                };
              },
            },
          ],
        },
      );
    const aimed: IAutoMovieMotionHumanActionPlan = humanSupportCarryPlan(
      riding,
      {
        end: 1,
        events: [],
        contacts: [],
        posture: () => riding.entry.posture,
      },
      ["rightArm"],
      {
        pivot: { x: 0, y: 1.6, z: 0 },
        target: { x: 0, y: 1.6, z: 10 },
        arms: 30,
      },
    );
    reads.length = 0;
    aimed.posture(0.75);
    TestValidator.equals(
      "an aimed carry reuses its bound entry and reads the requested frame",
      reads,
      [0.75],
    );
  }
}

/**
 * Check support declarations, floor height and relative boarding speed.
 *
 * Scenarios:
 *
 * 1. At a gait of 1.2 m/s admit a prop 1 mm/s slower. The faster prop refuses on
 *    `on` with its measured speed and feasible range, unless the entry already
 *    bears on it.
 * 2. Read ground for undeclared contact and the cart for the declared left-foot
 *    plant.
 * 3. Raise the standing entry by 0.5 m and raise its floor by the same amount.
 *    With both feet lifted, use zero. Read the ground frame at the origin with
 *    zero velocity and acceleration.
 * 4. On a translating prop, one aimed posture reuses its prepared entry frame
 *    and reads only the requested second.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify gait speed, boarding state, floor height and ground-frame reads.
 * @evidence contracts/development/testing.md#behavioral-verification Separate fixtures exercise the boarding gate and the entry's actual feet and support records.
 * @evidence contracts/development/testing.md#independent-expectations The prop transforms prescribe both speeds directly, and a constant 0.5 m root translation shifts both posed soles by that amount.
 */
export async function test_motions_carrier_human_support_frame(): Promise<void> {
  part_human_support_frame_board.verify();
  await part_human_support_frame_floor.verify();
}
