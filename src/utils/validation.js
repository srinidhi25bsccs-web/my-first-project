const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[\d\s().-]+$/;
const MIN_PASSWORD_LENGTH = 6;

export function validateRequired(value, fieldName) {
  return value.trim() ? '' : `${fieldName} is required`;
}

export function validateEmail(email) {
  const value = email.trim();
  if (!value) return 'Email is required';
  return EMAIL_REGEX.test(value) ? '' : 'Enter a valid email address';
}

export function validatePassword(password) {
  if (!password) return 'Password is required';
  return password.length >= MIN_PASSWORD_LENGTH
    ? ''
    : `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Please confirm your password';
  return password === confirmPassword ? '' : 'Passwords do not match';
}

export function validatePhone(phone) {
  const value = phone.trim();
  if (!value) return 'Phone number is required';
  const digitCount = value.replace(/\D/g, '').length;
  return PHONE_REGEX.test(value) && digitCount >= 7 && digitCount <= 15
    ? ''
    : 'Enter a valid phone number';
}

export function validateLoginForm({ email, password }) {
  const errors = {
    email: validateEmail(email),
    password: validatePassword(password),
  };

  return {
    ...errors,
    isValid: Object.values(errors).every((error) => !error),
  };
}

export function validateRegisterForm({
  name,
  businessName,
  email,
  phone,
  password,
  confirmPassword,
}) {
  const errors = {
    name: validateRequired(name, 'Name'),
    businessName: validateRequired(businessName, 'Business name'),
    email: validateEmail(email),
    phone: validatePhone(phone),
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  };

  return {
    ...errors,
    isValid: Object.values(errors).every((error) => !error),
  };
}

/** Canonical form used to detect duplicate vehicle numbers per account. */
export function normalizeVehicleNumber(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');
}

export function validateVehicleForm({
  vehicleNumber,
  vehicleName,
  vehicleType,
}) {
  const errors = {
    vehicleNumber: validateRequired(vehicleNumber, 'Vehicle number'),
    vehicleName: validateRequired(vehicleName, 'Vehicle name'),
    vehicleType: validateRequired(vehicleType, 'Vehicle type'),
  };

  return {
    ...errors,
    isValid: Object.values(errors).every((error) => !error),
  };
}
