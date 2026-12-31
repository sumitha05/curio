const { withAppBuildGradle } = require("expo/config-plugins");

// Signs release builds with Curio's own key instead of the public test key.
// The key and its passwords stay outside the project. CURIO_SIGNING can point to another folder.
module.exports = (config) =>
  withAppBuildGradle(config, (gradle) => {
    let text = gradle.modResults.contents;
    const replace = (from, to) => {
      if (!from.test(text)) throw new Error(`release-signing: build.gradle has changed, no match for ${from}`);
      text = text.replace(from, to);
    };
    replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        release {
            def folder = new File(System.getenv("CURIO_SIGNING") ?: "\${System.getProperty('user.home')}/Documents/Curio signing key")
            def details = new File(folder, "signing.properties")
            if (details.exists()) {
                def props = new Properties()
                details.withInputStream { props.load(it) }
                storeFile new File(folder, props.storeFile)
                storePassword props.storePassword
                keyAlias props.keyAlias
                keyPassword props.keyPassword
            }
        }
`,
    );
    replace(/(release \{\n(?:\s*\/\/.*\n)*\s*signingConfig signingConfigs\.)debug/, "$1release");
    gradle.modResults.contents = text;
    return gradle;
  });
