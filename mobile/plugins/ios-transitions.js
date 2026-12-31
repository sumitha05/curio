const { withDangerousMod } = require("expo/config-plugins");
const { mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

// Android's "ios_from_right" page slide is quick and stops abruptly. These files replace the ones in
// react-native-screens, so pages glide in and settle the way they do on an iPhone.
const slide = (from, to) => `<?xml version="1.0" encoding="utf-8"?>
<translate xmlns:android="http://schemas.android.com/apk/res/android"
    android:duration="450"
    android:interpolator="@interpolator/curio_ios"
    android:fromXDelta="${from}"
    android:toXDelta="${to}" />
`;
const files = {
  "interpolator/curio_ios.xml": `<?xml version="1.0" encoding="utf-8"?>
<pathInterpolator xmlns:android="http://schemas.android.com/apk/res/android"
    android:controlX1="0.32"
    android:controlY1="0.72"
    android:controlX2="0"
    android:controlY2="1" />
`,
  "anim/rns_ios_from_right_foreground_open.xml": slide("100%", "0%"),
  "anim/rns_ios_from_right_background_open.xml": slide("0%", "-30%"),
  "anim/rns_ios_from_right_foreground_close.xml": slide("0%", "100%"),
  "anim/rns_ios_from_right_background_close.xml": slide("-30%", "0%"),
};

module.exports = (config) =>
  withDangerousMod(config, [
    "android",
    (mod) => {
      const res = join(mod.modRequest.platformProjectRoot, "app/src/main/res");
      for (const [name, content] of Object.entries(files)) {
        mkdirSync(join(res, name, ".."), { recursive: true });
        writeFileSync(join(res, name), content);
      }
      return mod;
    },
  ]);
