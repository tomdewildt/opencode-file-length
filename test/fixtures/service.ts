import type { FileReader, LongFile, OpencodeFileLengthService } from "../../src/service.ts";

interface FindLongFilesRequest {
  files: ReadonlyArray<string>;
  sessionID: string;
  limit: number;
}

export class FakeFileReader {
  readonly readRequests: Array<string> = [];
  readonly contentByFile = new Map<string, string>();

  constructor(contentByFile: Readonly<Record<string, string>> = {}) {
    for (const [file, content] of Object.entries(contentByFile)) {
      this.contentByFile.set(file, content);
    }
  }

  readonly read: FileReader = async (file) => {
    this.readRequests.push(file);
    const content = this.contentByFile.get(file);
    if (content === undefined) {
      throw new Error(`ENOENT: no such file, open '${file}'`);
    }
    return content;
  };
}

export class FakeOpencodeFileLengthService {
  readonly findLongFilesRequests: Array<FindLongFilesRequest> = [];
  longFiles: Array<LongFile> = [];
  error: Error | undefined;

  getService(): OpencodeFileLengthService {
    return this as unknown as OpencodeFileLengthService;
  }

  async findLongFiles(files: ReadonlyArray<string>, sessionID: string, limit: number): Promise<Array<LongFile>> {
    this.findLongFilesRequests.push({ files, sessionID, limit });
    if (this.error) {
      throw this.error;
    }
    return this.longFiles;
  }
}

export function buildFakeText(lineCount: number): string {
  return "line\n".repeat(lineCount);
}
