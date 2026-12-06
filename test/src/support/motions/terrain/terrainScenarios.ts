import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTerrain,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../assertTakeClean";
import { captureRefusal } from "../captureRefusal";
import { humanFixtureBody } from "../../../features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../features/internal/motionActionContext";
import { nclose } from "../../../features/internal/nclose";
import { qclose } from "../../../features/internal/qclose";
import { vclose } from "../../../features/internal/vclose";

/**
 * Authored terrain contacts keep their cue, attitude and support in the take.
 *
 * Scenarios:
 *
 * 1. Uphill slope, downhill ramp, rough ground, a curb and stepping stones
 *    bind distinct landing frames. Ice replaces the first swing with bearing.
 * 2. Footfalls land at 0.5 s and 1.25 s. The terminal cut opens at 1.25 s
 *    and the plants hold to 1.75 s. Each take passes the public verdicts.
 * 3. A slide with a raised endpoint and a zero hold refuse beside the
 *    admitted ice row. A steeper uphill row refuses at the second footfall
 *    when the planted stance would exceed unloaded ankle flexion.
 */
async function test_motions_terrain_traverse(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const right: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets.ballRight;
  const left: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets.ballLeft;
  for (const row of ROWS) {
    const datum: IAutoMovieVector3 = { x: 0, y: row.entryHeight ?? 0, z: 0 };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { at: datum, subject: "walker", props: [TERRAIN] },
    );
    const first: IAutoMovieMotionFrameTargetWorld = target(
      context,
      right,
      row.right,
    );
    const last: IAutoMovieMotionFrameTargetWorld = target(
      context,
      left,
      row.left,
    );
    const at: IAutoMovieVector3 = { ...datum, z: -(row.approach ?? 0) };
    const params: AutoMovieMotionHumanTerrain.ITraverse = {
      on: TERRAIN.subject,
      lift: 0.035,
      settle: 0.5,
      steps: [
        {
          side: "right",
          target: first,
          seconds: 0.5,
          ...(row.slide ? { slide: true } : {}),
        },
        { side: "left", target: last, seconds: 0.75 },
      ],
    };
    const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "authored terrain",
      performers: [
        {
          subject: "walker",
          body,
          at,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [TERRAIN],
      composition: AutoMovieMotionHumanChain.subject("walker").play({
        name: "traverseTerrain",
        anchor: "crossing",
        template: AutoMovieMotionHumanTerrain.traverse,
        params,
      }).node,
    });
    const { motion, offset }: IAutoMovieMotionHumanSegment =
      take.segments("walker")[0]!;
    expectPlan(row, motion);
    const read: (time: number) => IAutoMovieResolvedBones = take.bones(
      "walker",
    );
    const held: IAutoMovieResolvedBones = read(offset + 1);
    expectFoot(row.label, "right", held, right, first);
    expectFoot(row.label, "left", read(offset + 1.625), left, last);
    expectFoot(row.label, "right", read(offset + 0.625), right, first);
    const replay: IAutoMovieResolvedBone =
      read(offset + 1)[AutoMovieEngineBoneIndex.rightFoot]!;
    TestValidator.predicate(
      `${row.label} replays a held foot after out-of-order reads`,
      vclose(
        replay.worldPosition,
        held[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
    assertTakeClean(row.label, take);
    if (row.slide) expectRefusals(context, params, first);
    if (row.label === "uphill slope") {
      const steep = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanTerrain.traverse({
          ...context,
          params: {
            ...params,
            steps: [
              {
                ...params.steps[0],
                target: target(context, right, {
                  advance: 0.1,
                  rise: 0.1 * RAMP,
                  pitch: -10,
                }),
              },
              {
                ...params.steps[1]!,
                target: target(context, left, {
                  advance: 0.15,
                  rise: 0.15 * RAMP,
                  pitch: -10,
                }),
              },
            ],
          },
        }),
      );
      TestValidator.predicate(
        "the original 10-degree stance exceeds unloaded ankle flexion",
        steep?.kind === "reach" && steep.axis === "steps[1].target",
      );
    }
  }
}

function expectPlan(row: IRow, motion: IAutoMovieMotionHumanPrepared): void {
  const landings: readonly IAutoMovieMotionEvent[] = motion.events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name.startsWith("footfall"),
  );
  TestValidator.equals(
    `${row.label} footfall order`,
    landings.map(({ name }: IAutoMovieMotionEvent): string => name),
    ["footfall1", "footfall2"],
  );
  const arrived: IAutoMovieMotionEvent | undefined = motion.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "arrived",
  );
  TestValidator.predicate(
    `${row.label} authored clock`,
    nclose(landings[0]!.time, 0.5, SECONDS) &&
      nclose(landings[1]!.time, 1.25, SECONDS) &&
      arrived !== undefined &&
      nclose(arrived.time, 1.25, SECONDS) &&
      motion.decisive === "arrived" &&
      nclose(motion.end, 1.75, SECONDS),
  );
  TestValidator.equals(
    `${row.label} terminal stance cut`,
    motion.interrupts.traverseTerrain?.map(({ window, keep }) => ({
      window,
      keep,
    })),
    [{ window: { start: "arrived", end: 1 }, keep: ["stanceFoot"] }],
  );
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] = motion.contacts;
  TestValidator.equals(
    `${row.label} contact count`,
    contacts.length,
    row.slide ? 4 : 3,
  );
  expectContact(row, contacts, "leftFoot", "plant", 0, 0.5);
  expectContact(row, contacts, "rightFoot", "plant", 0.5, 1.75);
  expectContact(row, contacts, "leftFoot", "plant", 1.25, 1.75);
  if (row.slide) expectContact(row, contacts, "rightFoot", "bear", 0, 0.5);
}

