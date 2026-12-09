import type { OpencodeToolEvent } from "../../types.ts";
import { isJsonObject } from "../../utils.ts";
import { formatLengthNote } from "../format.ts";
import type { HookDefinition } from "../hook.ts";
import { findToolString } from "../hook.ts";

type EditedFilesFinder = (event: OpencodeToolEvent) => Array<string | undefined>;

const EDIT_TOOLS_BY_NAME: ReadonlyMap<string, EditedFilesFinder> = new Map([
  ["edit", ({ input }) => [findToolString(input, "path")]],
  ["write", ({ input, result }) => [findToolString(result.output, "target") ?? findToolString(input, "path")]],
  ["patch", ({ result }) => findFilesEditedByPatch(result.metadata)],
]);

export const edit: HookDefinition = {
  name: "edit",
  toolNames: [...EDIT_TOOLS_BY_NAME.keys()],
  findFiles: (event) => EDIT_TOOLS_BY_NAME.get(event.tool)?.(event) ?? [],
  sendRequest: async (files, event, options, directory, service) => {
    try {
      const longFiles = await service.findLongFiles(files, event.sessionID, options.limit);
      const notes = longFiles.map((longFile) => formatLengthNote(longFile, directory, options.limit));
      event.result = { ...event.result, content: buildToolResultContent(event.result.content, notes) };
    } catch {
      // The length check is best effort, never fail the edit that triggered it.
    }
  },
};

function findFilesEditedByPatch(metadata: unknown): Array<string | undefined> {
  const field = isJsonObject(metadata) ? metadata.files : undefined;
  const files: ReadonlyArray<unknown> = Array.isArray(field) ? field : [];
  return files
    .values()
    .filter((file) => findToolString(file, "status") !== "deleted")
    .map((file) => findToolString(file, "file"))
    .toArray();
}

function buildToolResultContent<C>(
  content: string | ReadonlyArray<C> | undefined,
  notes: ReadonlyArray<string>,
): string | ReadonlyArray<C | { type: "text"; text: string }> | undefined {
  if (notes.length === 0 || content === undefined) {
    return content;
  }
  if (typeof content === "string") {
    return content + notes.map((note) => `\n\n${note}`).join("");
  }
  return [...content, ...notes.map((note) => ({ type: "text" as const, text: note }))];
}
