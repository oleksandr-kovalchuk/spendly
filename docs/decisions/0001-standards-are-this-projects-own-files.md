# 0001: The standards are this project's own files

Status: accepted

## Decision

The rules, the stack description, the lint config and the hooks in `.claude/rules/standards/`, `docs/standards/`, `config/standards/`, `.claude/hooks/standards/` and `lefthook.yml` belong to this repository. They started as copies of a template and are no longer compared or synced with it.

## Why

- The project works for anyone who clones it, without access to another repository.
- A rule that doesn't fit is changed here, instead of being recorded as a deviation.

## Consequences

- Updates of the template don't arrive on their own; Renovate updates the dependencies.
- The developer decides on a change in these files, so an agent proposes it first.
