import { HUMAN_SWORD_THIRDS } from "./HUMAN_SWORD_THIRDS";

/*
 * The parry of blade work: the strong of the blade brought across an incoming
 * blade where its attack is stopped.
 *
 * A parry answers an attack the author declared `parried` (`HumanSword`), named
 * by its anchor. It reads the attacker's blade at the attack's decisive
 * instant, where that blade stands stopped, and puts its own blade across it
 * there: point up for a high line and down for a low one, on the defender's
 * side, the two centre lines `HumanSword.GAP` apart. The parry waits in the
 * hold it was entered in for as long as puts its meeting (`stroke`) on the
 * attack's decisive instant, so a parry that starts in time meets its attack;
 * `sync` with `align: "stroke"` starts it in time. With no attack named it
 * closes a line as a drill.
 *
 * It meets the attacking blade on its weak and, while the arm cannot hold its
 * own blade across it there, slides the meeting back along that blade
 * (`SLIDE`), where the stopped blade stands farther from the defender. A blade
 * to meet that lies beyond the arm is refused. The meeting is where the stopped
 * attack stands. An attack declared `taken` ends where it was stopped, and the
 * parry carries its blade aside while the blades stay together (`aside`): level
 * and square to the defender's front, until the whole attacking blade lies
 * outside the defender's broadest half breadth, so a riposte's lunge passes
 * beside it; the attacker's blade follows (`HumanSwordTaken`). First pass: a
 * blade not taken is not beaten aside.
 *
 * What the row fixes: the parry meets the attacking blade at the middle of its
 * foible, 1/6 of its length back from the point (`WEAK`), slides to the middle
 * of the blade, 1/2, when the arm cannot hold it there (`SLIDE`), the two
 * centre lines 5 mm apart (`HumanSword.GAP`), and the blade may lean about 30
 * degrees (29.7) from the square to the attacker's (`LEAN`, the friction angle
 * of steel). The attack is stopped where this parry's guard meets it, a forearm
 * short of its target (`HumanSword.stopped`). The parry's own travel is timed
 * as the thrust's, at 2.6 to 3.2 m/s by skill, and it never arrives faster than
 * its skill: a parry that starts late meets late. It waits in its hold until
 * its meeting falls on the attack's decisive instant, so a parry synced to the
 * attack's `stroke` is in time; the hold afterwards is the stopped attack's own
 * stay. A taken blade is carried aside by one minimum-jerk unit from the end of
 * the attack's follow-through to the parry's relax, and the parry keeps it
 * there until it turns back.
 */
/**
 * Where a parry meets the attacking blade, a share of that blade's length
 * back from its point: the middle of its foible (`HumanSword.THIRDS`).
 */
export const HUMAN_SWORD_PARRY_WEAK: number = HUMAN_SWORD_THIRDS[0];
