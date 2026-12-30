const expo = require('eslint-config-expo/flat');
module.exports = [
  ...expo,
  {
    ignores: [
      'lib/**',
      'example/.expo/**',
      'example/dist/**',
      'example/android/**',
      'example/ios/**',
    ],
  },
];