function expectContact(
  row: IRow,
  contacts: readonly IAutoMovieMotionHumanPreparedContact[],
  part: "leftFoot" | "rightFoot",
  kind: "plant" | "bear",
  start: number,
  end: number,
): void {
  TestValidator.predicate(
    `${row.label} ${part} ${kind} from ${start} to ${end} s`,
    contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.part === part &&
      contact.kind === kind &&
      contact.support.kind === "prop" &&
      contact.support.subject === TERRAIN.subject &&
      nclose(contact.start * 1.75, start, SECONDS) &&
      nclose(contact.end * 1.75, end, SECONDS),
    ),
  );
}

function expectFoot(
  label: string,
  side: AutoMovieHumanSide,
  bones: IAutoMovieResolvedBones,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
  goal: IAutoMovieMotionFrameTargetWorld,
): void {
  const foot: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
  const owner: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[socket.bone]]!;
  const point: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
      owner,
    );
  TestValidator.predicate(
    `${label} ${side} held contact frame`,
    vclose(point, goal.transform.position, AutoMovieEngineFilmTolerance.SITE) &&
      qclose(foot.worldRotation, goal.transform.rotation, ANGLE),
  );
}

function expectRefusals(
  context: IAutoMovieMotionHumanActionContext,
  params: AutoMovieMotionHumanTerrain.ITraverse,
  first: IAutoMovieMotionFrameTargetWorld,
): void {
  const raised: IAutoMovieMotionFrameTargetWorld = {
    ...first,
    transform: {
      ...first.transform,
      position: {
        ...first.transform.position,
        y: first.transform.position.y + 0.04,
      },
    },
  };
  const slip: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanTerrain.traverse({
        ...context,
        params: {
          ...params,
          steps: [{ ...params.steps[0], target: raised }, params.steps[1]!],
        },
      }),
  );
  const hold: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanTerrain.traverse({
        ...context,
        params: { ...params, settle: 0 },
      }),
  );
  TestValidator.equals(
    "a bearing slide cannot step up",
    [slip?.kind, slip?.axis],
    ["parameter", "steps[0].target"],
  );
  TestValidator.equals(
    "the final stance needs a hold",
    [hold?.kind, hold?.axis],
    ["parameter", "settle"],
  );
}

function target(
  context: IAutoMovieMotionHumanActionContext,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
  patch: IPatch,
): IAutoMovieMotionFrameTargetWorld {
  const owner: IAutoMovieResolvedBone =
    context.body.poseResolution.resolveMap(
      context.entry.pose,
    )[AutoMovieEngineBoneIndex[socket.bone]]!;
  const point: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
      owner,
    );
  return {
    type: "world",
    transform: {
      position: AutoMovieEngineVector3.add(point, {
        x: 0,
        y: patch.rise,
        z: patch.advance,
      }),
      rotation: patch.pitch === undefined
        ? owner.worldRotation
        : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
            patch.pitch,
          ),
    },
  };
}

