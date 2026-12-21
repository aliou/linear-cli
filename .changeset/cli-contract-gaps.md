---
"linear-cli": patch
---

Close CLI contract gaps: usage errors (unknown command or option, invalid or missing arguments) now exit with code 2, error output on stderr is prefixed with `linear:`, unknown commands get "did you mean" suggestions, the `complete` subcommand is renamed to `completion` with `complete` kept as a deprecated alias, a new `linear skill path` command prints the location of the installed SKILL.md, and top-level help now leads with examples.
