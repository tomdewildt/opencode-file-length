export type FileReader = (file: string) => Promise<string>;

export interface LongFile {
  file: string;
  lineCount: number;
}

export class OpencodeFileLengthService {
  readonly #readFile: FileReader;
  readonly #warnedFilesBySessionID = new Map<string, Set<string>>();

  constructor(readFile: FileReader) {
    this.#readFile = readFile;
  }

  async findLongFiles(files: ReadonlyArray<string>, sessionID: string, limit: number): Promise<Array<LongFile>> {
    const warnedFiles = this.#warnedFilesBySessionID.get(sessionID) ?? new Set<string>();
    this.#warnedFilesBySessionID.set(sessionID, warnedFiles);

    const longFiles: Array<LongFile> = [];
    for (const file of files) {
      const lineCount = await this.#readLineCount(file);
      if (lineCount === undefined) {
        continue;
      }
      if (lineCount <= limit) {
        warnedFiles.delete(file);
        continue;
      }
      if (!warnedFiles.has(file)) {
        warnedFiles.add(file);
        longFiles.push({ file, lineCount });
      }
    }
    return longFiles;
  }

  async #readLineCount(file: string): Promise<number | undefined> {
    const text = await this.#readFile(file).catch(() => undefined);
    if (text === undefined || text.includes("\0")) {
      return undefined;
    }
    return text.split("\n").length - 1;
  }
}
