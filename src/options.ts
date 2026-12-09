import { isJsonObject } from "./utils.ts";

const DEFAULT_LIMIT = 500;

export interface OpencodeFileLengthHookOverride {
  disabled?: boolean;
}

export interface OpencodeFileLengthOptions {
  enabled: boolean;
  limit: number;
  hooks: ReadonlyMap<string, OpencodeFileLengthHookOverride>;
}

export function parseOptions(raw: unknown): OpencodeFileLengthOptions {
  const options = isJsonObject(raw) ? raw : {};

  return {
    enabled: options.enabled !== false,
    limit: parseLimit(options.limit),
    hooks: parseHookOverrides(options.hooks),
  };
}

function parseHookOverrides(value: unknown): ReadonlyMap<string, OpencodeFileLengthHookOverride> {
  const overrides = new Map<string, OpencodeFileLengthHookOverride>();
  for (const [name, entry] of Object.entries(isJsonObject(value) ? value : {})) {
    if (isJsonObject(entry)) {
      overrides.set(name, { disabled: entry.disabled === true });
    }
  }
  return overrides;
}

function parseLimit(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return DEFAULT_LIMIT;
  }
  return value;
}
