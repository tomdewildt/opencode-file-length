import { describe, expect, it } from "bun:test";

import { registerFakeHooks } from "../fixtures/hooks.ts";

const NOTE =
  '<file-length hook="tomdewildt.file-length" file="src/a.ts" lines="612" limit="500">\n' +
  "This file is too long: split it into smaller modules.\n" +
  "</file-length>";

describe("registerHooks", () => {
  it("appends a note for a long file after an edit", async () => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks();
    service.longFiles = [{ file: "/project/src/a.ts", lineCount: 612 }];

    // Act
    const content = await sendHookEvent({
      tool: "edit",
      input: { path: "src/a.ts" },
      result: { output: {}, content: "Edited." },
    });

    // Assert
    expect(content).toBe(`Edited.\n\n${NOTE}`);
    expect(service.findLongFilesRequests).toEqual([{ files: ["/project/src/a.ts"], sessionID: "session", limit: 500 }]);
  });

  it.each([
    ["edit", { path: "src/a.ts" }, {}, undefined, ["/project/src/a.ts"]],
    ["write", { path: "src/a.ts" }, { target: "/project/src/b.ts" }, undefined, ["/project/src/b.ts"]],
    ["write", { path: "src/a.ts" }, {}, undefined, ["/project/src/a.ts"]],
    [
      "patch",
      {},
      {},
      {
        files: [
          { file: "src/a.ts", status: "added" },
          { file: "src/b.ts", status: "modified" },
          { file: "src/c.ts", status: "deleted" },
        ],
      },
      ["/project/src/a.ts", "/project/src/b.ts"],
    ],
  ] as const)("checks the files a %s changed", async (tool, input, output, metadata, expectedFiles) => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks();

    // Act
    await sendHookEvent({ tool, input, result: { output, metadata, content: "" } });

    // Assert
    expect(service.findLongFilesRequests.map(({ files }) => files)).toEqual([expectedFiles]);
  });

  it("appends one block per long file, each as its own text part", async () => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks({ limit: 400 });
    service.longFiles = [
      { file: "/project/src/a.ts", lineCount: 612 },
      { file: "/project/src/b.ts", lineCount: 401 },
    ];

    // Act
    const content = await sendHookEvent({
      tool: "patch",
      input: {},
      result: {
        output: {},
        metadata: { files: [{ file: "src/a.ts", status: "modified" }] },
        content: [{ type: "text", text: "Patched." }],
      },
    });

    // Assert
    expect(content).toEqual([
      { type: "text", text: "Patched." },
      {
        type: "text",
        text: NOTE.replace('limit="500"', 'limit="400"'),
      },
      {
        type: "text",
        text:
          '<file-length hook="tomdewildt.file-length" file="src/b.ts" lines="401" limit="400">\n' +
          "This file is too long: split it into smaller modules.\n" +
          "</file-length>",
      },
    ]);
  });

  it("escapes the path in the note", async () => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks();
    service.longFiles = [{ file: '/project/src/a "&<b>".ts', lineCount: 612 }];

    // Act
    const content = await sendHookEvent({
      tool: "edit",
      input: { path: 'src/a "&<b>".ts' },
      result: { output: {}, content: "" },
    });

    // Assert
    expect(content).toContain('file="src/a &quot;&amp;&lt;b>&quot;.ts"');
  });

  it("leaves the result untouched when no file is too long", async () => {
    // Arrange
    const { sendHookEvent } = await registerFakeHooks();

    // Act
    const content = await sendHookEvent({
      tool: "edit",
      input: { path: "src/a.ts" },
      result: { output: {}, content: "Edited." },
    });

    // Assert
    expect(content).toBe("Edited.");
  });

  it.each([
    ["the tool failed", { tool: "edit", status: "error" }, {}],
    ["the tool does not edit files", { tool: "read", status: "completed" }, {}],
    ["the hook is disabled", { tool: "edit", status: "completed" }, { hooks: { edit: { disabled: true } } }],
  ] as const)("does not check anything when %s", async (_case, { tool, status }, rawOptions) => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks(rawOptions);

    // Act
    await sendHookEvent({ tool, input: { path: "src/a.ts" }, result: { output: {}, content: "" } }, status);

    // Assert
    expect(service.findLongFilesRequests).toEqual([]);
  });

  it("keeps the edit's result when the check fails", async () => {
    // Arrange
    const { service, sendHookEvent } = await registerFakeHooks();
    service.error = new Error("Unexpected failure");

    // Act
    const content = await sendHookEvent({
      tool: "edit",
      input: { path: "src/a.ts" },
      result: { output: {}, content: "Edited." },
    });

    // Assert
    expect(content).toBe("Edited.");
  });
});