interface IPatch {
  advance: number;
  rise: number;
  pitch?: number;
}

interface IRow {
  label: string;
  right: IPatch;
  left: IPatch;
  entryHeight?: number;
  /** Distance the entry stands back from the landing frames' datum, metres. */
  approach?: number;
  slide?: true;
}

const SLOPE: number = Math.tan(Math.PI / 30);
const RAMP: number = Math.tan(Math.PI / 18);
const SECONDS: number = 1e-9;
const ANGLE: number =
  1 - Math.cos((AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 360);
const TERRAIN: IAutoMovieMotionHumanProp = {
  subject: "terrain",
  frame: {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  },
  fixed: true,
  points: {},
};
const ROWS: readonly IRow[] = [
  {
    label: "uphill slope",
    right: { advance: 0.1, rise: 0.1 * SLOPE, pitch: -6 },
    left: { advance: 0.15, rise: 0.15 * SLOPE, pitch: -6 },
  },
  {
    label: "downhill ramp",
    entryHeight: 0.07,
    right: { advance: 0.1, rise: -0.1 * RAMP, pitch: 10 },
    left: { advance: 0.15, rise: -0.15 * RAMP, pitch: 10 },
  },
  {
    label: "rough ground",
    right: { advance: 0.1, rise: 0.025, pitch: -4 },
    left: { advance: 0.14, rise: 0.015, pitch: 4 },
  },
  {
    label: "curb",
    // Give the raised leading foot a forward approach from the lower stance.
    approach: 0.1,
    right: { advance: 0.1, rise: 0.065 },
    left: { advance: 0.13, rise: 0.065 },
  },
  {
    label: "stepping stones",
    right: { advance: 0.08, rise: 0.03 },
    left: { advance: 0.18, rise: 0.045 },
  },
  {
    label: "authored ice slide",
    slide: true,
    right: { advance: 0.045, rise: 0 },
    left: { advance: 0.08, rise: 0 },
  },
];

/**
 * Verify the historical support action and its two surface rows.
 *
 * Scenarios:
 * 1. A floor stance keeps both feet bearing through its authored arrival.
 *    An otherwise identical sequence with no stances refuses.
 * 2. Scrambling onto a low table frees the hands before both feet finish
 *    on the table at `stance3`.
 * 3. Sliding off a table transfers bearing from the seat to the floor.
 *    Both rows require the surface their contacts name.
 */
async function test_motions_terrain_historical_support_rows_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const duration: number = 0.75;
  const params: IAutoMovieMotionHumanSupport.IParams = {
    stances: [
      {
        duration,
        event: "settled",
        contacts: [
          { part: "leftFoot", kind: "bear" },
          { part: "rightFoot", kind: "bear" },
        ],
      },
    ],
  };
  const entry = motionActionContext(body, params);
  const held: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanTerrain.support(
    entry,
  );
  TestValidator.equals("support family", held.family, "support");
  TestValidator.predicate(
    "authored duration",
    nclose(held.end, duration, SECONDS),
  );
  TestValidator.predicate(
    "arrival is the terminal cue",
    nclose(
      held.events.find(({ name }) => name === "settled")?.time ?? -1,
      duration,
      SECONDS,
    ),
  );
  TestValidator.equals("head and hands remain free", held.yields, [
    "head",
    "leftArm",
    "leftHand",
    "rightArm",
    "rightHand",
  ]);
  TestValidator.equals("stand cut", held.interrupts.stand?.[0]?.window, {
    start: 0,
    end: 1,
  });
  for (const foot of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(
      `${foot} holds until the end`,
      held.contacts.some(({ part, support, end }) =>
        part === foot && support.kind === "ground" && nclose(end, 1),
      ),
    );

  const absent = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTerrain.support({ ...entry, params: { stances: [] } }),
  );
  TestValidator.equals(
    "empty sequence refuses",
    [absent?.kind, absent?.axis],
    ["parameter", "stances"],
  );

  const coffee = AutoMovieArchetypeTable.create({ kind: "coffee" });
  const table: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "table",
    coffee,
    { at: { x: 0, y: 0, z: 0.65 }, yaw: 180, fixed: true },
  );
  const on: NonNullable<IAutoMovieMotionHumanSupport.IRow["on"]> = {
    kind: "prop",
    subject: table.subject,
    point: "front",
  };
  const standing: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow> =
    motionActionContext(
      body,
      { on },
      {
        at: { x: 0, y: 0, z: 0.04 },
        props: [table],
      },
    );
  const edge: IAutoMovieVector3 = standing.prepareAim(on)(0).point;
  const ascent: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow> =
    motionActionContext(
      body,
      { on },
      {
        posture: scrambleOpening(standing, edge),
        props: [table],
        supports: [
          ...standing.entry.supports,
          { part: "leftHand", kind: "plant", support: on },
          { part: "rightHand", kind: "plant", support: on },
        ],
      },
    );
  const scramble: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanTerrain.scramble(ascent);
  TestValidator.predicate(
    "scramble releases its palms at 3.25 s before standing at 4 s",
    nclose(scramble.events.find(({ name }) => name === "handsFree")?.time ?? -1, 3.25, SECONDS) &&
      nclose(scramble.events.find(({ name }) => name === "stance3")?.time ?? -1, 4, SECONDS) &&
      nclose(scramble.end, 4, SECONDS),
  );
  TestValidator.equals("working arms stay with the ascent", scramble.yields, [
    "head",
  ]);
  for (const foot of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(
      `${foot} finishes on the table`,
      scramble.contacts.some(({ part, support, end }) =>
        part === foot && support.kind === "prop" && support.subject === table.subject && nclose(end, 1),
      ),
    );

  const behind: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "table",
    coffee,
    { at: { x: 0, y: 0, z: -0.4 }, yaw: 0, fixed: true },
  );
  const descentSurface: NonNullable<IAutoMovieMotionHumanSupport.IRow["on"]> = {
    kind: "prop",
    subject: behind.subject,
    point: "front",
  };
  const descentParams: IAutoMovieMotionHumanSupport.IRow = {
    on: descentSurface,
  };
  const tableView = motionActionContext(body, descentParams, {
    props: [behind],
  });
  const front: IAutoMovieVector3 = tableView.prepareAim(descentSurface)(
    0,
  ).point;
  // The historic opening places the seat and palms half a forearm and hand behind the edge.
  const seatPoint: IAutoMovieVector3 = {
    ...front,
    z: front.z - (body.measure.forearm + body.measure.hand) / 2,
  };
  const seatFrame: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions.seat;
  const palmPoints: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: { ...seatPoint, x: front.x + body.measure.shoulderHalfWidth },
    right: { ...seatPoint, x: front.x - body.measure.shoulderHalfWidth },
  };
  const seated: IAutoMovieMotionHumanPosture = {
    root: AutoMovieEngineVector3.subtract(
      seatPoint,
      AutoMovieEngineVector3.add(
        body.rest[AutoMovieEngineBoneIndex.hips]!,
        seatFrame.point,
      ),
    ),
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {
      ...body.relaxed,
      leftUpperLeg: [90, 0, 0],
      rightUpperLeg: [90, 0, 0],
      leftLowerLeg: [90, 0, 0],
      rightLowerLeg: [90, 0, 0],
    },
    limbs: { leftArm: plantedPalm("left"), rightArm: plantedPalm("right") },
  };
  const seatedContext = motionActionContext(body, descentParams, {
    posture: seated,
    base: { kind: "seated" },
    props: [behind],
    supports: [
      { part: "seat", kind: "seat", support: descentSurface },
      { part: "leftHand", kind: "plant", support: descentSurface },
      { part: "rightHand", kind: "plant", support: descentSurface },
    ],
  });
  const descent: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanTerrain.slideOff(
    {
      ...seatedContext,
      entry: {
        ...seatedContext.entry,
        feet: {
          left: { ...seatedContext.entry.feet.left, planted: false },
          right: { ...seatedContext.entry.feet.right, planted: false },
        },
      },
    },
  );

  function plantedPalm(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const point: IAutoMovieVector3 = palmPoints[side];
    const contact: IAutoMovieVector3 =
      body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"].point;
    const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing(
      {
        side,
        point,
        normal: { x: 0, y: 1, z: 0 },
        from: { ...point, z: point.z - 1 },
      },
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      bend: {
        ...point,
        y: point.y + body.measure.forearm,
        z: point.z - body.measure.hand,
      },
      rotation,
      contact,
      planted: true,
    };
  }
  TestValidator.predicate(
    "slide-off lasts three seconds",
    nclose(descent.end, 3, SECONDS),
  );
  TestValidator.equals("seat, feet down, then standing", descent.events
    .filter(({ name }) => /^stance\d$/.test(name))
    .map(({ name }) => name), ["stance0", "stance1", "stance2"]);
  const loadTransfer: number = 2 / 3;
  for (const part of ["seat", "leftHand", "rightHand"] as const)
    TestValidator.predicate(
      `${part} bears on the table from entry through transfer`,
      descent.contacts.some(({ part: name, support, start, end }) =>
        name === part && support.kind === "prop" && support.subject === behind.subject &&
          support.point === "front" && nclose(start, 0) && nclose(end, loadTransfer),
      ),
    );
  const track = descent.tracks.find(({ type }) => type === "posture");
  if (track?.type !== "posture") throw new Error("slide-off needs a posture track");
  const display = motionActionContext.prepareDisplay(body);
  const readSeat = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    seatFrame,
  );
  const readLeft = AutoMovieMotionHumanHandFrame.prepareOf(
    body,
    "left",
    "palm",
  );
  const readRight = AutoMovieMotionHumanHandFrame.prepareOf(
    body,
    "right",
    "palm",
  );
  for (const second of [0, 0.5, 1, 1.5, 2]) {
    const { bones } = display(track.read(second));
    for (const [part, shown, fixed] of [
      ["seat", readSeat(bones[AutoMovieEngineBoneIndex.hips]!), seatPoint],
      ["left palm", readLeft(bones).point, palmPoints.left],
      ["right palm", readRight(bones).point, palmPoints.right],
    ] as const)
      TestValidator.predicate(
        `${part} stays on its fixed site at ${second} s`,
        AutoMovieEngineVector3.distance(shown, fixed) <= AutoMovieEngineFilmTolerance.SLIP,
      );
  }
  TestValidator.equals(
    "the descent ends standing",
    descent.ends?.kind,
    "standing",
  );
  for (const foot of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(
      `${foot} finishes on the floor`,
      descent.contacts.some(({ part, support, start, end }) =>
        part === foot && support.kind === "ground" && start <= loadTransfer && nclose(end, 1),
      ),
    );

  const noSurface = { ...ascent, params: {} };
  for (const prepare of [
    AutoMovieMotionHumanTerrain.scramble,
    AutoMovieMotionHumanTerrain.slideOff,
  ]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      prepare(noSurface),
    );
    TestValidator.equals(
      "missing surface refuses",
      [refusal?.kind, refusal?.axis],
      ["parameter", "on"],
    );
  }
}

