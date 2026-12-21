import { script } from "@bomb.sh/tab";
import { Argument, type Command } from "commander";
import { APP_NAME } from "../../../constants";
import { CliError } from "../../../errors";
import { addCommandExamples } from "../../helpers";

const SHELLS: readonly string[] = ["bash", "zsh", "fish", "powershell"];

function completionExecutable(): string {
  return [process.execPath, ...process.execArgv, process.argv[1]]
    .filter((part): part is string => part !== undefined)
    .map((part) => (part.includes(" ") ? `'${part}'` : part))
    .join(" ");
}

function printCompletionScript(shell: string): void {
  script(shell, APP_NAME, completionExecutable());
}

export function registerCompletion(program: Command): void {
  const completion = program
    .command("completion")
    .description("Generate shell completion scripts")
    .addArgument(new Argument("<shell>").choices([...SHELLS]))
    .action((shell: string) => {
      printCompletionScript(shell);
    });

  addCommandExamples(completion, [
    "linear completion bash",
    "source <(linear completion zsh)",
  ]);
}

export function deprecateCompleteCommand(program: Command): void {
  const index = program.commands.findIndex(
    (command) => command.name() === "complete",
  );
  if (index === -1) {
    return;
  }
  (program.commands as Command[]).splice(index, 1);

  program
    .command("complete", { hidden: true })
    .description("Deprecated alias of completion")
    .argument("[shell]", "Shell name")
    .action((shell?: string) => {
      if (!shell || !SHELLS.includes(shell)) {
        throw new CliError(
          shell ? `Unknown shell: ${shell}` : "Missing shell argument.",
          {
            suggestion: `Supported shells: ${SHELLS.join(", ")}. Example: linear completion zsh`,
          },
        );
      }
      console.error(
        `${APP_NAME}: complete is deprecated; use linear completion instead.`,
      );
      printCompletionScript(shell);
    });
}
