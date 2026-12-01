import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { getUpPoses } from "../../compose/floor/getUpPoses";
import { standQuietKey } from "../../compose/locomotion/standQuietKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";

/*
 * One role of a helped transfer from one seat to another, a chair to a care
 * seat: the helped person rises, pivots on its feet and sits on the second
 * seat while holding the helper's hand; the helper stands facing it and holds
 * the reached palm.
 *
 * The helped body is carried from stance to stance by its supports
 * (`AutoMovieMotionHumanBase.hang`): seated on the first seat with both feet
 * on the floor, standing on the feet alone, the leading foot then the other
 * set before the second seat as the body turns to its heading, and seated on
 * the second seat, each new support bearing before the old one lets go. Its
 * hand reaches the stated clasp point by `clasped` and holds it in front of
 * its trunk until `destinationSupported`: the clasp is fixed in the chest's
 * frame where it lies at the action's start, so it moves with the trunk
 * through the stand, the pivot and the sit (`AutoMovieMotionHumanReach.arm`;
 * the palm-to-palm clasp at the front of the gait belt of an assisted
 * stand-pivot transfer, QCHF Restorative Nursing trajectory), and the helper's
 * hand grips that palm where it is at every second, with the palms opposed
 * and the helper free to turn within the plane of the clasp
 * (`AutoMovieMotionHumanGrip.on`). The paired measurements of Riccoboni et
 * al. (2021, https://pubmed.ncbi.nlm.nih.gov/33070065/) observe the helper
 * and the occupant separately over the same motion, as these two roles do.
 *
 * Seven phases of `seconds` each (0.55 s when absent), their instants the
 * events `sourceSupported`, `clasped`, `standingTogether`, `leadingFoot`,
 * `destinationFeet`, `destinationSupported` and `released`. The helped act
 * ends seated on the second seat.
 *
 * Refused: `seconds` not above 0 (`parameter`); a seat the prop does not
 * declare as a bounded seat, one not level or above 0.4 of the stature, a
 * station past the seat's edge (`affordance` on `from` or `to`); the same
 * prop for both seats, or a helped person not seated on the first
 * (`affordance` on `to` or `from`).
 */
export const HumanAssistedTransfer: IAutoMovieMotionHumanAssistedTransfer.ILaw =
  {
    ...AutoMovieMotionHumanAuthoring.law({
      name: "assistedTransferBody",
      interrupts: {},
      plan: act,
    }),
    mutual: {
      name: "assistedTransfer",
      roles: ["helper", "helped"],
      act: (
        role: IAutoMovieMotionHumanAssistedTransfer.Role,
        params: IAutoMovieMotionHumanAssistedTransfer,
        cast: Readonly<
          Record<IAutoMovieMotionHumanAssistedTransfer.Role, string>
        >,
      ): IAutoMovieMotionHumanMutual.IAct => ({
        name: "assistedTransferBody",
        params: {
          ...params,
          role,
          partner: cast[role === "helper" ? "helped" : "helper"],
        },
      }),
    },
  };

