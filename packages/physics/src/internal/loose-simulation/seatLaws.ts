import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFindingReport } from "../findings/IFindingReport";
import { reachLink } from "../influence/reachLink";
import { tellDoubt } from "./tellDoubt";

/**
 * State the laws that reach some links of a body for these links alone, by their places in the list.
 *
 * A frame on a link that is not among them is followed. So a law between two things that are both moved is
 * stated for each of them, and what one receives by it is against what the other one does. When nobody gives
 * the movement of that link the law is left out and told. The same holds for a frame on the points of a loose part, and
 * for each of those from which a frame is placed.
 *
 * @param links Numbers of the links, which stand to each other as one rigid body.
 * @param follow Tells a frame on another link or on points in the present state, or `null` when nobody moves it.
 */
export function seatLaws(
  report: IFindingReport,
  laws: readonly ILaw[],
  body: number,
  links: readonly number[],
  follow: (
    statement: number,
    frame: AutoMoviePhysicsInfluencePreparing.IFrameOnLink | AutoMoviePhysicsInfluencePreparing.IFramePoints,
  ) => AutoMoviePhysicsInfluencePreparing.IFrameTold | null,
): readonly ILaw[] {
  /** The frames of which one is made, itself when it is made of none. */
  function leavesOf(frame: IFrame): readonly IFrame[] {
    return frame.type === "made"
      ? frame.members.flatMap((member) => leavesOf(member.frame))
      : [frame];
  }
  function carries(frame: IFrame): boolean {
    return leavesOf(frame).some(
      (own) => own.type === "link" && own.body === body && links.includes(own.link),
    );
  }
  function seatIn(statement: number, frame: IFrame): IFrame {
    if (frame.type === "made")
      return {
        ...frame, members: frame.members.map((member) => ({ ...member, frame: seatIn(statement, member.frame) })),
        undecided: (second, doubt): void => tellDoubt(report, statement, second, doubt),
      };
    if (frame.type === "link" && carries(frame))
      return { ...frame, link: links.indexOf(frame.link) };
    return frame.type === "link" || frame.type === "points"
      ? (follow(statement, frame) ?? frame)
      : frame;
  }
  /** The frames of a law, and whether it reaches one of the links. */
  function read(
    law: ILaw,
  ): { readonly frames: readonly IFrame[]; readonly reaches: boolean } {
    if (law.type === "force" || law.type === "impulse")
      return { frames: [law.at, law.in], reaches: carries(law.at) };
    if (law.type === "tie") {
      const frames: readonly IFrame[] = [law.a, ...law.over, law.b];
      return { frames, reaches: frames.some(carries) };
    }
    return {
      frames: [law.type === "field" ? law.in : law.surface],
      reaches: links.some((link) => reachLink(law, body, link)?.length !== 0),
    };
  }
  function place(law: ILaw): ILaw {
    function seat(frame: IFrame): IFrame {
      return seatIn(law.statement, frame);
    }
    if (law.type === "force")
      return { ...law, at: seat(law.at), in: seat(law.in) };
    if (law.type === "impulse")
      return { ...law, at: seat(law.at), in: seat(law.in) };
    if (law.type === "tie")
      return { ...law, a: seat(law.a), over: law.over.map(seat), b: seat(law.b) };
    const only = law.only?.flatMap((one) => {
      if (one.body !== body || (one.link !== null && !links.includes(one.link)))
        return [];
      return [
        { ...one, link: one.link === null ? null : links.indexOf(one.link) },
      ];
    });
    if (law.type === "field") return { ...law, only, in: seat(law.in) };
    return { ...law, only, surface: seat(law.surface) };
  }
  return laws.flatMap((law) => {
    const { frames, reaches } = read(law);
    if (!reaches) return [];
    const strange: IFrame | undefined = frames.flatMap(leavesOf).find((frame) => (frame.type === "link" || frame.type === "points") && !carries(frame) && !follow(law.statement, frame));
    if (strange?.type !== "link" && strange?.type !== "points")
      return [place(law)];
    const [own, name]: [number, string] = strange.type === "link"
      ? [strange.link, "link"]
      : [strange.part, "loose part"];
    if (report.once(`frame/${law.statement}`))
      report.tell("reference", [law.statement, strange.body, own], "the movement of everything that carries a frame of the statement", `Statement ${law.statement} acts on link ${links[0]} of body ${body} and has a frame on ${name} ${own} of body ${strange.body}, which is not moved here and whose movement is not given. The statement is left out.`, "Give the frame by its movement, or name the body among the loose ones.", [law.statement]);
    return [];
  });
}
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
