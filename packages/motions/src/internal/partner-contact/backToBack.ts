import { BACK_TO_BACK_BACK } from "./BACK_TO_BACK_BACK";
import { BACK_TO_BACK_NEAR } from "./BACK_TO_BACK_NEAR";
import { prepareHumanTouchClockPhrase } from "../touch-contact/prepareHumanTouchClockPhrase";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBackToBack,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMaterialContactPair } from "../../posture/internal/prepareHumanMaterialContactPair";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { backToBackTogether } from "./backToBackTogether";
import { prepareBackToBackLoad } from "./prepareBackToBackLoad";
import { prepareKissBody } from "../kiss/prepareKissBody";

/**
 * Lean back against a seated partner's back. Each of the two reads its own and
 * the other's upper back on the displayed bodies at the start and leans its
 * trunk back from the hips over the seat (the kiss's lean, `kissBody`, seated)
 * by the least pitch that moves its own upper back (by the lean model's change
 * from upright) to half a skin contact short of the upright plane halfway
 * between the two across the floor, each back at its own height, so the two
 * backs rest a skin contact apart and neither presses into the other; the neck
 * flexes by the lean so the head stays upright and does not pass that plane
 * first. The trunk's weight leans onto the partner: the window's load is the
 * trunk's share of the body's mass times the tangent of the lean (moments about
 * the hips with the contact taken at the trunk's mass centre, provisional). A
 * standing performer, or a meeting point beyond `BACK`, is refused. Given the
 * partner's own lean (`with`), the two must lean and sit up together within a
 * frame: one that sits up or leaves while the other still leans is refused,
 * naming who would be left leaning on nothing.
 */
export const backToBack: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBackToBack> =
  {
    name: "backToBack",
    interrupts: {},
    plan: planBackToBack,
  };

/*
 * Lean back against a seated partner's back. Each of the two reads its own and
 * the other's upper back on the displayed bodies at the start and leans its
 * trunk back from the hips over the seat (the kiss's lean, `kissBody`, seated)
 * by the least pitch that moves its own upper back (by the lean model's change
 * from upright) to half a skin contact short of the upright plane halfway
 * between the two across the floor, each back at its own height, so the two
 * backs rest a skin contact apart and neither presses into the other; the neck
 * flexes by the lean so the head stays upright and does not pass that plane
 * first. The trunk's weight leans onto the partner: the window's load is the
 * trunk's share of the body's mass times the tangent of the lean (moments about
 * the hips with the contact taken at the trunk's mass centre, provisional). A
 * standing performer, or a meeting point beyond `BACK`, is refused. Given the
 * partner's own lean (`with`), the two must lean and sit up together within a
 * frame: one that sits up or leaves while the other still leans is refused,
 * naming who would be left leaning on nothing.
 */
