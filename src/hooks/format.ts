import path from "node:path";

import { PLUGIN_ID } from "../plugin.ts";
import type { LongFile } from "../service.ts";

export function formatLengthNote({ file, lineCount }: LongFile, directory: string, limit: number): string {
  const label = formatAttributeValue(path.relative(directory, file));
  return (
    `<file-length hook="${PLUGIN_ID}" file="${label}" lines="${lineCount}" limit="${limit}">\n` +
    "This file is too long: split it into smaller modules.\n" +
    "</file-length>"
  );
}

function formatAttributeValue(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}
