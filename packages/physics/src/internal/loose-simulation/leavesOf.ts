import type { ILooseEnd } from "./ILooseEnd";

/** List what carries an end: the end itself, or everything of which it is made. */
export function leavesOf(end: ILooseEnd): readonly ILooseEnd[] {
  return end.made
    ? end.made.members.flatMap((member) => leavesOf(member.end))
    : [end];
}
