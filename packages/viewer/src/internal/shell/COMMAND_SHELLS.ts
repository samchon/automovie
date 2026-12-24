import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { ICommandShell } from "./ICommandShell";
import { formatCmdCommand } from "./formatCmdCommand";
import { formatFishCommand } from "./formatFishCommand";
import { formatPosixCommand } from "./formatPosixCommand";
import { formatPowerShellCommand } from "./formatPowerShellCommand";

/** Every shell the package can write a command for, in the order offered. */
export const COMMAND_SHELLS: Readonly<
  Record<AutoMovieViewerInspector.CommandShell, ICommandShell>
> = {
  posix: { label: "POSIX (sh, bash, zsh)", format: formatPosixCommand },
  fish: { label: "fish", format: formatFishCommand },
  powershell: { label: "PowerShell", format: formatPowerShellCommand },
  cmd: { label: "Command Prompt (cmd)", format: formatCmdCommand },
};
