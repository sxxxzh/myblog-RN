jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-blob-util', () => {
  const fetch = () => Promise.resolve({ path: () => '' })
  return {
    __esModule: true,
    default: {
      config: () => ({ fetch }),
      ios: { openDocument: () => Promise.resolve() },
      android: { actionViewIntent: () => Promise.resolve() },
      fs: {
        dirs: { DocumentDir: '' },
        exists: () => Promise.resolve(false),
        mkdir: () => Promise.resolve(),
        stat: () => Promise.resolve({ size: 0 }),
        cp: () => Promise.resolve(),
      },
      MediaCollection: {
        copyToMediaStore: () => Promise.resolve('content://mock'),
      },
    },
  }
})

jest.mock('react-native-video', () => 'Video')

jest.mock('react-native-image-picker', () => {
  return {
    __esModule: true,
    launchImageLibrary: () => Promise.resolve({ assets: [] }),
    launchCamera: () => Promise.resolve({ assets: [] }),
  }
})

jest.mock('@bam.tech/react-native-image-resizer', () => {
  return {
    __esModule: true,
    default: {
      createResizedImage: () => Promise.resolve({ uri: 'file://mock.jpg' }),
    },
  }
})

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    NavigationContainer: ({ children }) => children,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      replace: jest.fn(),
      setOptions: jest.fn(),
    }),
    useRoute: () => ({ params: { id: 'test-id' } }),
  };
});

jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => {
    const Screen = ({ children }) => (children == null ? null : children);
    const Navigator = ({ children }) => children;
    return { Screen, Navigator };
  },
}));
