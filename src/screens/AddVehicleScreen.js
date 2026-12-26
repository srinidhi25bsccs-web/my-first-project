import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppButton from '../components/AppButton';
import DismissKeyboardView from '../components/DismissKeyboardView';
import AppTextInput from '../components/AppTextInput';
import FormMessage from '../components/FormMessage';
import { useToast } from '../components/ToastProvider';
import { useVehicles } from '../context/VehicleContext';
import theme from '../theme/theme';
import { validateVehicleForm } from '../utils/validation';

const { colors, spacing, borderRadius, fontSizes } = theme;

const VEHICLE_TYPES = [
  'Car',
  'Van',
  'Truck',
  'Bus',
  'Cargo Van',
  'Electric Sedan',
  'Shuttle',
  'Box Truck',
];

const EMPTY_ERRORS = {
  vehicleNumber: '',
  vehicleName: '',
  vehicleType: '',
  form: '',
};

function buildInitialForm(vehicle) {
  if (!vehicle) {
    return {
      vehicleNumber: '',
      vehicleName: '',
      vehicleType: '',
      registrationNumber: '',
      assignedDriver: '',
    };
  }

  return {
    vehicleNumber: vehicle.vehicleNumber || '',
    vehicleName: vehicle.vehicleName || '',
    vehicleType: vehicle.vehicleType || '',
    registrationNumber: vehicle.registrationNumber || '',
    assignedDriver: vehicle.driverName || '',
  };
}

export default function AddVehicleScreen({ navigation, route }) {
  const existingVehicle = route?.params?.vehicle || null;
  const isEditing = Boolean(existingVehicle);
  const { addVehicle, updateVehicle, deleteVehicle } = useVehicles();
  const { showToast } = useToast();

  const [form, setForm] = useState(() => buildInitialForm(existingVehicle));
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  const vehicleTypes = form.vehicleType && !VEHICLE_TYPES.includes(form.vehicleType)
    ? [form.vehicleType, ...VEHICLE_TYPES]
    : VEHICLE_TYPES;

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '', form: '' }));
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete Vehicle',
      `Remove ${existingVehicle.vehicleNumber} (${existingVehicle.vehicleName}) from your fleet?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const removed = deleteVehicle(existingVehicle.id);
            showToast(
              removed
                ? `${existingVehicle.vehicleNumber} deleted from your fleet.`
                : 'Vehicle could not be deleted.',
              removed ? 'success' : 'error',
            );
            navigation.goBack();
          },
        },
      ],
    );

  const handleSave = () => {
    // Guard against double-taps / repeated submissions creating duplicates.
    if (savingRef.current) return;
    const result = validateVehicleForm(form);
    if (!result.isValid) {
      setErrors({
        vehicleNumber: result.vehicleNumber,
        vehicleName: result.vehicleName,
        vehicleType: result.vehicleType,
        form: 'Please fix the highlighted fields.',
      });
      showToast('Please fix the highlighted fields.', 'warning');
      return;
    }

    const values = {
      ...form,
      vehicleNumber: form.vehicleNumber.trim(),
      vehicleName: form.vehicleName.trim(),
    };

    savingRef.current = true;
    setIsSaving(true);

    try {
      const outcome = isEditing
        ? updateVehicle(existingVehicle.id, {
            vehicleNumber: values.vehicleNumber,
            vehicleName: values.vehicleName,
            vehicleType: values.vehicleType,
            registrationNumber: values.registrationNumber.trim(),
            driverName: values.assignedDriver.trim() || 'Unassigned',
          })
        : addVehicle(values);

      if (!outcome.ok) {
        setErrors({ ...EMPTY_ERRORS, form: outcome.error });
        showToast(outcome.error, 'error');
        return;
      }

      showToast(
        outcome.unchanged
          ? 'No changes to save.'
          : isEditing
            ? `${values.vehicleNumber} updated successfully.`
            : `${values.vehicleNumber} added to your fleet.`,
        'success',
      );
      navigation.goBack();
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <DismissKeyboardView>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>
                {isEditing ? 'Edit Vehicle' : 'Add Vehicle'}
              </Text>
              <Text style={styles.subtitle}>
                {isEditing
                  ? `Update details for ${existingVehicle.vehicleNumber}.`
                  : 'Register a new vehicle in your fleet.'}
              </Text>
            </View>

            <FormMessage message={errors.form} />

            <View style={styles.form}>
              <AppTextInput
                label="Vehicle Number"
                value={form.vehicleNumber}
                onChangeText={(value) => setField('vehicleNumber', value)}
                placeholder="FP-7401"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
                error={errors.vehicleNumber}
                accessibilityLabel="Vehicle Number"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Vehicle Name"
                value={form.vehicleName}
                onChangeText={(value) => setField('vehicleName', value)}
                placeholder="Mercedes Sprinter"
                autoCapitalize="words"
                returnKeyType="next"
                error={errors.vehicleName}
                accessibilityLabel="Vehicle Name"
              />

              <View style={styles.fieldSpacing}>
                <Text style={styles.label}>Vehicle Type</Text>
                <View style={styles.chips}>
                  {vehicleTypes.map((type) => {
                    const selected = form.vehicleType === type;
                    return (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.chip,
                          selected && styles.chipSelected,
                        ]}
                        onPress={() => setField('vehicleType', type)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            selected && styles.chipTextSelected,
                          ]}
                        >
                          {type}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {errors.vehicleType ? (
                  <Text style={styles.fieldError}>{errors.vehicleType}</Text>
                ) : null}
              </View>

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Registration Number"
                value={form.registrationNumber}
                onChangeText={(value) =>
                  setField('registrationNumber', value)
                }
                placeholder="CA-8FP-7401"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
                accessibilityLabel="Registration Number"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Assigned Driver"
                value={form.assignedDriver}
                onChangeText={(value) => setField('assignedDriver', value)}
                placeholder="Alex Morgan"
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={handleSave}
                accessibilityLabel="Assigned Driver"
              />

              <View style={styles.actions}>
                <AppButton
                  title={isEditing ? 'Save Changes' : 'Save Vehicle'}
                  onPress={handleSave}
                  disabled={isSaving}
                />

                <AppButton
                  title="Cancel"
                  variant="secondary"
                  onPress={() => navigation.goBack()}
                  style={styles.cancelButton}
                />

                {isEditing ? (
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={confirmDelete}
                    accessibilityRole="button"
                    accessibilityLabel="Delete vehicle"
                  >
                    <Text style={styles.deleteText}>Delete Vehicle</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </ScrollView>
        </DismissKeyboardView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    marginBottom: spacing.xl,
  },
  backText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    fontWeight: '600',
  },
  header: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSizes.xxl + 4,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginTop: spacing.sm,
  },
  form: {
    width: '100%',
  },
  fieldSpacing: {
    marginTop: spacing.lg,
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.text,
  },
  fieldError: {
    fontSize: fontSizes.xs,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  actions: {
    marginTop: spacing.xl + spacing.md,
  },
  cancelButton: {
    marginTop: spacing.md,
  },
  deleteButton: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerBackground,
  },
  deleteText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.danger,
  },
});
