import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmJointTrajectoryReader } from "../../compose/internal/HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryCarrier } from "../../compose/internal/IHumanArmJointTrajectoryCarrier";
import type { IHumanArmJointTrajectoryInput } from "../../compose/internal/IHumanArmJointTrajectoryInput";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanArmJointTrajectoryCarrier } from "../../compose/internal/prepareHumanArmJointTrajectoryCarrier";
import { prepareHumanTrunkPoseTip } from "../../compose/internal/prepareHumanTrunkPoseTip";
import { prepareHumanTrunkPoseTurned } from "../../compose/internal/prepareHumanTrunkPoseTurned";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { HumanForceTrunk } from "../../grappling/internal/HumanForceTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../posture/internal/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactSite } from "../../posture/internal/IHumanMaterialContactSite";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import {
  prepareHumanMaterialContact,
} from "../../posture/internal/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPosture } from "../../posture/internal/prepareHumanMaterialContactPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * Arm wrestling, one role of it: the elbow planted on a table's top, the hand
 * clasped with the partner's above it, the struggle and the pin.
 *
 * Both roles read one geometry from the table's point and the two bodies, so
 * neither waits on the other. The clasp stands over the table's point at 0.85
 * of the shorter forearm (provisional), the two wrists `GAP` apart across the
 * table; each elbow lies on the table's top where its own forearm reaches its
 * wrist from, toward its own side. The trunk leans from the hips until the
 * shoulder is an upper arm from the elbow, so the elbow, which is no hand
 * surface, is put where it must be by the arm's own lengths: the hand's goal is
 * the wrist and the elbow's hint is its place on the table. A table too low or
 * too far for the lean to close is refused.
 *
 * The forearms turn about the line through the two elbows: upright from `set`,
 * swaying `SWAY` degrees through the struggle from `go`, then down to the pin's
 * angle (`PIN` degrees when none is asked) toward the winner's left by `pin`,
 * and back up to leave from `relax`. An angle past what the arm holds with its
 * elbow in place (the fitted elbow within `HELD` of its place, as far as
 * upright) is refused with the angle it holds. The winner's trunk holds its
 * lean; the loser's bends toward the pin as the pin comes, by the force
 * exchanged (`HumanForceTrunk`): its shoulder resists at its eccentric
 * internal-rotation peak per body mass (Tasiopoulos et al. 2018, provisional
 * beyond men at 60 degrees a second) and its trunk holds that torque at the
 * side-bending share its stiffness gives (Watt, Callaway and Williams 2022),
 * but no further than keeps its elbow on the pad, which the sport's rules hold
 * down throughout (World Armwrestling Federation rules: lifting the elbow off
 * the pad is a foul): the shoulder stays an upper arm, within `HELD`, from the
 * elbow's place. The author declares the winner (outcome-first rule).
 *
 * First pass: the elbow's bearing on the table is not declared as a contact
 * window, the fingers are left as they were and do not clasp, and the free hand
 * hangs.
 */
export namespace armWrestle {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "armWrestle";

  /*
   * Cancel table: a contest is left once the hands part.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * How far apart the two clasped wrists stand across the table, metres
   * (provisional: about a hand's breadth).
   */
  export const GAP: number = 0.08;

  /*
   * How far the forearms sway through the struggle, degrees either way
   * (provisional).
   */
  export const SWAY: number = 8;

  /*
   * How far from upright the forearms end at the pin when none is asked,
   * degrees (provisional: the back of the loser's hand a hand's breadth off the
   * table).
   */
  export const PIN: number = 70;

  /*
   * How much further from its place on the table's top than with the forearm
   * upright the displayed elbow may lie for a pin's angle to count as held,
   * metres (the campaign's contact bound).
   */
  export const HELD: number = 0.015;

