module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    // react-native-worklets/plugin deve ser o último (requisito do Reanimated v4).
    plugins: ['react-native-worklets/plugin'],
  };
};
