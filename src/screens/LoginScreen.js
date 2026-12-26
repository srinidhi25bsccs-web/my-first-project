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
import { validateLoginForm } from '../utils/validation';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function LoginScreen({ navigation, route }) {
  const { login, error: authError, clearError } = useAuth();
  const { showToast } = useToast();
  const submitting = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });

  const errors = validateLoginForm({ email, password });
  const markTouched = (field) =>
    setTouched((current) => ({ ...current, [field]: true }));

  const handleEmailChange = (value) => {
    setEmail(value);
    setSuccessMessage('');
    clearError();
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    setSuccessMessage('');
    clearError();
  };

  const handleLogin = async () => {
    if (!errors.isValid || submitting.current) return;
    submitting.current = true;

    try {
      const result = await login({ email, password });
      if (result.ok) {
        setSuccessMessage(`Signed in as ${result.user.businessName}`);
        showToast(`Welcome back, ${result.user.name}!`, 'success');
      } else {
        showToast(result.error || 'Login failed.', 'error');
      }
    } finally {
      submitting.current = false;
    }
  };

  const notice = route?.params?.notice;

  const passwordToggle = (
    <TouchableOpacity
      onPress={() => setShowPassword((current) => !current)}
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
    >
      <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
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
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Sign in to stay on top of your fleet.
              </Text>
            </View>

            <View style={styles.form}>
              <FormMessage message={authError} />
              <FormMessage message={successMessage || notice} type="success" />

              <AppTextInput
                label="Email"
                value={email}
                onChangeText={handleEmailChange}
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
                label="Password"
                value={password}
                onChangeText={handlePasswordChange}
                onBlur={() => markTouched('password')}
                error={touched.password ? errors.password : undefined}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                rightAccessory={passwordToggle}
                accessibilityLabel="Password"
              />

              <AppButton
                title="Login"
                onPress={handleLogin}
                disabled={!errors.isValid}
                style={styles.loginButton}
              />
            </View>

            <TouchableOpacity
              style={styles.registerLink}
              onPress={() => navigation.navigate('Register')}
              accessibilityRole="link"
            >
              <Text style={styles.registerText}>
                New here? <Text style={styles.registerHighlight}>Register</Text>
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
  loginButton: {
    marginTop: spacing.xl + spacing.md,
  },
  toggleText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.secondaryLight,
  },
  registerLink: {
    marginTop: spacing.xl,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  registerText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
  },
  registerHighlight: {
    color: colors.secondaryLight,
    fontWeight: '700',
  },
});