/*
 * Plan one role of the transfer.
 * Parameter context: The role, its partner, the seats, the clasp and the
 * phase seconds.
 * Returns: The act.
 * As the law refuses.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanAssistedTransfer.IRoleParams =
    context.params;
  const seconds: number = HumanBound.above(
    "seconds",
    params.seconds ?? PHASE,
    0,
    "s",
  );
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const palm: AutoMovieHumanoidRegion =
    side === "left" ? "palmLeft" : "palmRight";
  const phases: IAutoMovieMotionHumanPhases<TransferInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: STEPS.map((name: Step) => ({
        name,
        length: seconds,
        fixed: true,
      })),
      names: EVENTS,
    });
  if (params.role === "helper")
    return {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGrip.on(context, {
          phases,
          target: { type: "site", entity: params.partner, site: palm },
          side,
          freedom: {
            type: "slab",
            normal: context.body.surfaces.sockets[palm].normal,
          },
          at: "stand",
          release: "release",
          back: "end",
        }),
      ],
    };

  const from: ISeat = seated(context, "from");
  const to: ISeat = seated(context, "to");
  if (from.site.entity === to.site.entity)
    refuse(
      "to",
      params.to.prop,
      "the destination must be a distinct staged seat",
    );
  // The seat the helped person sits on, read where the pelvis already bears.
  const sitting: IAutoMovieVector3 = at(context, {
    type: "site",
    site: "seat",
  });
  if (
    context.entry.base.kind !== "seated" ||
    context.entry.base.seat === undefined ||
    AutoMovieEngineVector3.distance(context.entry.base.seat.at, from.edge) >
      0.01
  )
    refuse(
      "from",
      params.from.point,
      "the helped person must already be seated on the named source seat",
    );
  const soles: readonly IAutoMovieVector3[] = SIDES.map(
    (foot: AutoMovieHumanSide): IAutoMovieVector3 =>
      at(context, { type: "site", site: SOLES[foot] }),
  );
  const feet: readonly IAutoMovieMotionHumanBase.IHold[] = SIDES.map(
    (foot: AutoMovieHumanSide, i: number): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "foot", side: foot },
      target: { type: "surface", under: soles[i]! },
    }),
  );
  // The feet before the second seat keep the entry's stance width.
  const spacing: number =
    AutoMovieEngineVector3.distance(soles[0]!, soles[1]!) / 2;
  const landed: readonly IAutoMovieMotionHumanBase.IHold[] = SIDES.map(
    (foot: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "foot", side: foot },
      target: {
        type: "surface",
        under: at(
          context,
          offset(to.site, {
            x: to.along + (foot === "left" ? spacing : -spacing),
            y: 0,
            z: to.station,
          }),
        ),
      },
    }),
  );
  const source: IAutoMovieMotionHumanBase.IHold = {
    effector: { type: "pelvis" },
    target: offset(from.site, local(from.frame, sitting)),
  };
  const destination: IAutoMovieMotionHumanBase.IHold = {
    effector: { type: "pelvis" },
    target: offset(to.site, { x: to.along, y: 0, z: -to.station }),
  };
  const stood: IAutoMovieMotionHumanBase.IHangStance<TransferInstant>["prefer"] =
    standQuietKey(context.body);
  const sit: IAutoMovieMotionHumanBase.IHangStance<TransferInstant>["prefer"] =
    getUpPoses.POSES.sit;
  const turn: number = to.turn;
  const duration: number = phases.duration;
  // The clasp rides the helped trunk once it is made: held at the front of
  // the body through the stand, the step and pivot and the sit, as the
  // caregiver grasps the resident's hand "palm to palm" with "the front of
  // the gait belt" and they "step/pivot toward the surface" (Quality Care
  // Health Foundation, Restorative Nursing Program Certification Trajectory,
  // Medicine LibreTexts 3.7.3.2 "Assist and Dependent Transfers", public
  // domain). The hand's goal is the clasp fixed in the chest's frame where
  // it lies at the action's start, read live as an attached body rides its
  // link (moveit2 5399d2990c18, moveit_core/robot_state/src/attached_body.cpp),
  // so the clasp moves with the trunk and the helper's grip follows the palm.
  const chest: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    { target: { type: "link", link: "chest" }, seconds: 0 },
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    chest.rotation,
  );
  const clasp: IAutoMovieMotionFrameTargetOffset = {
    type: "offset",
    of: { type: "link", link: "chest" },
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(params.clasp, chest.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(inverse, IDENTITY),
    },
  };
  return {
    phases,
    base: AutoMovieMotionHumanBase.hang(context, {
      phases,
      stances: [
        { at: "clasp", holds: [source, ...feet] },
        { at: "stand", holds: [source, ...feet] },
        { at: "lead", holds: [...feet], prefer: stood },
        { at: "follow", holds: [landed[0]!, feet[1]!], turn, prefer: stood },
        { at: "sit", holds: [...landed], turn, prefer: stood },
        { at: "release", holds: [destination, ...landed], turn, prefer: sit },
        { at: "end", holds: [destination, ...landed], turn, prefer: sit },
      ],
    }),
    parts: [
      {
        ...AutoMovieMotionHumanReach.arm(context, {
          phases,
          side,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side },
                target: clasp,
                track: "live",
              },
              at: "stand",
              until: "release",
            },
          ],
          back: "end",
        }),
        ends: { kind: "seated", seat: to.seat },
      },
      AutoMovieMotionHumanAuthoring.part({
        contacts: [
          {
            part: `${side}Hand`,
            kind: "grip",
            from: phases.at("stand") / duration,
            to: phases.at("release") / duration,
            support: {
              kind: "person",
              subject: params.partner,
              type: "region",
              region: palm,
            },
          },
        ],
      }),
    ],
    yields: ["head"],
  };
}

/*
 * A named seat of the transfer: its site, its frame at the action's start,
 * the station along its front edge and into it, its heading change from the
 * entry, its front edge point and the seat record the seated actions read.
 */
