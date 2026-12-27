import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import type { IRecoverySettingRule } from "./IRecoverySettingRule";
import { RECOVERY_SETTINGS } from "./RECOVERY_SETTINGS";

/**
 * The settings with which an operation goes on: each named one as given, or as
 * assumed where its value has no meaning. An absent one stays absent. Every
 * replacement is told with the value given and the one assumed.
 *
 * @param path Where the operation's input holds the settings.
 * @param names The settings that the operation reads.
 * @param found Takes the findings.
 * @param own Rules in place of the common ones, for settings whose names mean
 *   something else here.
 * @returns The given object itself when nothing is replaced.
 */
export function settleRecoverySettings<
  Settings extends object,
  Name extends keyof Settings & string,
>(
  given: Settings,
  path: string,
  names: readonly Name[],
  found: { push(finding: IAutoMovieRecoveryError.IAdmission): unknown },
  own?: Readonly<Partial<Record<Name, IRecoverySettingRule>>>,
): Settings {
  const common: Readonly<Record<string, IRecoverySettingRule>> = RECOVERY_SETTINGS;
  let settled: Settings = given;
  for (const name of names) {
    const value: unknown = given[name];
    const rule: IRecoverySettingRule = (own?.[name] ?? common[name])!;
    if (value === undefined || meets(value, rule)) continue;
    const { assumed } = rule;
    found.push(recoveryAdmissionFinding(
      `${path}.${name}`,
      value,
      describe(rule),
      `The setting has no meaning. ${assumed === null ? "It is read as absent" : `${assumed} is assumed`}.`,
      "State the setting, or read the result with this finding.",
    ));
    const { [name]: _, ...rest } = settled;
    settled =
      (assumed === null ? rest : { ...settled, [name]: assumed }) as Settings;
  }
  return settled;
}

/** Infinity meets a rule without an upper bound, since it lifts the limit. */
function meets(
  value: unknown,
  { whole, least = -Infinity, above, most = Infinity, below }: IRecoverySettingRule,
): boolean {
  return typeof value === "number" &&
    value >= least &&
    value <= most &&
    (above === undefined || value > above) &&
    (below === undefined || value < below) &&
    (!whole || Number.isInteger(value));
}

function describe(
  { whole, least, above, most, below }: IRecoverySettingRule,
): string {
  const bounds: string[] = [];
  if (above !== undefined) bounds.push(`above ${above}`);
  if (least !== undefined) bounds.push(`of at least ${least}`);
  if (below !== undefined) bounds.push(`below ${below}`);
  if (most !== undefined) bounds.push(`of at most ${most}`);
  return `A ${whole ? "whole " : ""}number ${bounds.join(" and ")}.`;
}
