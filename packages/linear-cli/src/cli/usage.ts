import type { Command, CommanderError } from "commander";
import { APP_NAME } from "../constants";

const NON_USAGE_ERROR_CODES = new Set([
  "commander.help",
  "commander.helpDisplayed",
  "commander.version",
]);

export function exitCodeForCommanderError(err: CommanderError): number {
  return NON_USAGE_ERROR_CODES.has(err.code) ? err.exitCode : 2;
}

export function formatUsageError(text: string): string {
  if (!text.startsWith("error: ")) {
    return text;
  }

  let message = text.slice("error: ".length);
  message = message.replace(
    /\n\(Did you mean one of ([^?]+)\?\)\n$/,
    (_match, list: string) => {
      const items = list
        .split(", ")
        .map((item) => `"${item}"`)
        .join(", ");
      return ` — did you mean one of ${items}?\n`;
    },
  );
  message = message.replace(
    /\n\(Did you mean (.+?)\?\)\n$/,
    (_match, item: string) => ` — did you mean "${item}"?\n`,
  );
  message = message.replaceAll(/'([^']*)'/g, '"$1"');

  return `${APP_NAME}: ${message}`;
}

export function applyUsageErrorContract(command: Command): void {
  command.exitOverride();
  command.configureOutput({
    writeErr: (text) => process.stderr.write(formatUsageError(text)),
  });
  for (const child of command.commands) {
    applyUsageErrorContract(child);
  }
}
