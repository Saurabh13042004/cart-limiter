// @ts-check

/**
 * @typedef {import("../generated/api").CartValidationsGenerateRunInput} CartValidationsGenerateRunInput
 * @typedef {import("../generated/api").CartValidationsGenerateRunResult} CartValidationsGenerateRunResult
 */

/**
 * @param {CartValidationsGenerateRunInput} input
 * @returns {CartValidationsGenerateRunResult}
 */
export function cartValidationsGenerateRun(input) {
  // Hard-coded cart limits for demo (in production, this would come from metafields)
  const maxCartQuantity = 2; // Your "Demo-cart" limit: max 2 items
  const minCartQuantity = 1; // Your "Demo-cart" limit: min 1 item
  
  // Calculate total cart quantity
  const totalQuantity = input.cart.lines.reduce((total, line) => total + line.quantity, 0);
  
  console.log('Cart validation - Total quantity:', totalQuantity, 'Max allowed:', maxCartQuantity);
  
  const errors = [];
  
  // Check if cart exceeds maximum quantity
  if (totalQuantity > maxCartQuantity) {
    errors.push({
      message: `Your cart can contain a maximum of ${maxCartQuantity} items. Please remove ${totalQuantity - maxCartQuantity} item(s) to proceed.`,
      target: "cart",
    });
  }
  
  // Check if cart is below minimum quantity
  if (totalQuantity < minCartQuantity) {
    errors.push({
      message: `Your cart must contain at least ${minCartQuantity} items.`,
      target: "cart",
    });
  }
  
  console.log('Cart validation result:', { totalQuantity, errors: errors.length });
  
  return {
    operations: [
      {
        validationAdd: {
          errors
        }
      }
    ]
  };
};