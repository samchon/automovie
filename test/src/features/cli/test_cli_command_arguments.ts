import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliCommand, type AutoMovieCommand } from "automovie";

import { throwsError } from "../internal/predicates";

/**
 * CLI admission resolves a whole request before anything is written.
 *
 * Scenarios:
 *
 * 1. No arguments or a lone help flag means help; a lone version flag means
 *    version.
 * 2. `create` keeps its one directory with optional single `--workspace`,
 *    `--force` and `--name <name>` in any order.
 * 3. `add` splits `shorts/<name>` or `series/<name>` into its family and one
 *    directory segment, with optional single `--force` and `--name`.
 * 4. Production commands keep their option tokens in order. `capture`, `check`,
 *    `test` and `build` also accept an empty token list.
 * 5. Unknown and removed commands (`start` and `sync` among them), unknown or
 *    repeated options, a missing `--name` value, missing, extra or blank
 *    directories, an unknown family, an unportable or padded segment, and a
 *    standalone flag beside other tokens all refuse with a message naming the
 *    correction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes standalone help and version, workspace and production targets, delegated option order, and the grammar's refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported parser on literal argument arrays. Checks parsed create and add targets and the original production command tokens, and tests messages for unsupported commands, repeated options and invalid targets.
 * @evidence contracts/development/testing.md#independent-expectations Uses hand-written request objects and literal token lists, with distinct message fragments for unknown commands, conflicting options and invalid name or target forms.
 */
