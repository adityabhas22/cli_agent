import { exec } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const WORKSPACE_ROOT = path.resolve(__dirname, "..");

const MAX_TOOL_OUTPUT = 16000;

function toWorkspacePath(inputPath = ".") {
  const resolved = path.resolve(WORKSPACE_ROOT, String(inputPath));
  if (resolved !== WORKSPACE_ROOT && !resolved.startsWith(WORKSPACE_ROOT + path.sep)) {
    throw new Error(`Path escapes workspace: ${inputPath}`);
  }
  return resolved;
}

function truncate(text, max = MAX_TOOL_OUTPUT) {
  const value = String(text ?? "");
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\n... [truncated ${value.length - max} chars]`;
}

function parseArgs(args) {
  if (args == null || typeof args === "object") return args ?? {};
  const text = String(args).trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { value: text };
  }
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, "\"")
    .replace(/\s+/g, " ")
    .trim();
}

function isUnsafeCommand(cmd) {
  const blocked = [
    /\brm\s+-rf\b/,
    /\bsudo\b/,
    /\bchmod\s+777\b/,
    /\bchown\b/,
    /\bgit\s+push\b/,
    /\bgit\s+reset\b/,
    /\bgit\s+checkout\b/,
    /\bcurl\b.*\|\s*(sh|bash|zsh)\b/,
    /\bwget\b.*\|\s*(sh|bash|zsh)\b/
  ];
  return blocked.some((pattern) => pattern.test(cmd));
}

async function fetchUrl(args) {
  const { url } = parseArgs(args);
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new Error("fetch_url requires an http(s) url");
  }

  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 ScalerAgentCLI/1.0"
    },
    signal: AbortSignal.timeout(15000)
  });

  const raw = await response.text();
  const title = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  return truncate(
    JSON.stringify(
      {
        status: response.status,
        url: response.url,
        title,
        text: htmlToText(raw).slice(0, 14000)
      },
      null,
      2
    )
  );
}

async function listFiles(args) {
  const { path: requestedPath = "." } = parseArgs(args);
  const dir = toWorkspacePath(requestedPath);
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .map((entry) => `${entry.isDirectory() ? "dir " : "file"} ${entry.name}`)
    .sort()
    .join("\n");
}

async function readFile(args) {
  const { path: requestedPath = parseArgs(args).value } = parseArgs(args);
  const filePath = toWorkspacePath(requestedPath);
  return truncate(await fs.readFile(filePath, "utf8"));
}

async function writeFile(args) {
  const { path: requestedPath, content } = parseArgs(args);
  if (!requestedPath) throw new Error("write_file requires path");
  if (typeof content !== "string") throw new Error("write_file requires string content");
  const filePath = toWorkspacePath(requestedPath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf8");
  return `Wrote ${requestedPath} (${content.length} chars)`;
}

async function ensureDir(args) {
  const { path: requestedPath = parseArgs(args).value } = parseArgs(args);
  if (!requestedPath) throw new Error("ensure_dir requires path");
  const dir = toWorkspacePath(requestedPath);
  await fs.mkdir(dir, { recursive: true });
  return `Created directory ${requestedPath}`;
}

async function runCommand(args) {
  const { cmd } = parseArgs(args);
  if (!cmd) throw new Error("run_command requires cmd");
  if (isUnsafeCommand(cmd)) throw new Error(`Blocked unsafe command: ${cmd}`);

  return new Promise((resolve) => {
    exec(
      cmd,
      {
        cwd: WORKSPACE_ROOT,
        timeout: 30000,
        maxBuffer: 1024 * 1024,
        shell: process.env.SHELL || "/bin/zsh"
      },
      (error, stdout, stderr) => {
        resolve(
          truncate(
            JSON.stringify(
              {
                exitCode: error?.code ?? 0,
                stdout,
                stderr
              },
              null,
              2
            )
          )
        );
      }
    );
  });
}

export const toolMap = {
  fetch_url: fetchUrl,
  list_files: listFiles,
  read_file: readFile,
  write_file: writeFile,
  ensure_dir: ensureDir,
  run_command: runCommand
};

export async function callTool(name, args) {
  const tool = toolMap[name];
  if (!tool) throw new Error(`Tool not available: ${name}`);
  return tool(args);
}