  /*
   * Plan one role of an arm wrestle.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the struggle's length is negative, no lean from
   * the hips puts the shoulder an upper arm from the elbow's place on the
   * table, or the pin's angle lies outside 0 to 90 degrees or past what this
   * arm holds with its elbow in place.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanArmWrestle.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanArmWrestle.IParams = context.params;
    const body = context.body;
    const struggle: number = p.duration ?? 3;
    AutoMovieMotionHumanRefusal.Bound.least("seconds", struggle, 0, "s");
    const side: AutoMovieHumanSide = "right";
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const other: IAutoMovieMotionHumanPerformerReader = context.performer(
      p.partner,
    );
    const partner: IAutoMovieMotionHumanActionContext["body"] = other.body;
    const requested: readonly AutoMovieHumanoidBone[] = ["rightHand"];
    const shoulderBones: readonly AutoMovieHumanoidBone[] = ["rightUpperArm"];
    const elbowBones: readonly AutoMovieHumanoidBone[] = ["rightLowerArm"];
    // The arm's joints' places in the bones, and its limb's key, read once.
    const upperIndex: number = AutoMovieEngineBoneIndex.rightUpperArm;
    const lowerIndex: number = AutoMovieEngineBoneIndex.rightLowerArm;
    const handIndex: number = AutoMovieEngineBoneIndex.rightHand;

    // The arm's two lengths are this body's own, between its rest joints: the
    // elbow falls on its place only on the circle those lengths allow.
    function span(of: typeof body, from: number, to: number): number {
      return AutoMovieEngineVector3.distance(of.rest[to]!, of.rest[from]!);
    }
    const upperArm: number = span(body, upperIndex, lowerIndex);
    const forearm: number = span(body, lowerIndex, handIndex);

    // The shared geometry: `own` is the level unit from the table's point
    // toward this performer, `left` the winner's left, where the hands go.
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const own: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: entry.root.x - p.table.x,
      y: 0,
      z: entry.root.z - p.table.z,
    });
    const left: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.cross(up, own),
      p.wins ? -1 : 1,
    );
    const height: number =
      0.85 * Math.min(forearm, span(partner, lowerIndex, handIndex));
    const reach: number = Math.sqrt(forearm ** 2 - height ** 2);
    const nominal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      p.table,
      AutoMovieEngineVector3.scale(own, GAP / 2 + reach),
    );
    const pad: IHumanMaterialContactSite | undefined =
      p.pad === undefined
        ? undefined
        : prepareHumanMaterialContact(
            context.prop(p.pad.prop),
            p.pad.point,
          )(context.offset);
    if (p.pad !== undefined && pad === undefined) throw padRefusal(p.pad.point);
    const face: ReturnType<IHumanMaterialContactSite["at"]> | undefined =
      pad?.at(context.offset);
    if (
      face !== undefined &&
      AutoMovieEngineQuaternion.rotateVectorY(
        face.frame.rotation,
        HUMAN_MATERIAL_CONTACT_NORMAL,
      ) <
        1 - 1e-12
    )
      throw padRefusal(p.pad?.point);
    const elbow: IAutoMovieVector3 =
      face === undefined
        ? nominal
        : {
            ...nominal,
            y:
              face.frame.position.y + body.measure.forearmRadius,
          };

    // The wrist with the forearm turned by an angle about the elbows' line.
    const hanging: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      nominal,
      AutoMovieEngineVector3.scale(own, -reach),
    );
    function wrist(degrees: number): IAutoMovieVector3 {
      const angle: number = (degrees * Math.PI) / 180;
      return AutoMovieEngineVector3.add(
        hanging,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(up, height * Math.cos(angle)),
          AutoMovieEngineVector3.scale(left, height * Math.sin(angle)),
        ),
      );
    }

    // The lean that puts the shoulder an upper arm from the elbow.
    const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
      prepareHumanTrunkPoseTip(body);
    function leaned(
      pitch: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      return tip(posture, pitch, 0);
    }

    // A posture with the arm asked onto the wrist's place at a turn, the
    // elbow hinted onto the table. No hand rotation is asked: the fit gives
    // up the hinted plane before the hand's turn when the forearm's range
    // cannot give both (`resolveHumanPosture`: it searches bend planes when
    // the hinted one misses), and the elbow on the table is the contact the
    // contest is about, so the hand turns as the arm leaves it.
    function armed(
      posture: IAutoMovieMotionHumanPosture,
      degrees: number,
    ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          rightArm: { point: wrist(degrees), bend: elbow },
        },
      };
    }
    const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
      prepareResolveHumanTrunk(body, shoulderBones);
    function short(pitch: number): number {
      return (
        AutoMovieEngineVector3.distance(
          trunk(leaned(pitch, entry))[upperIndex]!.worldPosition,
          elbow,
        ) - upperArm
      );
    }
    // The lean is searched from 20 degrees back to 70 forward of upright
    // (provisional: a standing trunk's working range over a table), and
    // bisected 24 times, to 90 / 2^24 of a degree.
    const low: number = -20;
    const high: number = 70;
    const below: number = short(low);
    const above: number = short(high);
    if (below * above > 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "table",
        value: `${(above * 1000).toFixed(0)} mm`,
        feasible: {
          kind: "alternatives",
          values: [
            "a table nearer the shoulder's height",
            "a seat at the table",
          ],
        },
        reason: `No lean from the hips puts the shoulder an upper arm from the elbow's place on the table: it stays ${(below * 1000).toFixed(0)} mm off leaning 20 degrees back and ${(above * 1000).toFixed(0)} mm off leaning 70 degrees forward`,
        fix: "sit the performer at the table, or give a table point nearer the shoulder",
      });
    const lean: number = AutoMovieEngineMath.bracketedBisection(
      (pitch: number): boolean => below * short(pitch) > 0,
      low,
      high,
      (high - low) / 2 ** 24,
    );

    // The body at a turn: leant, the arm on its goal.
    function set(
      posture: IAutoMovieMotionHumanPosture,
      degrees: number,
      envelope: number,
    ): IAutoMovieMotionHumanPosture {
      return armed(leaned(lean * envelope, posture), degrees);
    }
    // The pin stops at this arm's own range: past it the arm leaves the
    // elbow's place for its other solution, which only a force would do. The
    // place is read whole, its height and its position on the top: an arm
    // that slides its elbow along the top has left it too.
    const asked: number = p.pin ?? PIN;
    AutoMovieMotionHumanRefusal.Bound.within("pin", asked, 0, 90);
    const elbows: IHumanPoseBones = preparePoseBones(body, elbowBones);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    function fitPin(degrees: number): IAutoMoviePose {
      return resolve(set(entry, degrees, 1)).pose;
    }
    function off(pose: IAutoMoviePose): number {
      return AutoMovieEngineVector3.distance(
        elbows(pose)[lowerIndex]!.worldPosition,
        elbow,
      );
    }
    const rest: IAutoMoviePose = fitPin(0);
    const upright: number = off(rest);
    const pinnedPose: IAutoMoviePose = asked === 0 ? rest : fitPin(asked);
    const pinGap: number = asked === 0 ? upright : off(pinnedPose);
    if (pinGap > upright + HELD) {
      const shoulderBonesOf: IHumanPoseBones = preparePoseBones(
        body,
        shoulderBones,
      );
      // What the fit made of the arm, for the refusal: the displayed
      // shoulder's distance to the elbow's place and the upper arm's
      // clinical angles, upright and at the asked angle.
      function read(degrees: number, pose: IAutoMoviePose): string {
        const shoulder: IAutoMovieVector3 =
          shoulderBonesOf(pose)[upperIndex]!.worldPosition;
        const joint = pose.joints.find(
          (j): boolean => j.bone === "rightUpperArm",
        );
        const at: IAutoMovieVector3 = wrist(degrees);
        function v(q: IAutoMovieVector3): string {
          return `(${q.x.toFixed(4)}, ${q.y.toFixed(4)}, ${q.z.toFixed(4)})`;
        }
        return `at ${degrees} degrees the wrist is asked at ${v(at)}, turned about the elbows' line through ${v(elbow)} along ${v(own)}, the elbow hinted at ${v(elbow)}, and the shoulder lies ${(AutoMovieEngineVector3.distance(shoulder, elbow) * 1000).toFixed(0)} mm from the elbow's place (the upper arm is ${(upperArm * 1000).toFixed(0)} mm) and the upper arm stands at flexion ${joint?.flexion?.toFixed(0) ?? "unread"}, abduction ${joint?.abduction?.toFixed(0) ?? "unread"}, twist ${joint?.twist?.toFixed(0) ?? "unread"} degrees`;
      }
      let most: number = 0;
      for (let degrees: number = 5; degrees < asked; degrees += 5)
        if (off(fitPin(degrees)) <= upright + HELD) most = degrees;
        else break;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "pin",
        value: asked,
        feasible: { kind: "range", minimum: 0, maximum: most, unit: "degrees" },
        reason: `With the forearm ${asked} degrees from upright the elbow leaves its place on the table's top by ${(pinGap * 1000).toFixed(0)} mm, against ${(upright * 1000).toFixed(0)} mm upright: the arm holds the place up to ${most} degrees (${read(0, rest)}; ${read(asked, pinnedPose)})`,
        fix: "ask a pin within that angle for both roles; an arm forced past its range is not this law's",
      });
    }

    // The clock: reach and set, go, the struggle, the pin, its hold, leave.
    const from: IAutoMovieVector3 =
      preparePoseBones(body, requested)(context.entry.pose)[handIndex]!
        .worldPosition;
    // Both roles set together: the longer of the two hands' transports, the
    // partner's hand read where it is as this role starts.
    const theirs: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        p.table,
        AutoMovieEngineVector3.scale(own, -GAP / 2),
      ),
      AutoMovieEngineVector3.scale(up, height),
    );
    const arrive: number = Math.max(
      humanTimingTransport(
        AutoMovieEngineVector3.distance(wrist(0), from),
      ),
      humanTimingTransport(
        AutoMovieEngineVector3.distance(
          theirs,
          other.prepareBones(requested)(context.offset)[handIndex]!
            .worldPosition,
        ),
      ),
    );
    const go: number = arrive + 0.3;
    const turn: number = go + struggle;
    const pin: number = turn + 0.4;
    const relax: number = pin + 0.5;
    const duration: number = relax + arrive;
    const base: IAutoMovieMotionHumanActionPlan =
      humanBaseUnder(context, duration);
    const begin: IAutoMovieMotionHumanArmAngles.IAngles =
      prepareHumanArmAnglesAngles(side)(context.entry.pose);

    // The loser's trunk at the pin: its shoulder's resisting torque, at its
    // eccentric peak per body mass, held by the trunk's side-bending
    // stiffness; the pin goes toward the winner's left, the loser's own
    // arm side.
    const resisted: number = p.wins
      ? 0
      : HumanForceTrunk.prepareShare(HumanForceTrunk.prepareRange(body)(side))(
          HumanForceTrunk.ROTATION * body.massModel.mass,
        );
    // The elbow stays on the pad throughout (World Armwrestling Federation
    // rules: an elbow lifted off the pad is a foul), so the trunk bends no
    // further than keeps the shoulder an upper arm, within `HELD`, from the
    // elbow's place at the pin: the share of the resisted bend the planted
    // elbow allows, bisected on the shoulder's distance alone.
    const turned: ReturnType<typeof prepareHumanTrunkPoseTurned> =
      prepareHumanTrunkPoseTurned(body, side);
    function lifts(weight: number): boolean {
      return (
        Math.abs(
          AutoMovieEngineVector3.distance(
            trunk(turned(set(entry, asked, 1), resisted * weight))[upperIndex]!
              .worldPosition,
            elbow,
          ) - upperArm,
        ) > HELD
      );
    }
    const bend: number =
      resisted > 0 && lifts(1)
        ? resisted *
          AutoMovieEngineMath.bracketedBisection(
            (share: number): boolean => !lifts(share),
            0,
            1,
            2 ** -24,
          )
        : resisted;
    // The carry, solved at knots from the plan's own posture once the
    // performance is prepared.
    const carrier: IHumanArmJointTrajectoryCarrier =
      prepareHumanArmJointTrajectoryCarrier(body);
    // The struggle's sway at its end, where the pin takes over.
    const swayed: number = SWAY * Math.sin((2 * Math.PI * struggle) / 1.5);
    const pinning: number = pin - turn;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const sides: readonly AutoMovieHumanSide[] = [side];
    const held: IHumanArmJointTrajectoryInput["held"] = { right: begin };
    function prepareInput(
      readBase: IAutoMovieMotionHumanActionPlan.Read,
    ): (...args: Parameters<IAutoMovieMotionHumanActionPlan.Read>) => IHumanArmJointTrajectoryInput {
      return (t, projection, evaluation) => {
        const envelope: number =
          t < arrive
            ? share(t / arrive)
            : t < relax
              ? 1
              : 1 - share((t - relax) / arrive);
        const pinned: number =
          t < turn ? 0 : t < pin ? share((t - turn) / pinning) : 1;
        const degrees: number =
          t < go
            ? 0
            : t < turn
              ? SWAY * Math.sin((2 * Math.PI * (t - go)) / 1.5)
              : t < pin
                ? swayed + (asked - swayed) * pinned
                : asked;
        const posed: IAutoMovieMotionHumanPosture = set(
          readBase(t, projection, evaluation),
          degrees,
          envelope,
        );
        return {
          posture: bend > 0 ? turned(posed, bend * pinned * envelope) : posed,
          sides,
          held,
          weight: envelope,
        };
      };
    }
    function preparePosture(
      input: ReturnType<typeof prepareInput>,
      carried?: HumanArmJointTrajectoryReader,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) => {
        const clamped: number = Math.min(duration, Math.max(0, t));
        const one: IHumanArmJointTrajectoryInput = input(
          clamped,
          projection,
          evaluation,
        );
        return carried === undefined
          ? carrier.carry(one)
          : carried(clamped, one.posture, one.weight);
      };
    }
    const posture: IAutoMovieMotionHumanActionPlan["posture"] =
      preparePosture(prepareInput(base.posture));
    // The elbow's bearing on the pad, checked on the prepared branches of the
    // posture, and its contact window.
    const bears: IAutoMovieMotionHumanContactWindow | undefined =
      pad === undefined
        ? undefined
        : ((): IAutoMovieMotionHumanContactWindow => {
            const site: IHumanMaterialContactSite = pad;
            const measure: ReturnType<typeof prepareHumanMaterialContactPosture> =
              prepareHumanMaterialContactPosture(body, site, elbowBones);
            function bearing(
              t: number,
            ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
              return measure(posture(t), site.at(context.offset + t).frame);
            }
            const material:
              | IAutoMovieMotionHumanContactWindow.IMaterial
              | undefined = bearing(arrive);
            if (material === undefined || Math.abs(material.clearance) > HELD)
              throw padRefusal(p.pad?.point);
            const check: number[] = [go, turn, pin, relax];
            // The struggle's sine reversals and zeroes are its prepared
            // branches.
            for (let time: number = go + 1.5 / 4; time < turn; time += 1.5 / 4)
              check.push(time);
            for (const time of check) {
              const candidate:
                | IAutoMovieMotionHumanContactWindow.IMaterial
                | undefined = bearing(time);
              if (
                candidate === undefined ||
                Math.abs(candidate.clearance) > HELD ||
                AutoMovieEngineVector3.distance(
                  material.point,
                  candidate.point,
                ) > HELD
              )
                throw padRefusal(p.pad?.point);
            }
            return {
              part: "rightLowerArm",
              kind: "bear",
              region: "elbowRight",
              start: arrive / duration,
              end: relax / duration,
              support: site.support,
              material,
            };
          })();
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events: [
        { name: "set", time: arrive },
        { name: "go", time: go },
        { name: "pin", time: pin },
        { name: "relax", time: relax },
      ],
      contacts: bears === undefined ? base.contacts : [...base.contacts, bears],
      hands: [side],
      posture,
      prepare: (): IAutoMovieMotionHumanActionPlan => {
        const prepared: IAutoMovieMotionHumanActionPlan = base.prepare?.() ?? base;
        const input: ReturnType<typeof prepareInput> = prepareInput(prepared.posture);
        // The envelope's two ramps, the stretches the arm is carried on.
        const carried: HumanArmJointTrajectoryReader = carrier.prepare(
          [
            [0, arrive],
            [relax, Math.min(duration, relax + arrive)],
          ],
          input,
          preparePosture(input),
        );
        const { prepare: _prepare, ...placed } = plan;
        return {
          ...placed,
          contacts: bears === undefined ? prepared.contacts : [...prepared.contacts, bears],
          posture: preparePosture(input, carried),
        };
      },
    };
    return plan;
  }
}

/*
 * A proposed pad cannot bear the displayed elbow through the contest.
 */
function padRefusal(point: string | undefined): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "pad",
    value: point,
    reason: "the elbow cannot hold contact on the named pad",
    fix: "place the pad under the displayed elbow or choose a reachable pin",
  });
}
