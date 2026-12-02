import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTravelCarExit,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { motionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { solveHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { rise } from "../../everyday/internal/rise";
import { seated } from "../../everyday/internal/seated";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanMount } from "./HumanMount";
import { admitCarExitSill } from "./admitCarExitSill";
import { carExitAnkleAt } from "./carExitAnkleAt";
import { verifyCarExitSill } from "./verifyCarExitSill";
import { standingLegs } from "../../compose/locomotion/standingLegs";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameLocal } from "../../posture/internal/humanFrameLocal";

/*
 * Static rear-seat egress via the adjacent, already-open door. Shippen (2012,
 * IJTTE 2:107–117) studied occupants leaving the rear seat through the nearest
 * door and measured lumbar flexion, lateral bending and axial rotation. This
 * provisional staging uses a seated turn and staggered ground placements
 * followed by the existing sit-to-stand law.
 * https://pure.coventry.ac.uk/ws/portalfiles/portal/4013131/shippen2comb.pdf
 */
export namespace HumanTravelCarExit {
  /*
   * Turn and move to the bench edge, pass each foot over the sill, then rise on
   * the exterior floor. Refuses loss of seat support, an opening too narrow or
   * low at seat-off, or a final stance inside. The author supplies the opening
   * clearance, turn timing, landing offset and flexion. The pelvis rocks back
   * about the supported seat socket through the two sill crossings, and the
   * spine completes its duck before the last one.
   */
  export const getOut: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTravelCarExit.IParams> =
    {
      name: "getOut",
      interrupts: {},
      yields: ["leftHand", "rightHand", "leftArm", "rightArm"],
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCarExit.IParams>,
      ): IAutoMovieMotionHumanActionPlan => {
        const { body, entry, params }: typeof context = context;
        const {
          bench,
          through,
          width,
          floor,
          clearance: gap,
          landingDistance,
          duckDegrees,
          turnDuration: turnSeconds,
          stagger,
          liftShare,
        }: typeof params = params;
        if (
          width <= 0 ||
          gap < 0 ||
          bench.depth <= 2 * gap ||
          landingDistance <= 0 ||
          duckDegrees < 0 ||
          turnSeconds <= 0 ||
          stagger < 0 ||
          stagger >= 1 ||
          liftShare <= 0 ||
          liftShare >= 0.5
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "getOut",
            value: params,
            reason:
              "the seated turn requires valid dimensions, flexion and phase controls",
            fix: "use the authored bounds for the bench and turn controls",
          });
        const start: IAutoMovieVector3 = seated.socket(body, entry.posture);
        const local: IAutoMovieVector3 = humanFrameLocal(
          { origin: bench.at, yaw: bench.yaw },
          start,
        );
        const inset: number = body.measure.thighRadius;
        if (
          entry.base.kind !== "seated" ||
          !entry.supports.some(
            (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
              s.kind === "seat",
          ) ||
          Math.abs(local.y) > gap ||
          Math.abs(local.x) > width / 2 ||
          local.z < -bench.depth ||
          local.z > 0
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "base",
            axis: "seat",
            value: entry.base.kind,
            reason: "rear egress starts supported by the given bench",
            fix: "start seated on the rear bench",
          });

