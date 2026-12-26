import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AddVehicleScreen from '../screens/AddVehicleScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DriverPerformanceScreen from '../screens/DriverPerformanceScreen';
import FuelMaintenanceScreen from '../screens/FuelMaintenanceScreen';
import MapScreen from '../screens/MapScreen';
import TripsScreen from '../screens/TripsScreen';
import theme from '../theme/theme';

const Stack = createNativeStackNavigator();

export default function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Map" component={MapScreen} />
      <Stack.Screen name="Trips" component={TripsScreen} />
      <Stack.Screen name="Drivers" component={DriverPerformanceScreen} />
      <Stack.Screen name="Fuel" component={FuelMaintenanceScreen} />
      <Stack.Screen name="AddVehicle" component={AddVehicleScreen} />
    </Stack.Navigator>
  );
}
