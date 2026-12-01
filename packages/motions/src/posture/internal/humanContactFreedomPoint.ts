import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionContactFreedom, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { humanContactFreedomTwisted } from "./humanContactFreedomTwisted";
import { humanContactFreedomCone } from "./humanContactFreedomCone";
import { humanContactFreedomUnresolved } from "./humanContactFreedomUnresolved";

/*
 * The site's point moved by the hand's free slide: what the contact's miss
 * is read against. A palm on a ball (`ISphere.round`) moves round the
 * ball's centre, which lies `radius` along the asked palm normal from the
 * site, to where the hand's palm normal points, turned no further than the
 * band; a grip on a bar (`ICylinder.slide`) moves along the bar's axis to
 * the contact's own place along it, clamped to the slide. Every other
 * freedom holds the site's point. The miss's linearisation reads this
 * function by finite differences (`HumanArmTrajectorySiteError`), so its
 * dependence on the hand is in the model.
 * Parameter site: The site's point, world metres.
 * Parameter asked: The site's asked world rotation; none holds the point.
 * Parameter freedom: The contact's freedom.
 * Parameter pad: The hand's contact, world metres.
 * Parameter hand: The hand's world rotation.
 * Returns: The point the contact is read against, world metres.
 */
export function humanContactFreedomPoint(
  site: IAutoMovieVector3,
  asked: IAutoMovieQuaternion | undefined,
  freedom: IAutoMovieMotionContactFreedom | undefined,
  pad: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  if (freedom === undefined || asked === undefined) return site;
  if (freedom.type === "path") throw humanContactFreedomUnresolved();
  if (freedom.type === "sphere" && freedom.round !== undefined) {
    const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      freedom.normal,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      site,
      AutoMovieEngineVector3.scale(wanted, freedom.round.radius),
    );
    const facing: IAutoMovieVector3 = humanContactFreedomCone(
      wanted,
      AutoMovieEngineQuaternion.rotateVector(hand, freedom.normal),
      freedom.round.band,
    );
    return AutoMovieEngineVector3.subtract(
      centre,
      AutoMovieEngineVector3.scale(facing, freedom.round.radius),
    );
  }
  if (freedom.type === "ring") {
    // The contact goes round the centre by the hand's turn about the axis.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      site,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(asked, freedom.inward),
        freedom.radius,
      ),
    );
    const around: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      humanContactFreedomTwisted(asked, freedom.axis, hand, freedom.arc),
      AutoMovieEngineQuaternion.inverse(asked),
    );
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineQuaternion.rotateVector(
        around,
        AutoMovieEngineVector3.subtract(site, centre),
      ),
    );
  }
  if (freedom.type === "cylinder" && freedom.slide !== undefined) {
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      freedom.axis,
    );
    const share: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(pad, site),
      along,
    );
    return AutoMovieEngineVector3.add(
      site,
      AutoMovieEngineVector3.scale(
        along,
        Math.min(freedom.slide.ahead, Math.max(-freedom.slide.back, share)),
      ),
    );
  }
  return site;
}