        const across: IAutoMovieVector3 = through.across;
        const normal: IAutoMovieVector3 = { x: across.z, y: 0, z: -across.x };
        const out: IAutoMovieVector3 =
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(start, through.at),
            normal,
          ) > 0
            ? AutoMovieEngineVector3.scale(normal, -1)
            : normal;
        function outward(point: IAutoMovieVector3): number {
          return AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, through.at),
            out,
          );
        }
        function along(point: IAutoMovieVector3): number {
          return AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, through.at),
            across,
          );
        }
        const targetYaw: number = (Math.atan2(out.x, out.z) * 180) / Math.PI;
        const delta: number = targetYaw - entry.posture.yaw;
        const turn: number = delta - 360 * Math.round(delta / 360);
        const yaw: number = entry.posture.yaw + turn;
        const clearance: number = body.measure.chestBreadth + 2 * gap;
        if (through.width < clearance || width <= 2 * inset)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "aperture",
            value: through.width,
            feasible: {
              kind: "range",
              unit: "m",
              minimum: clearance,
              maximum: null,
            },
            reason: "the door and the bench must accommodate the seated turn",
            fix: "use a wider door or bench",
          });

        // Set the seat socket along the door centerline as far as the cushion permits.
        const frame: IGetOutFrame = {
          origin: bench.at,
          yaw: bench.yaw,
        };
        const opening: IAutoMovieVector3 = humanFrameLocal(frame, through.at);
        const edge: IAutoMovieVector3 = humanFramePoint(frame, {
          x: Math.sign(opening.x) * (width / 2 - inset),
          y: 0,
          z: Math.max(-bench.depth + gap, Math.min(-gap, opening.z)),
        });
        const needed: number = clearance + 2 * Math.abs(along(edge));
        if (needed > through.width)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "aperture",
            value: through.width,
            feasible: {
              kind: "range",
              unit: "m",
              minimum: needed,
              maximum: null,
            },
            reason:
              "the supported seat position does not align with the usable opening",
            fix: "use a wider adjacent opening",
          });

        const ankleY: number = floor + body.measure.ankleHeight;
        const stance: IAutoMovieVector3 = {
          ...AutoMovieEngineVector3.add(
            edge,
            AutoMovieEngineVector3.scale(out, -outward(edge) + landingDistance),
          ),
          y: ankleY,
        };
        function level(side: AutoMovieHumanSide): IAutoMovieVector3 {
          return humanFramePoint(
            { origin: stance, yaw },
            {
              x: body.rest[
                side === "left"
                  ? AutoMovieEngineBoneIndex.leftFoot
                  : AutoMovieEngineBoneIndex.rightFoot
              ]!.x,
              y: 0,
              z: 0,
            },
          );
        }
        const ankles: Ankles = { left: level("left"), right: level("right") };
        const support: IAutoMovieMotionHumanContactWindow.ISupport =
          entry.supports.find(
            (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
              s.kind === "seat",
          )!.support;
        const poseAtEdge: IAutoMovieMotionHumanPosture = {
          ...entry.posture,
          root: seated.root(body, edge, {
            yaw,
            pitch: entry.posture.pitch,
            roll: entry.posture.roll,
          }),
          yaw,
          limbs: {},
        };
        poseAtEdge.limbs = standingLegs(body, poseAtEdge.root, yaw, ankles);
        function planted(side: AutoMovieHumanSide): Feet["left"] {
          return {
            ...entry.feet[side],
            ankle: ankles[side],
            rotation: (side === "left"
              ? poseAtEdge.limbs.leftLeg
              : poseAtEdge.limbs.rightLeg)!.rotation!,
            planted: true,
          };
        }
        const { from: _previous, ...atBench }: IAutoMovieMotionHumanEntryState =
          entry;
        const up: IAutoMovieMotionHumanActionPlan = rise.plan({
          ...context,
          params: {},
          entry: {
            ...atBench,
            posture: poseAtEdge,
            pose: resolveHumanPosture(body, poseAtEdge).pose,
            feet: { left: planted("left"), right: planted("right") },
            supports: [
              { part: "seat", kind: "seat", support },
              { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
              { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
            ],
          },
        });

        // Rise can flatten a displayed foot around its sole contact. Land on
        // its resulting stance so that transfer does not refit a planted foot.
        const riseEntry: IAutoMovieMotionHumanPosture = up.posture(0);

        // The outward knee leads and the second foot lands just before the rise.
        const lead: AutoMovieHumanSide = turn > 0 ? "left" : "right";
        const timing: Record<AutoMovieHumanSide, readonly [number, number]> = {
          left: lead === "left" ? [0, 1 - stagger] : [stagger, 1],
          right: lead === "right" ? [0, 1 - stagger] : [stagger, 1],
        };
        const prepare: number = turnSeconds * (context.tempo ?? 1);
        const duration: number = prepare + up.end;
        const starts: Record<AutoMovieHumanSide, HumanMount.IFoot> = {
          left: HumanMount.held(entry, "left"),
          right: HumanMount.held(entry, "right"),
        };
        const sill: Ankles = admitCarExitSill({
          starts,
          landing: riseEntry,
          through,
          gap,
          outward,
          along,
        });

        const seatOff: number =
          up.events.find(
            (e: IAutoMovieMotionEvent): boolean => e.name === "seatOff",
          )!.ratio * up.end;
        function ducked(
          p: IAutoMovieMotionHumanPosture,
          amount: number,
        ): IAutoMovieMotionHumanPosture {
          const spine: readonly [number, number, number] = p.joints.spine ?? [
            0, 0, 0,
          ];
          return {
            ...p,
            joints: {
              ...p.joints,
              spine: [spine[0] + amount, spine[1], spine[2]],
            },
          };
        }
        // Keep the seat socket on its sliding trajectory while the pelvis rocks
        // back into the seated lean to open the hips for the raised ankles.
        const firstSill: number = (1 - stagger) / 2;
        const lastSill: number = (1 + stagger) / 2;
        const leaned: number = Math.min(
          entry.posture.pitch,
          sitPlace.BACKS.lean.pitch,
        );
        // Each foot's fixed place in the exit: its window, its start, its landing and its rest.
        const feet: IExitFoot[] = (["left", "right"] as const).map(
          (side: AutoMovieHumanSide): IExitFoot => {
            const left: boolean = side === "left";
            const [from, to]: readonly [number, number] = timing[side];
            return {
              left,
              from,
              to,
              initial: starts[side],
              landed: (left ? riseEntry.limbs.leftLeg : riseEntry.limbs.rightLeg)!,
              contact: (left
                ? entry.posture.limbs.leftLeg
                : entry.posture.limbs.rightLeg
              )?.contact,
              rotation: entry.feet[side].rotation,
              planted: entry.feet[side].planted,
              sill: sill[side],
            };
          },
        );
        const ankleLevel: number =
          through.at.y + body.measure.ankleHeight + gap;
        const posture = (t: number): IAutoMovieMotionHumanPosture => {
          if (t <= 0) return entry.posture;
          if (t >= prepare) {
            const elapsed: number = Math.min(up.end, t - prepare);
            const held: number =
              1 - motionIntervalProgress(seatOff, up.end, elapsed);
            return ducked(up.posture(elapsed), duckDegrees * held);
          }
          const u: number = t / prepare;
          const share: number =
            AutoMovieEngineMotionSampling.minimumJerkShare(u);
          const heading: number = entry.posture.yaw + turn * share;
          const rock: number =
            AutoMovieEngineMotionSampling.minimumJerkShare(u / firstSill) *
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (1 - u) / (1 - lastSill),
            );
          const pitch: number =
            entry.posture.pitch + (leaned - entry.posture.pitch) * rock;
          const root: IAutoMovieVector3 = seated.root(
            body,
            AutoMovieEngineVector3.lerp(start, edge, share),
            {
              yaw: heading,
              pitch,
              roll: entry.posture.roll,
            },
          );
          const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
          for (const foot of feet) {
            const { left, from, to, initial, landed } = foot;
            const phase: number = Math.min(
              1,
              Math.max(0, (u - from) / (to - from)),
            );
            let goal: IAutoMovieHumanLimbGoal;
            if (u >= to) goal = landed;
            else if (u <= from && foot.planted)
              goal = {
                point: initial.ankle,
                bend: initial.bend,
                rotation: foot.rotation,
                planted: true,
                ...(foot.contact === undefined
                  ? {}
                  : { contact: foot.contact }),
              };
            else {
              const flight: number =
                AutoMovieEngineMotionSampling.minimumJerkShare(phase);
              goal = {
                point: carExitAnkleAt(
                  initial.ankle,
                  foot.sill,
                  landed.point,
                  ankleLevel,
                  phase,
                  liftShare,
                ),
                bend: AutoMovieEngineVector3.lerp(
                  initial.bend,
                  landed.bend,
                  flight,
                ),
                rotation: AutoMovieEngineQuaternion.slerp(
                  foot.rotation,
                  landed.rotation!,
                  flight,
                ),
                planted: false,
              };
            }
            if (left) limbs.leftLeg = goal;
            else limbs.rightLeg = goal;
          }
          return ducked(
            { ...entry.posture, root, yaw: heading, pitch, limbs },
            duckDegrees *
              AutoMovieEngineMotionSampling.minimumJerkShare(u / lastSill),
          );
        };

        verifyCarExitSill(
          context,
          posture,
          prepare,
          (["left", "right"] as const).flatMap(
            (side: AutoMovieHumanSide): number[] => {
              const [from, to]: readonly [number, number] = timing[side];
              return [0, liftShare, 0.5, 1 - liftShare, 1].map(
                (phase: number): number =>
                  prepare * (from + (to - from) * phase),
              );
            },
          ),
        );

        // The transfer puts the crown near the header while the hips leave the bench.
        const crown: IAutoMovieVector3 = solveHumanTrunkRegion({
          body,
          posture: posture(prepare + seatOff),
          region: "crown",
        }).point;
        const excess: number = crown.y - (through.at.y + through.height);
        if (Math.abs(outward(crown)) <= body.measure.thighRadius && excess > 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "aperture",
            value: through.height,
            feasible: {
              kind: "range",
              unit: "m",
              minimum: through.height + excess,
              maximum: null,
            },
            reason: "the crown is above the header at seat-off",
            fix: "author more flexion or use a higher rear opening",
          });
        const end: IAutoMovieMotionHumanPosture = posture(duration);
        const exterior: number = Math.min(
          outward(end.root),
          outward(end.limbs.leftLeg!.point),
          outward(end.limbs.rightLeg!.point),
        );
        if (exterior <= 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "base",
            axis: "aperture",
            value: exterior,
            reason: "the standing balance point remains inside the door",
            fix: "use a bench nearer the opening or an exit with a freer exterior stance",
          });

        function share(p: number): number {
          return (prepare + p * up.end) / duration;
        }
        const contacts: IAutoMovieMotionHumanContactWindow[] = up.contacts.map(
          (
            c: IAutoMovieMotionHumanContactWindow,
          ): IAutoMovieMotionHumanContactWindow => ({
            ...c,
            start: c.part === "seat" ? 0 : share(c.start),
            end: share(c.end),
          }),
        );
        for (const side of ["left", "right"] as const) {
          const [from, to]: readonly [number, number] = timing[side];
          const part: GetOutPart = `${side}Foot`;
          if (from > 0 && entry.feet[side].planted)
            contacts.push({
              part,
              kind: "plant",
              start: 0,
              end: (from * prepare) / duration,
              support: HumanSupportFrame.contact(context, part),
            });
          const landing: IAutoMovieMotionHumanContactWindow | undefined =
            contacts.find(
              (c: IAutoMovieMotionHumanContactWindow): boolean =>
                c.part === part && c.start === share(0),
            );
          if (landing !== undefined) landing.start = (to * prepare) / duration;
        }
        const events: IAutoMovieMotionEvent[] = up.events.map(
          (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
            ...e,
            ratio: share(e.ratio),
          }),
        );
        function cross(side: AutoMovieHumanSide): number {
          return (
            (((timing[side][0] + timing[side][1]) / 2) * prepare) / duration
          );
        }
        events.unshift(
          { name: "leadSill", ratio: cross(lead) },
          {
            name: "trailSill",
            ratio: cross(lead === "left" ? "right" : "left"),
          },
          { name: "feetOutside", ratio: prepare / duration },
        );
        return { end: duration, events, contacts, base: up.base, posture };
      },
    };
}

/*
 * A foot's fixed place in the exit: whether it is the left, its window of the
 * turn, its start, its landing and its sill.
 */
interface IExitFoot {
  left: boolean;
  from: number;
  to: number;
  initial: HumanMount.IFoot;
  landed: IAutoMovieHumanLimbGoal;
  contact: IAutoMovieVector3 | undefined;
  rotation: IAutoMovieQuaternion;
  planted: boolean;
  sill: IAutoMovieVector3;
}

/*
 * A quiet placement of both feet.
 */
type Feet = IAutoMovieMotionHumanEntryState["feet"];

/*
 * The two ankle goal points used by the shared standing stance.
 */
type Ankles = Record<AutoMovieHumanSide, IAutoMovieVector3>;
/*
 * The alternatives of `GetOutPart`'s site.
 */
type GetOutPart = "leftFoot" | "rightFoot";

/*
 * The record of `IGetOutFrame`'s site.
 */
type IGetOutFrame = { origin: IAutoMovieVector3; yaw: number };
