# FleetPulse

## 1. APP NAME
**FleetPulse** (`com.fleetpulse.app`, v1.0.0)

---

## 2. DESCRIPTION
FleetPulse is a cross-platform mobile fleet management application built with React Native and Expo. It enables fleet managers and drivers to authenticate, register and monitor vehicles, track live locations on an interactive map, log and review trips, and manage fuel and maintenance records from a single dark-themed mobile interface.

---

## 3. 5 FEATURES
1. **Authentication & Onboarding** — Welcome, Login, and Register screens (`WelcomeScreen`, `LoginScreen`, `RegisterScreen`) managed via `AuthContext` and `AuthStack`.
2. **Fleet Dashboard & Vehicle Registration** — Overview of fleet vehicles with status grouping and a dedicated `AddVehicleScreen` backed by `VehicleContext` and `AsyncStorage`.
3. **Live Fleet Map & Location Tracking** — Interactive `MapScreen` and `FleetMap` component using `expo-location` to display vehicle positions.
4. **Trip Logging & History** — `TripsScreen` and `TripFormModal` powered by `TripContext` to record, view, and manage trip history.
5. **Fuel, Maintenance & Driver Performance** — Dedicated `FuelMaintenanceScreen` and `DriverPerformanceScreen` for tracking fuel efficiency, maintenance alerts, and driver metrics.

---

## 4. SEQUENCE OF CODING
1. **Project Initialization & Theme** — Configured Expo (`app.json`, `package.json`, `index.js`, `App.js`) and defined the dark UI theme in `src/theme/theme.js`.
2. **State Management (Context)** — Built `AuthContext.js`, `VehicleContext.js`, and `TripContext.js` with `AsyncStorage` persistence.
3. **Utilities & Sample Data** — Implemented helper modules (`dateUtils.js`, `fuelUtils.js`, `groupVehicles.js`, `location.js`, `statusColors.js`, `tripUtils.js`, `validation.js`) and sample datasets (`sampleTrips.js`, `sampleVehicles.js`).
4. **Reusable UI Components** — Created `AppButton`, `AppNavBar`, `AppTextInput`, `DismissKeyboardView`, `EmptyState`, `ErrorBanner`, `FleetMap`, `FormMessage`, `ToastProvider`, `TripFormModal`, and `VehicleCard`.
5. **Navigation & Screens** — Wired `AuthStack.js` and `AppStack.js` to all 9 screens (`WelcomeScreen`, `LoginScreen`, `RegisterScreen`, `DashboardScreen`, `AddVehicleScreen`, `MapScreen`, `TripsScreen`, `FuelMaintenanceScreen`, `DriverPerformanceScreen`).
6. **Testing & Build Configuration** — Added Jest unit/integration tests in `src/__tests__/` (`jest.config.js`, `jest.setup.js`) and configured `eas.json` for Android APK builds.

---

## 5. TECHNICAL ASPECTS
- **Framework:** React Native `0.88.2` with Expo `~58.1.5` and React `19.3.0`
- **Navigation:** `@react-navigation/native` and `@react-navigation/native-stack`
- **Storage & Security:** `@react-native-async-storage/async-storage` and `expo-crypto`
- **Location Services:** `expo-location` (`ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`)
- **Testing:** Jest (`jest-expo`) with test suites covering auth, date helpers, fuel utils, maintenance alerts, trip history, vehicle grouping, registration, status, and tracking
- **Build & Distribution:** Expo Application Services (EAS Build) configured via `eas.json` (`preview` profile generating Android `.apk`)

---

## 6. OUTCOMES
- A functional, dark-themed Android mobile application (`FleetPulse`) with complete navigation, local persistence, and location permissions.
- Automated test suite in `src/__tests__/` validating core business logic.
- A production-ready installable Android `.apk` generated via Expo EAS Build.

---

## 7. HOW IT REACHES END USER
1. **Cloud Build:** The project is built into an Android `.apk` using Expo EAS (`eas build -p android --profile preview`).
2. **Download & Share:** The generated `.apk` is downloaded from the EAS build link and can be uploaded to **Google Drive** or shared directly.
3. **Installation:** End users download the `.apk` on their Android device, allow installation from the browser/Drive if prompted, and install **FleetPulse** directly.

---

## 8. WORKFLOW
```text
Welcome / Login / Register (AuthStack)
        │
        ▼
   DashboardScreen (Fleet Overview)
     ├──► AddVehicleScreen (Register new vehicle)
     ├──► MapScreen (Live vehicle locations)
     ├──► TripsScreen (Log & view trips)
     ├──► FuelMaintenanceScreen (Fuel & maintenance alerts)
     └──► DriverPerformanceScreen (Driver metrics)
```

---

## 9. FEATURE ENHANCEMENT
- **Backend & Cloud Sync:** Replace local `AsyncStorage` with a real-time backend (e.g., Firebase or Supabase) for multi-device fleet syncing.
- **Push Notifications:** Add real-time alerts for maintenance due dates, geofence breaches, and trip completions.
- **Offline-First Queue:** Queue trip and fuel logs offline and sync automatically when connectivity returns.
- **Role-Based Access Control:** Separate views and permissions for Fleet Admins vs. Drivers.
- **Analytics Export:** Export trip, fuel, and driver performance reports as CSV/PDF.