/** Stage the original four-point opening over the standing footprint. */
function scrambleOpening(
  context: IAutoMovieMotionHumanActionContext,
  edge: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const standing: IAutoMovieMotionHumanPosture = entry.posture;
  const pitch: number = 50;
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const tilted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieMotionHumanPose.heading({ ...standing, pitch }),
    hips,
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  return {
    ...standing,
    pitch,
    root: {
      x: standing.root.x + hips.x - tilted.x,
      y: standing.root.y + hips.y - tilted.y - 0.36,
      z: standing.root.z + hips.z - tilted.z - 0.13,
    },
    limbs: {
      ...standing.limbs,
      leftArm: arm("left", 1),
      rightArm: arm("right", -1),
    },
  };

  function arm(side: AutoMovieHumanSide, sign: number): IAutoMovieHumanLimbGoal {
    const wrist: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const palm: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOf(body, side, "palm")(bones);
    const contact: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
      AutoMovieEngineVector3.subtract(palm.point, wrist.worldPosition),
    );
    const point: IAutoMovieVector3 = {
      x: edge.x + sign * body.measure.shoulderHalfWidth,
      y: edge.y,
      z: edge.z + 0.5 * (body.measure.forearm + body.measure.hand),
    };
    const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing(
      {
        side,
        point,
        normal: { x: 0, y: 1, z: 0 },
        from: { ...point, z: edge.z },
      },
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      bend: { x: point.x + sign * 0.18, y: point.y + 0.26, z: point.z - 0.3 },
      rotation,
      contact,
      planted: true,
    };
  }
}

/** Case bodies for authored footfalls and the historical support transfers. */
export const terrainScenarios = {
  test_motions_terrain_traverse,
  test_motions_terrain_historical_support_rows_plan,
} as const;
