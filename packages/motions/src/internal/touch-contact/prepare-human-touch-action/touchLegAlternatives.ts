/**
 * The full path was already attempted. Vary only legs the action actually
 * uses, keeping both cue times and the contact between them unchanged.
 */
export function touchLegAlternatives(
  full: number,
  lift: number,
  approaches: boolean,
  withdraws: boolean,
): readonly ILegs[] {
  if (lift <= 0 || lift >= full) return [];
  const choices: ILegs[] = [];
  if (approaches)
    choices.push({ approach: lift, retreat: full, label: "short approach" });
  if (withdraws)
    choices.push({ approach: full, retreat: lift, label: "short retreat" });
  if (approaches && withdraws)
    choices.push({ approach: lift, retreat: lift, label: "short approach and retreat" });
  return choices;
}

interface ILegs {
  approach: number;
  retreat: number;
  label: string;
}