function planBackToBack(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBackToBack>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanBackToBack = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  AutoMovieMotionHumanRefusal.Bound.above("hold", p.hold, 0, "s");
  if (p.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "partner",
      value: p.partner,
      reason: "a performer leans on another performer's back",
      fix: "name another performer as the partner",
    });
  if (
    !context.entry.supports.some(
      (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        s.kind === "seat",
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["seated"] },
      reason: "two people lean back to back from sitting",
      fix: "sit down back to back first",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: {
      ankle: context.entry.feet.left.ankle,
      rotation: context.entry.feet.left.rotation,
    },
    right: {
      ankle: context.entry.feet.right.ankle,
      rotation: context.entry.feet.right.rotation,
    },
  };
  const lean = prepareKissBody(body, stance, true);
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const ownBone: AutoMovieHumanoidBone = body.surfaces.regions.upperBack.bone;
  const otherBone: AutoMovieHumanoidBone = partner.body.surfaces.regions.upperBack.bone;
  const partnerBones = partner.prepareBones([otherBone]);
  const bones: IAutoMovieResolvedBones = partnerBones(context.offset);
  const otherBack = StrikingBody.prepareRegion(partner.body, "upperBack");
  const theirs: IAutoMovieVector3 = otherBack(bones).point;
  // Both backs on the displayed bodies at the start, the same reading for
  // both; the lean's own model gives only how far the back moves.
  const trunk = prepareHumanTrunkRegion({
    body,
    region: "upperBack",
  });
  const upright: IAutoMovieVector3 = trunk(entry).point;
  const ownBack = StrikingBody.prepareRegion(body, "upperBack");
  const mine: IAutoMovieVector3 = ownBack(
    context.performer(context.subject).prepareBones([ownBone])(context.offset),
  ).point;
  // The backs meet on the upright plane halfway between them across the
  // floor: each back stays at its own height (two bodies of unequal
  // stature carry their upper backs at unequal heights), so only the
  // horizontal reach toward the partner counts, never the height
  // between the two backs, which no lean closes.
  const across: IAutoMovieVector3 = {
    x: theirs.x - mine.x,
    y: 0,
    z: theirs.z - mine.z,
  };
  const half: number = AutoMovieEngineVector3.length(across) / 2;
  const meet: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    mine,
    AutoMovieEngineVector3.scale(across, 0.5),
  );
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
  function gap(pitch: number): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        meet,
        AutoMovieEngineVector3.add(
          mine,
          AutoMovieEngineVector3.subtract(
            trunk(lean(entry, { pitch, roll: 0, raise: 0 }, 1)).point,
            upright,
          ),
        ),
      ),
      toward,
    );
  }

  // The least backward lean that reaches the halfway point.
  const far: number = gap(-BACK_TO_BACK_BACK);
  if (far > BACK_TO_BACK_NEAR)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "partner",
      value: p.partner,
      feasible: {
        kind: "range",
        minimum: null,
        maximum: BACK_TO_BACK_BACK,
        unit: "deg",
      },
      reason: `the upper back stays ${(far * 1000).toFixed(0)} mm short of the halfway point at a ${BACK_TO_BACK_BACK} degree lean, the point ${(half * 1000).toFixed(0)} mm off the upright back across the floor`,
      fix: "sit nearer back to back",
    });
  // Each back stops half a skin contact short of the plane, so the two
  // rest a skin contact apart: backs of unequal heights meet obliquely,
  // and reaching the plane itself pressed one trunk into the other.
  const short: number = BACK_TO_BACK_NEAR / 2;
  let lo: number = 0;
  let hi: number = -BACK_TO_BACK_BACK;
  for (let i: number = 0; i < 30; ++i) {
    const mid: number = (lo + hi) / 2;
    if (gap(mid) > short) lo = mid;
    else hi = mid;
  }
  const pitch: number = gap(0) <= short ? 0 : hi;

  const approach: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(mine, meet),
  );
  const clock: IAutoMovieMotionClock = prepareHumanTouchClockPhrase(context, {
    reach: approach,
    hold: p.hold,
    manner: p.manner,
  });
  const duration: number = clock.end;

  // Leaning and sitting up together with the partner's own lean.
  if (p.with !== undefined) {
    const other: IAutoMovieMotionHumanPlacedAction = context.action(p.with);
    function at(name: string): number {
      const event: IAutoMovieMotionEvent | undefined = other.motion.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      );
      return other.offset + (event?.time ?? other.motion.end);
    }
    backToBackTogether(
      {
        ready: context.offset + clock.time("ready"),
        relax: context.offset + clock.time("relax"),
      },
      { ready: at("ready"), relax: at("relax") },
      p.with,
      p.hold,
    );
  }

  const share: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const leaning: { pitch: number; roll: number; raise: number } = {
    pitch,
    roll: 0,
    raise: 0,
  };
  const head = prepareHumanHeadShare(0);
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseUnder(context, duration),
    clock,
    primitives: [
      {
        channels: ["root", "trunk"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture =>
          lean(posture, leaning, share(t)),
      },
      // The head stays upright over the leaning trunk, the neck flexing
      // forward by the lean: leaning back, the head held with the trunk
      // passes the plane the two backs meet on before the backs do, so
      // two heads of a height met behind them.
      {
        channels: ["head"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const upright: IAutoMovieMotionHumanJoints.Angles =
            head(-pitch * share(t));
          function added(
            bone: PlanAddedBone,
          ): readonly [number, number, number] {
            const held: readonly [number, number, number] = posture.joints[
              bone
            ] ?? [0, 0, 0];
            return [held[0] + upright[bone]![0], held[1], held[2]];
          }
          return {
            ...posture,
            joints: {
              ...posture.joints,
              neck: added("neck"),
              head: added("head"),
            },
          };
        },
      },
    ],
    contact: "stroke",
  });
  const ownBones: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(body, [ownBone]);
  const paired: ReturnType<typeof prepareHumanMaterialContactPair> =
    prepareHumanMaterialContactPair(body, ownBone, partner.body, otherBone);
  function events(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan["events"] {
    return [
      ...source.events,
      { name: "lean", time: clock.time("ready") },
      { name: "part", time: clock.time("relax") },
    ];
  }
  return {
    ...plan,
    events: events(plan),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const { prepare: _prepare, ...prepared } = plan.prepare?.() ?? plan;
      const ready: number = clock.time("ready");
      const relax: number = clock.time("relax");
      function bearing(
        t: number,
      ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
        const a: IAutoMovieResolvedBones = ownBones(prepared.posture(t));
        const b: IAutoMovieResolvedBones = partnerBones(context.offset + t);
        return paired(
          a,
          b,
          ownBack(a).normal,
          otherBack(b).normal,
          BACK_TO_BACK_NEAR,
        )?.first;
      }
      const material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
        bearing(ready);
      const contacts: IAutoMovieMotionHumanActionPlan["contacts"] =
        material === undefined ||
        bearing((ready + relax) / 2) === undefined ||
        bearing(relax) === undefined
          ? [...prepared.contacts]
          : [
              ...prepared.contacts,
              {
                part: "back",
                kind: "bear",
                region: "upperBack",
                load: prepareBackToBackLoad(body)(pitch),
                start: ready / duration,
                end: relax / duration,
                support: {
                  kind: "person",
                  subject: p.partner,
                  region: "upperBack",
                },
                material,
              },
            ];
      return { ...prepared, events: events(prepared), contacts };
    },
  };
}

/*
 * The alternatives of `PlanAddedBone`'s site.
 */
type PlanAddedBone = "neck" | "head";
