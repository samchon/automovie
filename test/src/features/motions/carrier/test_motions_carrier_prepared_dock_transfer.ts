import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin both displayed soles in their material frames through a dock transfer.
 *
 * Scenarios:
 *
 * 1. Enter a co-moving dock at film second 3. The leading foot lands on the
 *    deck while the trailing foot still travels with the platform.
 * 2. The deck rises and the platform stays level after trailing touchdown.
 *    Both soles rise with the deck and reproduce their marks on reverse seeks.
 * 3. The root keeps its height relative to the rising deck, and a missing
 *    rectangular affordance refuses on the destination axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios give the placed clock, the split support and the adjacent geometry refusal.
 * @evidence contracts/development/testing.md#behavioral-verification The public transfer and evaluator display the stock body's soles at entry, both landings and settlement.
 * @evidence contracts/development/testing.md#independent-expectations The staged stance center and analytic carrier translation determine the sole marks at each sample.
 */
export async function test_motions_carrier_prepared_dock_transfer(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const offset: number = 3;
  const contact: number = 1.64;
  const settledTime: number = 2 - 1e-6;
  const rotation = AutoMovieEngineQuaternion.identity();
  const sole = {
    left: place(body.surfaces.sockets.soleLeft),
    right: place(body.surfaces.sockets.soleRight),
  };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const entryPose: IAutoMoviePose = standing.entry.pose;
  const oldMarks: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: sole.left(entryPose),
    right: sole.right(entryPose),
  };
  const sourceEdge: number =
    Math.max(
      place(body.surfaces.sockets.toeLeft)(entryPose).z,
      place(body.surfaces.sockets.toeRight)(entryPose).z,
    ) + 0.008;
  const heelInset: number =
    Math.max(
      oldMarks.left.z - place(body.surfaces.sockets.heelLeft)(entryPose).z,
      oldMarks.right.z - place(body.surfaces.sockets.heelRight)(entryPose).z,
    ) + 0.018;
  const deckEdge: number = sourceEdge + 0.015;
  const landing: number = deckEdge + heelInset;

  /** Move both surfaces together through touchdown, then lift just the deck. */
  function prop(
    subject: string,
    z: number,
    rising: boolean,
  ): IAutoMovieMotionHumanProp {
    function frame(film: number): IAutoMovieRigidTransform {
      const time: number = film - offset;
      return {
        position: {
          x: 0.16 * time,
          y: rising ? 0.4 * Math.max(0, time - contact) ** 2 : 0,
          z,
        },
        rotation,
      };
    }
    return {
      subject,
      frame: frame(offset),
      motion: frame,
      points: {},
      affordances: [
        {
          id: "top",
          kind: "surface",
          frame: AutoMovieEngineTransform.identity(),
          extent: null,
          width: 0.8,
          depth: 0.8,
        },
      ],
    };
  }

  const platform: IAutoMovieMotionHumanProp = prop(
    "platform",
    sourceEdge - 0.4,
    false,
  );
  const deck: IAutoMovieMotionHumanProp = prop("deck", deckEdge + 0.4, true);
  const params: IAutoMovieMotionHumanSupportTransfer = {
    from: { prop: "platform", surface: "top" },
    to: { prop: "deck", surface: "top" },
    docking: "co-moving",
    landing: { x: 0, z: landing - deck.frame.position.z },
    lead: "left",
    duration: 2,
  };
  const supports: IAutoMovieMotionHumanEntryState["supports"] = sides.map((side) => ({
    part: `${side}Foot`,
    kind: "plant",
    support: { kind: "prop", subject: "platform" },
  }));
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer> =
    motionActionContext(body, params, {
      offset,
      pose: standing.entry.pose,
      posture: standing.entry.posture,
      props: [platform, deck],
      supports,
    });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanCarrier.supportTransfer(context);
  TestValidator.equals(
    "two independent carrier inputs",
    motion.inputs.map(({ target }) => target),
    [{ type: "root", entity: "platform" }, { type: "root", entity: "deck" }],
  );
  TestValidator.equals(
    "the trailing touchdown is decisive",
    [motion.decisive, motion.ends?.kind],
    ["trailContact", "standing"],
  );
  TestValidator.predicate(
    "the authored duration is two seconds",
    nclose(motion.end, 2, 1e-9),
  );
  TestValidator.equals(
    "each foot transfers from platform to deck",
    motion.contacts.map(({ part, support }) => [part, support]),
    [
      ["leftFoot", { kind: "prop", subject: "platform" }],
      ["leftFoot", { kind: "prop", subject: "deck" }],
      ["rightFoot", { kind: "prop", subject: "platform" }],
      ["rightFoot", { kind: "prop", subject: "deck" }],
    ],
  );
  const windows = [[0, 0.18], [0.44, 1], [0, 0.55], [0.82, 1]] as const;
  TestValidator.predicate(
    "plant windows open and close with the landings",
    motion.contacts.every(({ start, end }, index: number): boolean =>
      nclose(start, windows[index]![0], 1e-9) &&
      nclose(end, windows[index]![1], 1e-9),
    ),
  );
  const times = [0.36, 0.88, 1.1, contact] as const;
  TestValidator.equals(
    "the four contact cues are ordered",
    motion.events.map(({ name }) => name),
    ["leadToeOff", "leadContact", "trailToeOff", "trailContact"],
  );
  TestValidator.predicate(
    "cues fall at the authored seconds",
    motion.events.every(({ time }, index: number): boolean =>
      nclose(time, times[index]!, 1e-9),
    ),
  );

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const inputs: readonly ((time: number) => IAutoMovieMotionFrameSample)[] =
    motion.inputs.map((input) =>
      AutoMovieMotionHumanFrame.prepareSample(context, input),
    );
  const stance: IAutoMovieMotionHumanEntryState["feet"] = standing.entry.feet;
  const centre: IAutoMovieVector3 = {
    x: (stance.left.ankle.x + stance.right.ankle.x) / 2,
    y: 0,
    z: (stance.left.ankle.z + stance.right.ankle.z) / 2,
  };
  function pose(time: number): IAutoMoviePose {
    return display(read(
      time,
      inputs.map((sample) => sample(time)),
      undefined,
      context.entry.posture,
    ));
  }
  function expected(
    side: AutoMovieHumanSide,
    time: number,
    landed: boolean,
  ): IAutoMovieVector3 {
    if (!landed) return { ...oldMarks[side], x: oldMarks[side].x + 0.16 * time };
    return {
      x: 0.16 * time + stance[side].ankle.x - centre.x,
      y: 0.4 * Math.max(0, time - contact) ** 2,
      z: landing + stance[side].ankle.z - centre.z,
    };
  }
  for (const time of [0, 0.25, 0.88, 1, contact, settledTime, 1.82, 1, contact, 0.25]) {
    const shown: IAutoMoviePose = pose(time);
    for (const side of sides) {
      const landed: boolean = time >= (side === "left" ? 0.88 : contact);
      TestValidator.predicate(
        `${side} sole follows its bearing surface at ${time} s`,
        vclose(
          sole[side](shown),
          expected(side, time, landed),
          AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
    }
  }
  TestValidator.predicate(
    "each swing lifts its sole over the level gap",
    sole.left(pose(0.62)).y > 0.04 && sole.right(pose(1.37)).y > 0.04,
  );

  const arrived: IAutoMovieVector3 = pose(contact).root!.translation;
  const settled: IAutoMovieVector3 = pose(settledTime).root!.translation;
  const elapsed: number = settledTime - contact;
  TestValidator.predicate(
    "the root rises with the deck after trailing touchdown",
    vclose(
      settled,
      { x: arrived.x + 0.16 * elapsed, y: arrived.y + 0.4 * elapsed ** 2, z: arrived.z },
      AutoMovieEngineFilmTolerance.SLIP,
    ),
  );

  const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanCarrier.supportTransfer({
      ...context,
      params: { ...params, to: { ...params.to, surface: "missing" } },
    }),
  );
  TestValidator.equals(
    "missing rigid geometry produces a typed refusal",
    [missing?.kind, missing?.axis],
    ["base", "to"],
  );

  /** Locate one body socket directly from the displayed skeleton. */
  function place(
    socket: IAutoMovieHumanoidSurfaces.IFrame,
  ): (pose: IAutoMoviePose) => IAutoMovieVector3 {
    const demand = body.poseResolution.prepareBones([socket.bone]);
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const point: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket);
    return (pose: IAutoMoviePose): IAutoMovieVector3 => point(demand.map(pose)[index]!);
  }
}
