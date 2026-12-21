import { readFile, realpath } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Command } from "commander";
import { CliError } from "../../../errors";
import { addCommandExamples, strict } from "../../helpers";

export interface InstalledSkill {
  path: string;
  name: string;
}

export function parseSkillName(content: string): string | undefined {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(content)?.[1];
  if (!frontmatter) {
    return undefined;
  }
  const name = /^name:\s*(.+)$/m.exec(frontmatter)?.[1]?.trim();
  if (!name) {
    return undefined;
  }
  return name.replaceAll(/^["']|["']$/g, "");
}

export async function resolveInstalledSkill(
  dirs: string[],
): Promise<InstalledSkill | null> {
  for (const dir of dirs) {
    for (const parent of [dir, dirname(dir)]) {
      try {
        const path = await realpath(join(parent, "SKILL.md"));
        const content = await readFile(path, "utf8");
        const name = parseSkillName(content);
        if (!name) {
          continue;
        }
        return { path, name };
      } catch {}
    }
  }
  return null;
}

export async function skillCandidateDirs(): Promise<string[]> {
  const entries = [process.argv[1], process.execPath, import.meta.url];
  const dirs: string[] = [];
  for (const entry of entries) {
    if (!entry) {
      continue;
    }
    try {
      const path = entry.startsWith("file:") ? fileURLToPath(entry) : entry;
      dirs.push(dirname(await realpath(path)));
    } catch {}
  }
  return dirs;
}

export function registerSkillPath(skill: Command): void {
  const path = strict(
    skill.command("path").description("Print the path to the SKILL.md file"),
  )
    .argument("[name]", "Skill name")
    .action(async (name?: string) => {
      const installed = await resolveInstalledSkill(await skillCandidateDirs());
      if (!installed) {
        throw new CliError("Could not locate the installed SKILL.md file.", {
          suggestion:
            "Reinstall linear-cli so SKILL.md is installed next to the executable.",
        });
      }
      if (name && name !== installed.name) {
        throw new CliError(`Unknown skill: ${name}`, {
          suggestion: `The installed skill is "${installed.name}".`,
        });
      }
      console.log(installed.path);
    });

  addCommandExamples(path, ["linear skill path"]);
}

export function registerSkill(program: Command): void {
  const skill = strict(
    program.command("skill").description("AI agent helpers"),
  );

  registerSkillPath(skill);
}
