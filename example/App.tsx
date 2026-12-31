import { NavigationContainer, useIsFocused } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetScreen } from '@ryuwoong/react-native-bottomsheet';
import { Details } from './Details';
import { Welcome } from './Welcome';

type Routes = { Home: undefined; Details: undefined };
const Stack = createNativeStackNavigator<Routes>();

function HomeScreen({ navigation }: NativeStackScreenProps<Routes, 'Home'>) {
  const focused = useIsFocused();
  return (
    <BottomSheetScreen focused={focused}>
      <Welcome onNavigate={() => navigation.push('Details')} />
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
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Details" component={DetailsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
