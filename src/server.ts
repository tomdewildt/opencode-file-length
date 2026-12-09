import { readFile } from "node:fs/promises";

import { Plugin } from "@opencode/plugin";

import { DEFAULT_HOOK_DEFINITIONS, registerHooks } from "./hooks/registry.ts";
import { parseOptions } from "./options.ts";
import { PLUGIN_ID } from "./plugin.ts";
import { OpencodeFileLengthService } from "./service.ts";

export default Plugin.define({
  id: PLUGIN_ID,
  async setup(ctx) {
    const options = parseOptions(ctx.options);
    if (!options.enabled) {
      return;
    }

    const service = new OpencodeFileLengthService((file) => readFile(file, "utf8"));
    const registration = await registerHooks(
      DEFAULT_HOOK_DEFINITIONS,
      ctx.location.directory,
      options,
      ctx.tool,
      service,
    );

    return () => registration.dispose();
  },
});
