import React, { useRef, useState } from 'react';
import {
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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import theme from '../theme/theme';
import { validateRegisterForm } from '../utils/validation';

const { colors, spacing, fontSizes } = theme;

const INITIAL_TOUCHED = {
  name: false,
  businessName: false,
  email: false,
  phone: false,
  password: false,
  confirmPassword: false,
};

export default function RegisterScreen({ navigation }) {
  const { register, error: authError, clearError } = useAuth();
  const { showToast } = useToast();
  const submitting = useRef(false);
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState(INITIAL_TOUCHED);

  const errors = validateRegisterForm({
    name,
    businessName,
    email,
    phone,
    password,
    confirmPassword,
  });

  const markTouched = (field) =>
    setTouched((current) => ({ ...current, [field]: true }));

  const updateField = (setter, field) => (value) => {
    setter(value);
    if (field) markTouched(field);
    clearError();
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (confirmPassword) markTouched('confirmPassword');
    clearError();
  };

  const handleRegister = async () => {
    if (!errors.isValid || submitting.current) return;
    submitting.current = true;

    try {
      const result = await register({
        name,
        businessName,
        email,
        phone,
        password,
      });

      if (result.ok) {
        showToast('Account created. Please log in.', 'success');
        navigation.navigate('Login', {
          notice: 'Account created. Please log in.',
        });
      } else {
        showToast(result.error || 'Registration failed.', 'error');
      }
    } finally {
      submitting.current = false;
    }
  };

  const toggle = (visible, onToggle) => (
    <TouchableOpacity
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={visible ? 'Hide password' : 'Show password'}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
    >
      <Text style={styles.toggleText}>{visible ? 'Hide' : 'Show'}</Text>
    </TouchableOpacity>
  );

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
              <Text style={styles.title}>Create your account</Text>
              <Text style={styles.subtitle}>
                Start managing your fleet in minutes.
              </Text>
            </View>

            <View style={styles.form}>
              <FormMessage message={authError} />

              <AppTextInput
                label="Name"
                value={name}
                onChangeText={updateField(setName)}
                onBlur={() => markTouched('name')}
                error={touched.name ? errors.name : undefined}
                placeholder="Alex Morgan"
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                accessibilityLabel="Name"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Business Name"
                value={businessName}
                onChangeText={updateField(setBusinessName)}
                onBlur={() => markTouched('businessName')}
                error={touched.businessName ? errors.businessName : undefined}
                placeholder="Metro Transit Co."
                autoCapitalize="words"
                autoComplete="organization"
                returnKeyType="next"
                accessibilityLabel="Business Name"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Email"
                value={email}
                onChangeText={updateField(setEmail)}
                onBlur={() => markTouched('email')}
                error={touched.email ? errors.email : undefined}
                placeholder="you@company.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                accessibilityLabel="Email"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Phone Number"
                value={phone}
                onChangeText={updateField(setPhone)}
                onBlur={() => markTouched('phone')}
                error={touched.phone ? errors.phone : undefined}
                placeholder="+1 (555) 000-0000"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                returnKeyType="next"
                accessibilityLabel="Phone Number"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Password"
                value={password}
                onChangeText={handlePasswordChange}
                onBlur={() => markTouched('password')}
                error={touched.password ? errors.password : undefined}
                placeholder="Create a password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                rightAccessory={toggle(showPassword, () =>
                  setShowPassword((current) => !current),
                )}
                accessibilityLabel="Password"
              />

              <AppTextInput
                containerStyle={styles.fieldSpacing}
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={updateField(setConfirmPassword, 'confirmPassword')}
                onBlur={() => markTouched('confirmPassword')}
                error={touched.confirmPassword ? errors.confirmPassword : undefined}
                placeholder="Re-enter your password"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={handleRegister}
                rightAccessory={toggle(showConfirmPassword, () =>
                  setShowConfirmPassword((current) => !current),
                )}
                accessibilityLabel="Confirm Password"
              />

              <AppButton
                title="Register"
                onPress={handleRegister}
                disabled={!errors.isValid}
                style={styles.registerButton}
              />
            </View>

            <TouchableOpacity
              style={styles.loginLink}
              onPress={() => navigation.navigate('Login')}
              accessibilityRole="link"
            >
              <Text style={styles.loginText}>
                Already have an account?{' '}
                <Text style={styles.loginHighlight}>Login</Text>
              </Text>
            </TouchableOpacity>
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
    marginBottom: spacing.xl,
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
  registerButton: {
    marginTop: spacing.xl + spacing.md,
  },
  toggleText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.secondaryLight,
  },
  loginLink: {
    marginTop: spacing.xl,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  loginText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
  },
  loginHighlight: {
    color: colors.secondaryLight,
    fontWeight: '700',
  },
});
