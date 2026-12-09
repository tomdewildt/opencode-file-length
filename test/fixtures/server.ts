import { writeFile } from "node:fs/promises";
import path from "node:path";

import { findToolString } from "../../src/hooks/hook.ts";
import plugin from "../../src/server.ts";
import type { OpencodeToolEvent } from "../../src/types.ts";
import { FakeOpencodeToolApi } from "./tool-api.ts";

const SERVER_CLEANUPS: Array<() => Promise<void> | void> = [];

// Rewrites an edited file, like a formatter plugin listed before this one in opencode.json.
export class FakeFormatter {
  readonly formatRequests: Array<string> = [];
  readonly formattedContentByPath = new Map<string, string>();

  readonly format = async (event: OpencodeToolEvent, projectDirectory: string): Promise<void> => {
    const file = findToolString(event.input, "path");
    const content = file === undefined ? undefined : this.formattedContentByPath.get(file);
    if (file === undefined || content === undefined) {
      return;
    }
    this.formatRequests.push(file);
    await writeFile(path.resolve(projectDirectory, file), content);
  };
}

export async function registerFakeServer(projectDirectory: string, rawOptions: unknown = {}) {
  const api = new FakeOpencodeToolApi();
  const formatter = new FakeFormatter();
  await api.hook("execute.after", (event) => formatter.format(event, projectDirectory));

  const cleanup = await plugin.setup({
    location: { directory: projectDirectory },
    options: rawOptions,
    tool: api.getApi(),
  } as unknown as Parameters<typeof plugin.setup>[0]);
  if (cleanup) {
    SERVER_CLEANUPS.push(cleanup);
  }
  return { formatter, sendHookEvent: api.sendHookEvent };
}

export function buildFakeStatements(lineCount: number): string {
  return Array.from({ length: lineCount }, (_, index) => `export const value${index} = ${index};\n`).join("");
}

export async function disposeServers(): Promise<void> {
  await Promise.all(SERVER_CLEANUPS.splice(0).map((cleanup) => cleanup()));
}
