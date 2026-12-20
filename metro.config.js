const { getConfig } = require("expo/config");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// expo-sqlite on web runs SQLite compiled to WebAssembly in a worker.
config.resolver.assetExts.push("wasm");

// The web build bakes the app's version into a cached file, so a new version needs a new cache.
config.cacheVersion = `${config.cacheVersion}:${getConfig(__dirname).exp.version}`;

module.exports = withNativeWind(config, { input: "./src/global.css" });
