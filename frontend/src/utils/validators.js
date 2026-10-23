import { isValidPhone, getCountry } from './phoneUtils';

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

export const isStrongEnoughPassword = (value) =>
  typeof value === 'string' && value.length >= 6;

export const isNonEmpty = (value) =>
  typeof value === 'string' && value.trim().length > 0;

export const validateSignIn = ({ email, password }) => {
  const errors = {};
  if (!isNonEmpty(email)) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email';
  if (!isNonEmpty(password)) errors.password = 'Password is required';
  return errors;
};

export const validateSignUp = ({ name, email, phone, countryCode, password, confirmPassword }) => {
  const errors = {};
  if (!isNonEmpty(name)) errors.name = 'Name is required';
  else if (name.trim().length < 2) errors.name = 'Name is too short';

  if (!isNonEmpty(email)) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email';

  if (!isNonEmpty(phone)) {
    errors.phone = 'Phone number is required';
  } else if (!isValidPhone(phone, countryCode)) {
    const country = getCountry(countryCode);
    errors.phone = `Enter a valid ${country.digits}-digit number`;
  }

  if (!isNonEmpty(password)) errors.password = 'Password is required';
  else if (!isStrongEnoughPassword(password))
    errors.password = 'Password must be at least 6 characters';

  if (!isNonEmpty(confirmPassword)) errors.confirmPassword = 'Confirm your password';
  else if (confirmPassword !== password)
    errors.confirmPassword = 'Passwords do not match';

  return errors;
};

export const hasErrors = (errors) => Object.keys(errors).length > 0;