interface ISeat {
  site: IAutoMovieMotionFrameTargetSite;
  frame: IAutoMovieRigidTransform;
  along: number;
  station: number;
  turn: number;
  edge: IAutoMovieVector3;
  seat: IAutoMovieMotionHumanSeated.ISeat;
}

/*
 * Resolve a named seat on the staged prop: a level, bounded seat below 0.4 of
 * the stature, the station `along` its front edge inside its width and a
 * pelvis's depth into it (half the seat's depth, at most a tenth of the
 * stature).
 */
function seated(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
  end: "from" | "to",
): ISeat {
  const ref: IAutoMovieMotionHumanAssistedTransfer.ISeatReference =
    context.params[end];
  const affordances: IAutoMovieAffordance[] = [
    ...(context.prop(ref.prop).prop.affordances ?? []),
  ];
  const found: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean =>
      a.id === ref.point && a.kind === "seat",
  );
  if (
    found === undefined ||
    found.depth === undefined ||
    found.width === undefined
  )
    refuse(end, ref.point, "the staged affordance has no bounded seat");
  const site: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: ref.prop,
    site: ref.point,
  };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    { target: site, seconds: 0 },
  );
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  if (
    up.y < 0.999 ||
    frame.position.y <= 0 ||
    frame.position.y >= context.body.measure.stature * 0.4
  )
    refuse(
      end,
      ref.point,
      "the seat is not level and within the admitted grounded transfer height",
    );
  const along: number = ref.along ?? 0;
  if (Math.abs(along) >= found!.width! / 2)
    refuse(end, along, "the requested seated station lies beyond the edge");
  const placed: IAutoMovieRigidTransform = context
    .prop(ref.prop)
    .frame(context.start);
  const record: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.seat({ affordances }, placed, ref.point);
  const edge: IAutoMovieVector3 = at(
    context,
    offset(site, { x: along, y: 0, z: 0 }),
  );
  const heading: number =
    (Math.atan2(
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, FORWARD).x,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, FORWARD).z,
    ) *
      180) /
    Math.PI;
  return {
    site,
    frame,
    along,
    station: Math.min(found!.depth! / 2, context.body.measure.stature * 0.1),
    turn: ((heading - context.entry.posture.yaw + 540) % 360) - 180,
    edge,
    seat: { ...record, at: edge },
  };
}

/*
 * A frame target's world point at the action's start.
 */
function at(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 }).position;
}

/*
 * A point offset in a site's own frame.
 */
function offset(
  site: IAutoMovieMotionFrameTargetSite,
  position: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> {
  return {
    type: "offset",
    of: site,
    transform: { position, rotation: IDENTITY },
  };
}

/*
 * A world point in a frame, level with its origin.
 */
function local(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const inside: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(point, frame.position),
  );
  return { ...inside, y: 0 };
}

/*
 * Refuse a seat the transfer cannot use.
 */
function refuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a level chair and care seat with named bounded seats, the helped person seated on the first",
  });
}

/*
 * The seconds of each contact phase when `seconds` is absent, as the
 * transfer's contract states.
 */
const PHASE: number = 0.55;

/*
 * The transfer's phases, each opening at its own instant.
 */
const STEPS: readonly Step[] = [
  "settle",
  "clasp",
  "stand",
  "lead",
  "follow",
  "sit",
  "release",
];

/*
 * One phase of the transfer.
 */
type Step =
  | "settle"
  | "clasp"
  | "stand"
  | "lead"
  | "follow"
  | "sit"
  | "release";

/*
 * The events the transfer's instants carry: each stance's name where it is
 * reached.
 */
const EVENTS = {
  clasp: "sourceSupported",
  stand: "clasped",
  lead: "standingTogether",
  follow: "leadingFoot",
  sit: "destinationFeet",
  release: "destinationSupported",
  end: "released",
} as const;

/*
 * The transfer's instants, by phase and by event.
 */
type TransferInstant =
  | Step
  | "start"
  | "end"
  | (typeof EVENTS)[keyof typeof EVENTS];

/*
 * The feet, left first.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * Each foot's sole region.
 */
const SOLES: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>> = {
  left: "soleLeft",
  right: "soleRight",
};

/*
 * The unturned rotation.
 */
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/*
 * A frame's forward axis.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
