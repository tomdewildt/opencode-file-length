import { describe, expect, it } from "bun:test";

import { OpencodeFileLengthService } from "../src/service.ts";
import { buildFakeText, FakeFileReader } from "./fixtures/service.ts";

const LONG_FILE = "/project/long.ts";
const SHORT_FILE = "/project/short.ts";
const LIMIT = 500;

describe("OpencodeFileLengthService", () => {
  it("finds the files above the limit with their line count", async () => {
    // Arrange
    const reader = new FakeFileReader({ [LONG_FILE]: buildFakeText(612), [SHORT_FILE]: buildFakeText(500) });
    const service = new OpencodeFileLengthService(reader.read);

    // Act
    const longFiles = await service.findLongFiles([LONG_FILE, SHORT_FILE], "session", LIMIT);

    // Assert
    expect(longFiles).toEqual([{ file: LONG_FILE, lineCount: 612 }]);
  });

  it("finds a long file only once per session", async () => {
    // Arrange
    const reader = new FakeFileReader({ [LONG_FILE]: buildFakeText(612) });
    const service = new OpencodeFileLengthService(reader.read);
    await service.findLongFiles([LONG_FILE], "session", LIMIT);

    // Act
    const longFilesInSameSession = await service.findLongFiles([LONG_FILE], "session", LIMIT);
    const longFilesInNewSession = await service.findLongFiles([LONG_FILE], "other-session", LIMIT);

    // Assert
    expect(longFilesInSameSession).toEqual([]);
    expect(longFilesInNewSession).toEqual([{ file: LONG_FILE, lineCount: 612 }]);
  });

  it("finds a long file again after it was split below the limit and grew past it", async () => {
    // Arrange
    const reader = new FakeFileReader({ [LONG_FILE]: buildFakeText(612) });
    const service = new OpencodeFileLengthService(reader.read);
    await service.findLongFiles([LONG_FILE], "session", LIMIT);
    reader.contentByFile.set(LONG_FILE, buildFakeText(300));
    await service.findLongFiles([LONG_FILE], "session", LIMIT);
    reader.contentByFile.set(LONG_FILE, buildFakeText(501));

    // Act
    const longFiles = await service.findLongFiles([LONG_FILE], "session", LIMIT);

    // Assert
    expect(longFiles).toEqual([{ file: LONG_FILE, lineCount: 501 }]);
  });

  it.each([
    ["no trailing newline", "a\nb", 1],
    ["only blank lines", "\n\n\n", 3],
    ["Windows line endings", "a\r\nb\r\n", 2],
  ] as const)("counts newlines like wc -l for %s", async (_case, text, expected) => {
    // Arrange
    const reader = new FakeFileReader({ [LONG_FILE]: text });
    const service = new OpencodeFileLengthService(reader.read);

    // Act
    const longFiles = await service.findLongFiles([LONG_FILE], "session", 0);

    // Assert
    expect(longFiles).toEqual([{ file: LONG_FILE, lineCount: expected }]);
  });

  it.each([
    ["the file is missing", {}],
    ["the file is binary", { [LONG_FILE]: `${buildFakeText(600)}\0` }],
  ] as const)("skips a file when %s", async (_case, contentByFile) => {
    // Arrange
    const reader = new FakeFileReader(contentByFile);
    const service = new OpencodeFileLengthService(reader.read);

    // Act
    const longFiles = await service.findLongFiles([LONG_FILE], "session", LIMIT);

    // Assert
    expect(longFiles).toEqual([]);
  });
});
