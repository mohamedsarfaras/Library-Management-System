export const COUNTRIES = [
  { code: 'IN', name: 'India', dial: '+91', currency: 'INR', digits: 10 },
  { code: 'US', name: 'USA', dial: '+1', currency: 'USD', digits: 10 },
  { code: 'GB', name: 'UK', dial: '+44', currency: 'GBP', digits: 10 },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966', currency: 'SAR', digits: 9 },
  { code: 'AU', name: 'Australia', dial: '+61', currency: 'AUD', digits: 9 },
];

export const getCountry = (code) => COUNTRIES.find(c => c.code === code) || COUNTRIES[0];

export const isValidPhone = (phone, countryCode) => {
  if (!phone) return false;
  const country = getCountry(countryCode);
  // Basic check: must be exactly the required digits and only numbers
  const regex = new RegExp(`^\\d{${country.digits}}$`);
  return regex.test(phone.trim());
};

export const formatFullPhone = (phone, countryCode) => {
  const country = getCountry(countryCode);
  return `${country.dial}${phone.trim()}`;
};