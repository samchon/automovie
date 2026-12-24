import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFindingReport } from "../findings/IFindingReport";
import { reachLink } from "../influence/reachLink";

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;

/**
 * State the laws that reach some links of a body for these links alone, by their places in the list.
 *
 * A frame on a link that is not among them has no movement that is known beforehand, because that
 * link is moved here too, or nobody gives it. Such a law is left out and told.
 *
 * @param links Numbers of the links, which stand to each other as one rigid body.
 */
export function seatLaws(report: IFindingReport, laws: readonly ILaw[], body: number, links: readonly number[]): readonly ILaw[] {
  function carries(frame: IFrame): boolean {
    return frame.type === "link" && frame.body === body && links.includes(frame.link);
  }
  function seat(frame: IFrame): IFrame {
    return frame.type === "link" && carries(frame) ? { ...frame, link: links.indexOf(frame.link) } : frame;
  }
  /** The frames of a law, and whether it reaches one of the links. */
  function read(law: ILaw): { readonly frames: readonly IFrame[]; readonly reaches: boolean } {
    if (law.type === "force" || law.type === "impulse") return { frames: [law.at, law.in], reaches: carries(law.at) };
    if (law.type === "tie") {
      const frames: readonly IFrame[] = [law.a, ...law.over, law.b];
      return { frames, reaches: frames.some(carries) };
    }
    return { frames: [law.type === "field" ? law.in : law.surface], reaches: links.some((link) => reachLink(law, body, link)?.length !== 0) };
  }
  function place(law: ILaw): ILaw {
    if (law.type === "force") return { ...law, at: seat(law.at), in: seat(law.in) };
    if (law.type === "impulse") return { ...law, at: seat(law.at), in: seat(law.in) };
    if (law.type === "tie") return { ...law, a: seat(law.a), over: law.over.map(seat), b: seat(law.b) };
    const only = law.only?.flatMap((one) => {
      if (one.body !== body || (one.link !== null && !links.includes(one.link))) return [];
      return [{ ...one, link: one.link === null ? null : links.indexOf(one.link) }];
    });
    if (law.type === "field") return { ...law, only, in: seat(law.in) };
    return { ...law, only, surface: seat(law.surface) };
  }
  return laws.flatMap((law) => {
    const { frames, reaches } = read(law);
    if (!reaches) return [];
    const strange: IFrame | undefined = frames.find((frame) => frame.type === "link" && !carries(frame));
    if (strange?.type !== "link") return [place(law)];
    // @todo Let a law act between two things that are both moved here.
    if (report.once(`frame/${law.statement}`))
      report.tell("uncalculated", [law.statement, strange.body, strange.link], "frames on what the law reaches, or given by their movement", `Statement ${law.statement} acts on link ${links[0]} of body ${body} and has a frame on link ${strange.link} of body ${strange.body}, which does not stand against it. A law between both is not calculated here yet, so it is left out.`, "Where something leads that link, give the frame by its movement.", [law.statement]);
    return [];
  });
}
