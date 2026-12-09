import { describe, expect, it } from "bun:test";

import { parseOptions } from "../src/options.ts";

describe("parseOptions", () => {
  it("defaults to enabled with a limit of 500 and no hook overrides", () => {
    // Act
    const options = parseOptions(undefined);

    // Assert
    expect(options).toEqual({ enabled: true, limit: 500, hooks: new Map() });
  });

  it("reads enabled, limit and hook overrides", () => {
    // Act
    const options = parseOptions({ enabled: false, limit: 400, hooks: { edit: { disabled: true } } });

    // Assert
    expect(options).toEqual({ enabled: false, limit: 400, hooks: new Map([["edit", { disabled: true }]]) });
  });

  it.each([
    ["a string", "400"],
    ["a negative number", -1],
    ["a fraction", 400.5],
    ["infinity", Number.POSITIVE_INFINITY],
  ] as const)("falls back to the default limit for %s", (_case, limit) => {
    // Act
    const options = parseOptions({ limit });

    // Assert
    expect(options.limit).toBe(500);
  });
});
