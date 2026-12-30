// The native gesture runtime is only available on device.
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }) => children,
  usePanGesture: (config) => config,
}));
