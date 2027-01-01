const { withDangerousMod } = require("expo/config-plugins");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

// Makes the Run button in Xcode start the finished app. The debug one only works while `npm start` is running.
// `npm run ios` still starts the debug one.
module.exports = (config) =>
  withDangerousMod(config, [
    "ios",
    (mod) => {
      const file = join(mod.modRequest.platformProjectRoot, "Curio.xcodeproj/xcshareddata/xcschemes/Curio.xcscheme");
      const text = readFileSync(file, "utf8");
      const next = text.replace(/(<LaunchAction\s+buildConfiguration = ")\w+"/, '$1Release"');
      if (!next.includes("<LaunchAction")) throw new Error("ios-run-release: the scheme has changed");
      writeFileSync(file, next);
      return mod;
    },
  ]);
