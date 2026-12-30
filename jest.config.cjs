module.exports = {
  preset: '@react-native/jest-preset',
  resolver: 'react-native-reanimated/jest/resolver',
  moduleNameMapper: {
    '^@ryuwoong/react-native-bottomsheet$': '<rootDir>/src/index.ts',
  },
  roots: ['<rootDir>/__tests__'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      { presets: ['module:@react-native/babel-preset'] },
    ],
  },
  transformIgnorePatterns: [
    'node_modules/(?!\\.pnpm/|react-native(-reanimated|-worklets)?/|@react-native/)',
  ],
};
