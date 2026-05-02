const { withInfoPlist } = require("expo/config-plugins");

module.exports = function withPcmAudio(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.UIBackgroundModes = Array.from(
      new Set([...(cfg.modResults.UIBackgroundModes ?? []), "audio"])
    );
    return cfg;
  });
};
