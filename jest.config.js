module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-screens|react-native-safe-area-context|react-native-svg|react-native-markdown-display|react-native-image-picker|@bam\\.tech/react-native-image-resizer)/)',
  ],
};
