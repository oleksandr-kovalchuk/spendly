import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

const FORMATTERS = [
  { bin: "node_modules/oxfmt/bin/oxfmt", args: ["--no-error-on-unmatched-pattern"] },
  { bin: "node_modules/prettier/bin/prettier.cjs", args: ["--write", "--ignore-unknown", "--log-level=warn"] },
];
const PYTHON_FILE = /\.pyi?$/;
const RUFF = process.platform === "win32" ? ".venv/Scripts/ruff.exe" : ".venv/bin/ruff";
// ruff format doesn't sort imports; --quiet would hide syntax errors
const RUFF_COMMANDS = [
  ["check", "--select", "I", "--fix-only", "--force-exclude"],
  ["format", "--force-exclude"],
];
const EXIT_FAILURE = 1;

function findGitRoot(cwd) {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8", stdio: "pipe" }).trim();
  } catch {
    return cwd;
  }
}

function isInside(root, file) {
  try {
    const path = relative(realpathSync(root), realpathSync(file));
    return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
  } catch {
    return false;
  }
}

function listFormatCommands(root, file) {
  if (PYTHON_FILE.test(file)) {
    const ruff = join(root, RUFF);
    return existsSync(ruff) ? RUFF_COMMANDS.map((args) => [ruff, [...args, file]]) : [];
  }
  const formatter = FORMATTERS.find(({ bin }) => existsSync(join(root, bin)));
  return formatter ? [[process.execPath, [join(root, formatter.bin), ...formatter.args, file]]] : [];
}

const { cwd, tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
const file = input?.file_path;
const root = file && findGitRoot(cwd);
const commands = root && isInside(root, file) ? listFormatCommands(root, file) : [];
for (const [command, args] of commands) {
  // No shell: it would run a $(...) in the path
  const { status } = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (status === 0) continue;
  process.exitCode = status ?? EXIT_FAILURE;
  break;
}