export function test_cli_command_arguments(): void {
  interface ICommand<Name extends string> {
    command: Name;
  }
  interface ICreateRequest extends ICommand<"create"> {
    directory: string;
    workspace: boolean;
    force: boolean;
    name?: string;
  }
  interface IAddRequest extends ICommand<"add"> {
    family: "shorts" | "series";
    directory: string;
    force: boolean;
    name?: string;
  }
  interface IProductionRequest<Name extends string> extends ICommand<Name> {
    args: string[];
  }
  interface IExpectedRequests {
    help: ICommand<"help">;
    version: ICommand<"version">;
    create: ICreateRequest;
    add: IAddRequest;
    capture: IProductionRequest<"capture">;
    inspect: IProductionRequest<"inspect">;
    render: IProductionRequest<"render">;
    review: IProductionRequest<"review">;
    check: IProductionRequest<"check">;
    physics: IProductionRequest<"physics">;
    candidate: IProductionRequest<"candidate">;
    "motion-take": IProductionRequest<"motion-take">;
    test: IProductionRequest<"test">;
    build: IProductionRequest<"build">;
  }

  type Command = keyof IExpectedRequests;
  type Fields<Value> = { [Key in keyof Value]: Value[Key] };
  type Equal<Left, Right> =
    (<Value>() => Value extends Left ? 1 : 2) extends <
      Value,
    >() => Value extends Right ? 1 : 2
      ? true
      : false;
  type BranchChecks = {
    [Name in Command]: Equal<
      Fields<Extract<AutoMovieCommand, ICommand<Name>>>,
      Fields<IExpectedRequests[Name]>
    >;
  };
  type VerifiedRequest<Passed extends true> = Passed extends true
    ? AutoMovieCommand
    : never;
  type RequestChecks =
    | Equal<AutoMovieCommand["command"], Command>
    | Equal<ReturnType<typeof AutoMovieCliCommand.readArguments>, AutoMovieCommand>
    | BranchChecks[Command];

  function read(...args: string[]): VerifiedRequest<RequestChecks> {
    return AutoMovieCliCommand.readArguments(args);
  }
  for (const args of [[], ["-h"], ["--help"]] as const)
    TestValidator.equals("standalone help", read(...args), { command: "help" });
  for (const flag of ["-v", "--version"] as const)
    TestValidator.equals("standalone version", read(flag), {
      command: "version",
    });
  TestValidator.equals(
    "create a single production",
    read("create", "project"),
    {
      command: "create",
      directory: "project",
      workspace: false,
      force: false,
    },
  );
  TestValidator.equals(
    "create a workspace with every option in any order",
    read("create", "--name", "studio", ".", "--force", "--workspace"),
    {
      command: "create",
      directory: ".",
      workspace: true,
      force: true,
      name: "studio",
    },
  );
  TestValidator.equals("add a short", read("add", "shorts/kickboxing"), {
    command: "add",
    family: "shorts",
    directory: "kickboxing",
    force: false,
  });
  TestValidator.equals(
    "add a series with a package name and force",
    read("add", "--force", "series/napoleon", "--name", "napoleon-imperator"),
    {
      command: "add",
      family: "series",
      directory: "napoleon",
      force: true,
      name: "napoleon-imperator",
    },
  );
  TestValidator.equals(
    "capture keeps its tokens",
    read(
      "capture",
      "--module",
      "src/subjects.ts",
      "--at",
      "1,2",
      "--views",
      "front;top",
    ),
    {
      command: "capture",
      args: [
        "--module",
        "src/subjects.ts",
        "--at",
        "1,2",
        "--views",
        "front;top",
      ],
    },
  );
  TestValidator.equals("capture without tokens", read("capture"), {
    command: "capture",
    args: [],
  });
  TestValidator.equals(
    "render and review keep their tokens",
    [
      read("render", "--module", "src/subjects.ts"),
      read("review", "--url", "http://127.0.0.1:5173/", "--seconds", "5"),
    ],
    [
      { command: "render", args: ["--module", "src/subjects.ts"] },
      {
        command: "review",
        args: ["--url", "http://127.0.0.1:5173/", "--seconds", "5"],
      },
    ],
  );
  TestValidator.equals(
    "check keeps the selected subjects and stage in order",
    read(
      "check",
      "--subject",
      "walk",
      "--subject",
      "delivery",
      "--require",
      "handoff",
      "--json",
    ),
    {
      command: "check",
      args: [
        "--subject",
        "walk",
        "--subject",
        "delivery",
        "--require",
        "handoff",
        "--json",
      ],
    },
  );
  TestValidator.equals("check without tokens", read("check"), {
    command: "check",
    args: [],
  });
  TestValidator.equals(
    "production utilities keep their input tokens",
    [
      read("physics", "input.ts", "take.amphys"),
      read("candidate", "open", "--output", "take"),
      read("motion-take", "save", "take.ts", "take.json", "0.5"),
      read("test", "--include", "walk", "--exclude=turn"),
      read("test"),
      read("build"),
      read("build", "--outDir", "out"),
    ],
    [
      { command: "physics", args: ["input.ts", "take.amphys"] },
      { command: "candidate", args: ["open", "--output", "take"] },
      { command: "motion-take", args: ["save", "take.ts", "take.json", "0.5"] },
      { command: "test", args: ["--include", "walk", "--exclude=turn"] },
      { command: "test", args: [] },
      { command: "build", args: [] },
      { command: "build", args: ["--outDir", "out"] },
    ],
  );
  // Each refusal names its correction: the one command, the one option, the
  // directory count, a non-blank directory, or a standalone flag.
  const commandCorrection: string = "See automovie --help.";
  const invalid: readonly (readonly [readonly string[], string])[] = [
    [["unknown"], commandCorrection],
    [["start", "project"], commandCorrection],
    [["sync", "movie"], commandCorrection],
    [
      ["inspect-external", "model.glb", "--profile", "gltf-static-v1"],
      commandCorrection,
    ],
    [["create"], "exactly one target directory; received 0"],
    [["create", " "], "non-blank target directory"],
    [["create", "one", "two"], "exactly one target directory; received 2"],
    [["create", "project", "--language", "english"], "accepts --workspace"],
    [["create", "-project"], "./-project"],
    [["create", "project", "--force", "--force"], "only once"],
    [["create", "project", "--workspace", "--workspace"], "only once"],
    [["create", "project", "--name"], "--name needs one non-blank"],
    [["create", "project", "--name", "--force"], "--name needs one non-blank"],
    [["create", "project", "--name", " "], "--name needs one non-blank"],
    [["create", "project", "--name", "a", "--name", "b"], "only once"],
    [["add"], "received 0"],
    [["add", "shorts/a", "series/b"], "received 2"],
    [["add", "kickboxing"], "shorts/<name> or series/<name>"],
    [["add", "features/kickboxing"], "shorts/<name> or series/<name>"],
    [["add", "shorts/a/b"], "shorts/<name> or series/<name>"],
    [["add", "shorts/"], "portable directory name"],
    [["add", "shorts/.."], "portable directory name"],
    [["add", "shorts/a:b"], "portable directory name"],
    [["add", "shorts/ padded"], "without surrounding spaces"],
    [["add", "shorts/a", "--workspace"], "accepts --name and --force"],
    [["add", "shorts/a", "--force", "--force"], "only once"],
    [["--help", "extra"], "--help must be the only argument"],
    [["--version", "extra"], "--version must be the only argument"],
    [["-v", "extra"], "-v must be the only argument"],
  ];
  for (const [args, correction] of invalid)
    TestValidator.predicate(
      `refuses ${JSON.stringify(args)}`,
      throwsError((): AutoMovieCommand => read(...args), correction),
    );
}
