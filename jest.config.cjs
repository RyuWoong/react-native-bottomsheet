module.exports = {
  preset: '@react-native/jest-preset',
  resolver: 'react-native-reanimated/jest/resolver',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.cjs'],
  moduleNameMapper: {
    '^@ryuwoong/react-native-bottomsheet$': '<rootDir>/src/index.ts',
  },
  roots: ['<rootDir>/__tests__'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: ['module:@react-native/babel-preset'],
        plugins: ['react-native-worklets/plugin'],
      },
    ],
  },
  transformIgnorePatterns: [
    'node_modules/(?!\\.pnpm/|react-native(-reanimated|-worklets|-safe-area-context)?/|@react-native/)',
  ],
};
