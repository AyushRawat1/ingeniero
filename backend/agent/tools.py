"""
Agent tools — each function is called by the agent loop when Claude emits a tool_use block.
All functions take a workspace_path and operate only within it (path traversal is blocked).
All functions return plain strings — these go directly into tool_result content blocks.
"""

from __future__ import annotations
import os
import subprocess
import glob as _glob
from pathlib import Path


# ── Safety ────────────────────────────────────────────────────────────────────

def _safe_path(relative_path: str, workspace_path: str) -> str:
    """Resolve relative_path inside workspace_path and raise if it escapes."""
    ws = Path(workspace_path).resolve()
    target = (ws / relative_path).resolve()
    if not str(target).startswith(str(ws)):
        raise ValueError(f"Path traversal detected: {relative_path!r}")
    return str(target)


# ── Tool implementations ──────────────────────────────────────────────────────

def read_file(path: str, workspace_path: str, line: int = 1, count: int = 0, **kwargs) -> str:
    try:
        full = _safe_path(path, workspace_path)
        with open(full, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
        all_lines = content.splitlines()
        total = len(all_lines)
        # Apply line/count slicing if requested
        start = max(0, line - 1)
        end = (start + count) if count > 0 else total
        selected = all_lines[start:end]
        numbered = "\n".join(f"{start+i+1:4d} | {l}" for i, l in enumerate(selected))
        header = f"=== {path} (lines {start+1}-{min(end,total)} of {total}) ==="
        return f"{header}\n{numbered}"
    except FileNotFoundError:
        return f"ERROR: File not found: {path}"
    except ValueError as e:
        return f"ERROR: {e}"
    except Exception as e:
        return f"ERROR reading {path}: {e}"


def write_file(path: str, content: str, workspace_path: str) -> str:
    try:
        full = _safe_path(path, workspace_path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as f:
            f.write(content)
        lines = content.count("\n") + 1
        return f"OK: wrote {lines} lines to {path}"
    except ValueError as e:
        return f"ERROR: {e}"
    except Exception as e:
        return f"ERROR writing {path}: {e}"


def list_files(directory: str, workspace_path: str) -> str:
    try:
        full = _safe_path(directory, workspace_path)
        if not os.path.isdir(full):
            return f"ERROR: Not a directory: {directory}"
        lines = []
        for root, dirs, files in os.walk(full):
            # Skip hidden and common noise directories
            dirs[:] = [d for d in sorted(dirs)
                       if d not in {".git", "__pycache__", "node_modules", ".next", ".venv", "venv"}]
            rel_root = os.path.relpath(root, workspace_path)
            depth = rel_root.count(os.sep)
            indent = "  " * depth
            lines.append(f"{indent}{os.path.basename(root)}/")
            for f in sorted(files):
                lines.append(f"{indent}  {f}")
            if len(lines) > 300:
                lines.append("... (truncated at 300 entries)")
                break
        return "\n".join(lines)
    except ValueError as e:
        return f"ERROR: {e}"
    except Exception as e:
        return f"ERROR listing {directory}: {e}"


def search_code(pattern: str, workspace_path: str, file_glob: str = "**/*") -> str:
    try:
        ws = Path(workspace_path).resolve()
        matches = []
        search_pattern = str(ws / file_glob)
        files = _glob.glob(search_pattern, recursive=True)
        files = [f for f in files if os.path.isfile(f)
                 and not any(skip in f for skip in [".git/", "__pycache__", "node_modules", ".next/"])]

        for filepath in files:
            try:
                with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                    for i, line in enumerate(f, 1):
                        if pattern.lower() in line.lower():
                            rel = os.path.relpath(filepath, workspace_path)
                            matches.append(f"{rel}:{i}: {line.rstrip()}")
                            if len(matches) >= 50:
                                break
            except Exception:
                continue
            if len(matches) >= 50:
                break

        if not matches:
            return f"No matches found for pattern: {pattern!r}"
        result = "\n".join(matches)
        if len(matches) == 50:
            result += "\n... (truncated at 50 matches)"
        return result
    except Exception as e:
        return f"ERROR searching: {e}"


def run_command(command: str, workspace_path: str, timeout: int = 60) -> str:
    # Block dangerous commands
    blocked = ["rm -rf /", ":(){ :|:& };:", "mkfs", "dd if="]
    for b in blocked:
        if b in command:
            return f"ERROR: Blocked command pattern: {b!r}"
    try:
        result = subprocess.run(
            command,
            shell=True,
            cwd=workspace_path,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        output = result.stdout + result.stderr
        if len(output) > 4000:
            output = output[:2000] + "\n... (truncated) ...\n" + output[-2000:]
        return output if output.strip() else "(no output)"
    except subprocess.TimeoutExpired:
        return f"ERROR: Command timed out after {timeout}s"
    except Exception as e:
        return f"ERROR running command: {e}"


def git_diff(workspace_path: str) -> str:
    try:
        result = subprocess.run(
            ["git", "diff", "HEAD"],
            cwd=workspace_path,
            capture_output=True,
            text=True,
            timeout=30,
        )
        diff = result.stdout
        if not diff.strip():
            # Try staged diff
            result2 = subprocess.run(
                ["git", "diff", "--cached"],
                cwd=workspace_path,
                capture_output=True,
                text=True,
                timeout=30,
            )
            diff = result2.stdout
        if len(diff) > 6000:
            diff = diff[:6000] + "\n... (diff truncated)"
        return diff if diff.strip() else "No changes detected."
    except Exception as e:
        return f"ERROR getting diff: {e}"


def git_status(workspace_path: str) -> str:
    try:
        result = subprocess.run(
            ["git", "status", "--short"],
            cwd=workspace_path,
            capture_output=True,
            text=True,
            timeout=30,
        )
        return result.stdout if result.stdout.strip() else "Working tree clean."
    except Exception as e:
        return f"ERROR getting status: {e}"


# ── Tool dispatch map ─────────────────────────────────────────────────────────

TOOL_FUNCTIONS = {
    "read_file": read_file,
    "write_file": write_file,
    "list_files": list_files,
    "search_code": search_code,
    "run_command": run_command,
    "git_diff": git_diff,
    "git_status": git_status,
}


def dispatch(tool_name: str, tool_input: dict, workspace_path: str) -> str:
    """Execute a tool by name with its input dict. Returns result string."""
    fn = TOOL_FUNCTIONS.get(tool_name)
    if fn is None:
        return f"ERROR: Unknown tool: {tool_name}"
    # Inject workspace_path into all calls
    return fn(**tool_input, workspace_path=workspace_path)


# ── Anthropic tool schemas ────────────────────────────────────────────────────

TOOL_SCHEMAS = [
    {
        "name": "read_file",
        "description": "Read the contents of a file in the repository. Returns the file contents with line numbers. Use line and count to read a specific range.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {
                    "type": "string",
                    "description": "Relative path to the file from the repo root"
                },
                "line": {
                    "type": "integer",
                    "description": "Starting line number (1-based). Defaults to 1.",
                    "default": 1
                },
                "count": {
                    "type": "integer",
                    "description": "Number of lines to read. Defaults to 0 (read all).",
                    "default": 0
                }
            },
            "required": ["path"]
        }
    },
    {
        "name": "write_file",
        "description": "Write or overwrite a file in the repository. Creates parent directories as needed.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {
                    "type": "string",
                    "description": "Relative path to the file from the repo root"
                },
                "content": {
                    "type": "string",
                    "description": "Full content to write to the file"
                }
            },
            "required": ["path", "content"]
        }
    },
    {
        "name": "list_files",
        "description": "List files and directories in the repository, showing the tree structure.",
        "input_schema": {
            "type": "object",
            "properties": {
                "directory": {
                    "type": "string",
                    "description": "Relative path to the directory to list (use '.' for root)"
                }
            },
            "required": ["directory"]
        }
    },
    {
        "name": "search_code",
        "description": "Search for a pattern across all files in the repository. Returns matching lines with file paths and line numbers.",
        "input_schema": {
            "type": "object",
            "properties": {
                "pattern": {
                    "type": "string",
                    "description": "Text pattern to search for (case-insensitive)"
                },
                "file_glob": {
                    "type": "string",
                    "description": "Glob pattern to filter files (e.g. '**/*.py', '**/*.ts'). Defaults to all files.",
                    "default": "**/*"
                }
            },
            "required": ["pattern"]
        }
    },
    {
        "name": "run_command",
        "description": "Run a shell command in the repository root. Use this to run tests, linters, install dependencies, etc.",
        "input_schema": {
            "type": "object",
            "properties": {
                "command": {
                    "type": "string",
                    "description": "Shell command to run (e.g. 'pytest tests/', 'npm test', 'python -m py_compile src/app.py')"
                },
                "timeout": {
                    "type": "integer",
                    "description": "Timeout in seconds (default 60)",
                    "default": 60
                }
            },
            "required": ["command"]
        }
    },
    {
        "name": "git_diff",
        "description": "Show the current git diff — what has changed since the last commit.",
        "input_schema": {
            "type": "object",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "git_status",
        "description": "Show the current git status — which files are modified, added, or untracked.",
        "input_schema": {
            "type": "object",
            "properties": {},
            "required": []
        }
    },
]
