import { CommanderError } from "commander";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createProgram } from "./app";
import { exitCodeForCommanderError, formatUsageError } from "./usage";

function commanderError(
  exitCode: number,
  code: string,
  message: string,
): CommanderError {
  return new CommanderError(exitCode, code, message);
}

describe("formatUsageError", () => {
  test("prefixes plain usage errors with the binary name", () => {
    expect(formatUsageError("error: missing required argument 'team'\n")).toBe(
      'linear: missing required argument "team"\n',
    );
  });

  test("inlines single-command suggestions", () => {
    expect(
      formatUsageError("error: unknown command 'prus'\n(Did you mean push?)\n"),
    ).toBe('linear: unknown command "prus" — did you mean "push"?\n');
  });

  test("inlines multi-command suggestions", () => {
    expect(
      formatUsageError(
        "error: unknown command 'con'\n(Did you mean one of config, comment?)\n",
      ),
    ).toBe(
      'linear: unknown command "con" — did you mean one of "config", "comment"?\n',
    );
  });

  test("passes non-error output through unchanged", () => {
    const help = "Usage: linear [options] [command]\n";
    expect(formatUsageError(help)).toBe(help);
  });
});

describe("exitCodeForCommanderError", () => {
  test("maps usage errors to exit code 2", () => {
    expect(
      exitCodeForCommanderError(
        commanderError(1, "commander.unknownCommand", "error: unknown command"),
      ),
    ).toBe(2);
    expect(
      exitCodeForCommanderError(
        commanderError(1, "commander.invalidArgument", "error: bad"),
      ),
    ).toBe(2);
  });

  test("keeps commander's exit code for help and version", () => {
    expect(
      exitCodeForCommanderError(
        commanderError(0, "commander.helpDisplayed", "(output help)"),
      ),
    ).toBe(0);
    expect(
      exitCodeForCommanderError(
        commanderError(1, "commander.helpDisplayed", "(output help)"),
      ),
    ).toBe(1);
    expect(
      exitCodeForCommanderError(
        commanderError(0, "commander.version", "(output version)"),
      ),
    ).toBe(0);
  });
});

describe("applyUsageErrorContract", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("unknown commands are reported with the linear prefix and a suggestion", async () => {
    const program = createProgram();
    const stderr: string[] = [];
    vi.spyOn(process.stderr, "write").mockImplementation(((chunk: unknown) => {
      stderr.push(String(chunk));
      return true;
    }) as typeof process.stderr.write);

    await expect(
      program.parseAsync(["node", "linear", "issu"]),
    ).rejects.toMatchObject({
      code: "commander.unknownCommand",
    });

    expect(stderr.join("")).toContain(
      'linear: unknown command "issu" — did you mean "issue"?',
    );
  });

  test("usage errors from subcommands also map to the contract", async () => {
    const program = createProgram();

    await expect(
      program.parseAsync(["node", "linear", "issue", "list", "--nope"]),
    ).rejects.toMatchObject({
      code: "commander.unknownOption",
    });
  });

  test("hides the deprecated complete alias and registers completion", () => {
    const program = createProgram();
    const help = program.helpInformation();

    expect(help).not.toMatch(/\bcomplete\b/);
    expect(help).toContain("completion");
  });
});
