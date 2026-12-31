import { NavigationContainer, useIsFocused } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  BottomSheetProvider,
  BottomSheetScreen,
  useGlobalBottomSheet,
} from '@ryuwoong/react-native-bottomsheet';
import { GlobalDemo } from './GlobalDemo';
import { Details } from './Details';
import { Welcome } from './Welcome';

type Routes = { Home: undefined; Details: undefined };
const Stack = createNativeStackNavigator<Routes>();

function HomeScreen({ navigation }: NativeStackScreenProps<Routes, 'Home'>) {
  const globalSheet = useGlobalBottomSheet();
  const navigate = () => navigation.push('Details');
  const focused = useIsFocused();
  return (
    <BottomSheetScreen focused={focused}>
      <Welcome
        onNavigate={navigate}
        onGlobal={() =>
          void globalSheet.open(<GlobalDemo onNavigate={navigate} />)
        }
      />
    </BottomSheetScreen>
  );
}

function DetailsScreen({
  navigation,
}: NativeStackScreenProps<Routes, 'Details'>) {
  const focused = useIsFocused();
  return (
    <BottomSheetScreen focused={focused}>
      <Details goBack={() => navigation.goBack()} />
    </BottomSheetScreen>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetProvider
          defaultOptions={{ transition: 'push' }}
          defaultStyles={{ handleIndicator: { backgroundColor: '#99A8CF' } }}
        >
          <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Home" component={HomeScreen} />
              <Stack.Screen name="Details" component={DetailsScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </BottomSheetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
