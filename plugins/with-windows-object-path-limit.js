const { withAppBuildGradle } = require('expo/config-plugins');

const ARGUMENT = '-DCMAKE_OBJECT_PATH_MAX=250';
const DEFAULT_CONFIG = /^([ \t]*)defaultConfig \{\r?\n/m;

/** Adds the CMake argument to the app's build.gradle text. Adding it twice changes nothing. */
function addObjectPathLimit(gradle) {
  if (gradle.includes(ARGUMENT)) return gradle;
  if (!DEFAULT_CONFIG.test(gradle)) {
    throw new Error('with-windows-object-path-limit: no defaultConfig block in app/build.gradle');
  }
  return gradle.replace(
    DEFAULT_CONFIG,
    (line, indent) =>
      `${line}${indent}    externalNativeBuild { cmake { arguments "${ARGUMENT}" } }\n`,
  );
}

/**
 * Native Android builds on Windows fail when an object file's path passes 260 characters, and the
 * React Native build raises CMake's own limit past that. This puts it back to 250, so CMake
 * shortens long paths. Other systems, including EAS Build, are left alone.
 */
function withWindowsObjectPathLimit(config) {
  if (process.platform !== 'win32') return config;
  return withAppBuildGradle(config, (gradleConfig) => {
    gradleConfig.modResults.contents = addObjectPathLimit(gradleConfig.modResults.contents);
    return gradleConfig;
  });
}

module.exports = withWindowsObjectPathLimit;
module.exports.addObjectPathLimit = addObjectPathLimit;
