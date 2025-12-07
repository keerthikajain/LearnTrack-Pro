const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('wasm')) {
  config.resolver.assetExts.push('wasm');
}

// Memory optimizations for Metro bundler
config.transformer = {
  ...config.transformer,
  minifierConfig: {
    ...config.transformer?.minifierConfig,
    keep_classnames: false,
    keep_fnames: false,
    mangle: {
      ...config.transformer?.minifierConfig?.mangle,
      keep_classnames: false,
      keep_fnames: false,
    },
  },
};

// Reduce cache size
config.cacheStores = config.cacheStores || [];
config.maxWorkers = 2; // Limit workers to reduce memory usage

module.exports = config;

