import { readHumanTouchRegionDisc } from "./readHumanTouchRegionDisc";
import { prepareHumanTouchRegionReader } from "./prepareHumanTouchRegionReader";
import { prepareHeldHumanTouchOthers } from "./prepareHeldHumanTouchOthers";
import { prepareHumanTouchPerceived } from "./prepareHumanTouchPerceived";
import { prepareHeldHumanTouchRegion } from "./prepareHeldHumanTouchRegion";
import { AutoMovieEngineVector3, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieVector3,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanTouchArmReference } from "../touch-placement/prepareHumanTouchArmReference";
import { prepareHumanTouchLaidBend } from "../touch-placement/prepareHumanTouchLaidBend";
import { prepareHumanTouchLaidLaid } from "../touch-placement/prepareHumanTouchLaidLaid";
import { prepareHumanTouchLaidSettled } from "../touch-placement/prepareHumanTouchLaidSettled";
import { touchPrimitive } from "../../compose/internal/touchPrimitive";
import type { IHumanTouchHandPreparation } from "./IHumanTouchHandPreparation";

/**
 * One touching hand's primitives (`touch`): the hand laid on its region the way
 * its layout lays it, its elbow hint from where the hand meets its place (end
 * on from its elbow, or kept by a held tool's grasp), and the touch's stroke,
 * rests, stand-off and support on that hand. A ruled or drawn site already lies
 * off the region's point by up to its radius, so the hand lands about the site
 * only in the room that radius has left, the offset read once at the entry.
 * Parameter prepared: The touch's prepared values.
 * Parameter side: The touching hand.
 * Parameter target: The region it touches.
 * Returns: The hand's primitives.
 */
export function touchHand(
  prepared: IHumanTouchHandPreparation,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget,
): IAutoMovieMotionHumanPrimitive[] {
  const {
    context,
    first,
    site,
    region,
    unsited,
    felt,
    leaning,
    laid,
    reached,
    risen,
    effector,
    kept,
    clock,
    kind,
    count,
    extent,
    together,
    attempt,
    resting,
    standoff,
  }: IHumanTouchHandPreparation = prepared;
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  const body = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const radius: number | undefined = readHumanTouchRegionDisc(
    context,
    target,
    side === first ? site : undefined,
  );
  // The region's reader, the same for every read of this hand.
  const placed: ReturnType<ReturnType<typeof prepareHumanTouchRegionReader>> =
    region(target);
  // A ruled or drawn site already lies off the region's point by up to
  // its radius; the hand lands about the site only in the room that
  // radius has left, so the touch stays within it of the region
  // (`IAutoMovieMotionHumanTouchSite`: the radius the place is chosen
  // within), the offset read once at the entry.
  const disc: number | undefined =
    side !== first ||
    radius === undefined ||
    (site?.type !== "reach" && site?.type !== "draw")
      ? radius
      : Math.max(
          0,
          radius -
            AutoMovieEngineVector3.distance(
              placed(entry, 0).point,
              unsited(target, leaning)(entry, 0).point,
            ),
        );
  const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
    target.kind === "person"
      ? { kind: "person", subject: target.subject, region: target.region }
      : target.kind === "self"
        ? {
            kind: "person",
            subject: context.subject,
            region: target.region,
          }
        : undefined;
  const { lay, tangent, axis } = laid(side, target);

  // Where the hand arrives on its region, on the reached posture.
  const arrival: IAutoMovieMotionHumanTouchSite.IFrame = placed(reached, 0);

  // A hand that meets its place end on runs from its elbow, so the
  // elbow's place is settled with the hand and serves as the hint too.
  const from: IAutoMovieVector3 | undefined =
    lay === "reach"
      ? prepareHumanTouchLaidSettled(
          body,
          side,
          effector,
          tangent,
          p.elbow,
        )(reached, arrival)
      : undefined;
  const own: IAutoMovieMotionHumanGrasp.IKey | null =
    side === first ? kept : null;
  const bend: IAutoMovieVector3 =
    from ??
    own?.bend ??
    prepareHumanTouchLaidBend(
      body,
      side,
      effector,
      tangent,
      lay,
      p.elbow,
    )(reached, arrival, axis);
  const rests: ReturnType<typeof resting> = resting(side);
  function preparePartner(target: Extract<IAutoMovieMotionTarget, { kind: "person" }>) {
    const others = prepareHeldHumanTouchOthers(context, target, clock);
    return {
      others,
      perceived: prepareHumanTouchPerceived(clock, placed, others),
    };
  }
  return touchPrimitive({
    body,
    clock,
    side,
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    effector,
    region: prepareHeldHumanTouchRegion(clock, placed, felt(target, leaning)),
    kind,
    count,
    tangent,
    extent,
    bend,
    reference:
      own === null
        ? prepareHumanTouchLaidLaid(
            body,
            side,
            effector,
            tangent,
            lay,
            p.elbow,
          )(reached, arrival, bend, axis, from)
        : prepareHumanTouchArmReference(body, side)(reached, {
            point: own.wrist.point,
            rotation: own.wrist.rotation,
            bend,
          }),
    lay,
    ...(axis === undefined ? {} : { facing: axis }),
    ...(own === null ? {} : { held: own.wrist.rotation }),
    ...(from === undefined ? {} : { from }),
    ...(p.elbow === undefined ? {} : { elbow: p.elbow }),
    entry: risen,
    ...(together === undefined ? {} : { together }),
    ...(disc === undefined ? {} : { disc }),
    ...(attempt === undefined
      ? {}
      : { skinDistance: AutoMovieEngineFilmTolerance.SELF }),
    ...(target.kind === "self"
      ? { on: body.surfaces.regions[target.region].bone }
      : {}),
    ...(rests.length === 0 ? {} : { rests }),
    ...(p.prop !== undefined && side === first
      ? { fingers: "keep" as const }
      : {}),
    ...(standoff > 0 ? { standoff } : {}),
    ...(support === undefined || standoff > 0 ? {} : { contact: support }),
    ...(target.kind === "person"
      ? preparePartner(target)
      : p.tracking === "observed"
        ? { perceived: { region: () => arrival } }
        : {}),
  });
}
