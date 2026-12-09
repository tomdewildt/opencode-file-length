import { afterEach, describe, expect, it } from "bun:test";

import { writeFakeProject } from "./fixtures/project.ts";
import { buildFakeStatements, disposeServers, registerFakeServer } from "./fixtures/server.ts";

const FILE = "src/app.ts";
const EDIT_EVENT = { tool: "edit", input: { path: FILE }, result: { output: {}, content: "Edited." } } as const;

describe("server", () => {
  afterEach(disposeServers);

  it("reports an edit that leaves the file above the limit", async () => {
    // Arrange
    const projectDirectory = await writeFakeProject({ [FILE]: buildFakeStatements(612) });
    const { sendHookEvent } = await registerFakeServer(projectDirectory);

    // Act
    const content = await sendHookEvent({ ...EDIT_EVENT });

    // Assert
    expect(content).toBe(
      "Edited.\n\n" +
        `<file-length hook="tomdewildt.file-length" file="${FILE}" lines="612" limit="500">\n` +
        "This file is too long: split it into smaller modules.\n" +
        "</file-length>",
    );
  });

  it.each([
    ["the file is at the limit", buildFakeStatements(500), {}],
    ["the plugin is disabled", buildFakeStatements(612), { enabled: false }],
    ["the limit option is higher", buildFakeStatements(612), { limit: 700 }],
  ] as const)("says nothing when %s", async (_case, text, rawOptions) => {
    // Arrange
    const projectDirectory = await writeFakeProject({ [FILE]: text });
    const { sendHookEvent } = await registerFakeServer(projectDirectory, rawOptions);

    // Act
    const content = await sendHookEvent({ ...EDIT_EVENT });

    // Assert
    expect(content).toBe("Edited.");
  });

  it("reports a long file once per session", async () => {
    // Arrange
    const projectDirectory = await writeFakeProject({ [FILE]: buildFakeStatements(612) });
    const { sendHookEvent } = await registerFakeServer(projectDirectory);
    await sendHookEvent({ ...EDIT_EVENT });

    // Act
    const contentInSameSession = await sendHookEvent({ ...EDIT_EVENT });
    const contentInNewSession = await sendHookEvent({ ...EDIT_EVENT, sessionID: "other-session" });

    // Assert
    expect(contentInSameSession).toBe("Edited.");
    expect(contentInNewSession).toContain('lines="612"');
  });

  it("counts the file after a hook registered before it rewrote the file", async () => {
    // Arrange
    const projectDirectory = await writeFakeProject({ [FILE]: buildFakeStatements(500) });
    const { formatter, sendHookEvent } = await registerFakeServer(projectDirectory);
    formatter.formattedContentByPath.set(FILE, buildFakeStatements(521));

    // Act
    const content = await sendHookEvent({ ...EDIT_EVENT });

    // Assert
    expect(formatter.formatRequests).toEqual([FILE]);
    expect(content).toContain('lines="521"');
  });
});
