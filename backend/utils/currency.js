/**
 * Indian Rupee Currency Formatter
 * Examples: ₹10,00,000, ₹2,50,000, ₹75,000
 */

function formatINR(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return '₹0';
  const num = Number(amount);
  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const [integerPart, decimalPart] = absNum.toFixed(2).split('.');

  // Indian number system grouping: last 3 digits, then groups of 2
  let lastThree = integerPart.substring(integerPart.length - 3);
  const otherNumbers = integerPart.substring(0, integerPart.length - 3);

  let formatted = '';
  if (otherNumbers !== '') {
    formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  } else {
    formatted = lastThree;
  }

  // If ends with .00, can omit decimals for clean display
  const decimalStr = decimalPart === '00' ? '' : `.${decimalPart}`;
  return `${isNegative ? '-' : ''}₹${formatted}${decimalStr}`;
}

function parseINR(formattedStr) {
  if (typeof formattedStr === 'number') return formattedStr;
  if (!formattedStr) return 0;
  const clean = String(formattedStr).replace(/[₹,\s]/g, '');
  return parseFloat(clean) || 0;
}

module.exports = {
  formatINR,
  parseINR
};
