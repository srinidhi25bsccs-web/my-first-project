import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import AppButton from './AppButton';
import AppTextInput from './AppTextInput';
import FormMessage from './FormMessage';
import { useToast } from './ToastProvider';
import { useTrips } from '../context/TripContext';
import theme from '../theme/theme';
import { TRIP_STATUSES } from '../utils/tripUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;

function buildInitialForm(vehicles, defaults = {}) {
  const vehicle =
    vehicles.find((v) => v.id === defaults.vehicleID) || vehicles[0] || null;
  return {
    vehicleID: vehicle?.id || '',
    driverName: vehicle?.driverName || '',
    startLocation: '',
    endLocation: '',
    distanceTravelled: '',
    fuelConsumed: '',
    tripStatus: 'Completed',
  };
}

export default function TripFormModal({ visible, onClose, vehicles = [], defaults = {} }) {
  const { addTrip } = useTrips();
  const { showToast } = useToast();
  const [form, setForm] = useState(() => buildInitialForm(vehicles, defaults));
  const [errors, setErrors] = useState({});
  const saving = useRef(false);

  React.useEffect(() => {
    if (visible) {
      setForm(buildInitialForm(vehicles, defaults));
      setErrors({});
    }
  }, [visible]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '', form: '' }));
  };

  const selectVehicle = (vehicle) => {
    setForm((current) => ({
      ...current,
      vehicleID: vehicle.id,
      driverName: vehicle.driverName || current.driverName,
    }));
    setErrors((current) => ({ ...current, vehicleID: '' }));
  };

  const handleSave = async () => {
    if (saving.current) return;

    const nextErrors = {};
    if (!form.driverName.trim()) nextErrors.driverName = 'Driver name is required.';
    if (!form.startLocation.trim()) nextErrors.startLocation = 'Starting point is required.';
    if (!form.endLocation.trim()) nextErrors.endLocation = 'Destination is required.';
    const distance = Number(form.distanceTravelled);
    if (!form.distanceTravelled || !Number.isFinite(distance) || distance <= 0) {
      nextErrors.distanceTravelled = 'Enter a distance greater than 0 km.';
    }
    if (form.fuelConsumed !== '') {
      const fuel = Number(form.fuelConsumed);
      if (!Number.isFinite(fuel) || fuel < 0) {
        nextErrors.fuelConsumed = 'Fuel must be 0 or more litres.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors({ ...nextErrors, form: 'Please complete the required trip fields.' });
      return;
    }

    saving.current = true;
    try {
      const now = new Date();
      const durationMinutes = Math.round(35 + distance * 0.6);
      const endTime =
        form.tripStatus === 'In Progress'
          ? null
          : new Date(now.getTime() + durationMinutes * 60000).toISOString();

      const result = addTrip({
        vehicleID: form.vehicleID || null,
        driverName: form.driverName.trim(),
        startLocation: form.startLocation.trim(),
        endLocation: form.endLocation.trim(),
        startTime: now.toISOString(),
        endTime,
        distanceTravelled: distance,
        fuelConsumed: form.fuelConsumed === '' ? undefined : Number(form.fuelConsumed),
        tripStatus: form.tripStatus,
      });

      if (result.ok) {
        showToast('Trip added successfully.', 'success');
        onClose?.();
      } else {
        setErrors({ form: result.error });
        showToast(result.error || 'Unable to add trip.', 'error');
      }
    } finally {
      saving.current = false;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          style={styles.sheetWrapper}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.title}>Add New Trip</Text>
              <TouchableOpacity
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close trip form"
              >
                <Text style={styles.close}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
            >
              <FormMessage message={errors.form} />

              {vehicles.length > 0 ? (
                <View style={styles.field}>
                  <Text style={styles.label}>Vehicle</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {vehicles.map((vehicle) => {
                      const selected = form.vehicleID === vehicle.id;
                      return (
                        <TouchableOpacity
                          key={vehicle.id}
                          style={[styles.chip, selected && styles.chipSelected]}
                          onPress={() => selectVehicle(vehicle)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              selected && styles.chipTextSelected,
                            ]}
                          >
                            {vehicle.vehicleNumber}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              <AppTextInput
                label="Driver Name"
                value={form.driverName}
                onChangeText={(value) => setField('driverName', value)}
                placeholder="Alex Morgan"
                error={errors.driverName}
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Start Location"
                value={form.startLocation}
                onChangeText={(value) => setField('startLocation', value)}
                placeholder="San Francisco Depot"
                error={errors.startLocation}
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Destination"
                value={form.endLocation}
                onChangeText={(value) => setField('endLocation', value)}
                placeholder="Oakland Port"
                error={errors.endLocation}
              />

              <View style={styles.row}>
                <View style={styles.rowItem}>
                  <AppTextInput
                    label="Distance (km)"
                    value={form.distanceTravelled}
                    onChangeText={(value) =>
                      setField('distanceTravelled', value)
                    }
                    placeholder="85"
                    keyboardType="decimal-pad"
                    error={errors.distanceTravelled}
                  />
                </View>
                <View style={styles.rowItem}>
                  <AppTextInput
                    label="Fuel (L, optional)"
                    value={form.fuelConsumed}
                    onChangeText={(value) => setField('fuelConsumed', value)}
                    placeholder="Auto"
                    keyboardType="decimal-pad"
                    error={errors.fuelConsumed}
                  />
                </View>
              </View>

              <View style={styles.fieldSpacing}>
                <Text style={styles.label}>Trip Status</Text>
                <View style={styles.chips}>
                  {TRIP_STATUSES.map((status) => {
                    const selected = form.tripStatus === status;
                    return (
                      <TouchableOpacity
                        key={status}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => setField('tripStatus', status)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            selected && styles.chipTextSelected,
                          ]}
                        >
                          {status}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <AppButton
                title="Save Trip"
                onPress={handleSave}
                style={styles.saveButton}
              />
              <AppButton
                title="Cancel"
                variant="secondary"
                onPress={onClose}
                style={styles.cancelButton}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 9, 14, 0.78)',
    justifyContent: 'flex-end',
  },
  sheetWrapper: {
    width: '100%',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: fontSizes.xl,
    fontWeight: '700',
    color: colors.text,
  },
  close: {
    fontSize: fontSizes.lg,
    color: colors.mutedText,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  fieldSpacing: {
    marginTop: spacing.lg,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    marginTop: spacing.lg,
  },
  rowItem: {
    flex: 1,
    paddingRight: spacing.sm,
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
  saveButton: {
    marginTop: spacing.xl,
  },
  cancelButton: {
    marginTop: spacing.md,
  },
});
