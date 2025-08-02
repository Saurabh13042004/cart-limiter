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
  const errors = [];

  // We'll use hardcoded limits for now since Shopify Functions can't make HTTP requests
  // In a production app, you'd need to sync these limits via webhooks or app blocks
  const cartLimits = [
    {
      limitType: "total_quantity",
      minQty: 1,
      maxQty: 10,
      minQtyMsg: "Your cart must contain at least {{minimum_cart_quantity}} items",
      maxQtyMsg: "Your cart can contain a maximum of {{maximum_cart_quantity}} items"
    }
  ];

  // Calculate cart totals
  let totalQuantity = 0;

  for (const line of input.cart.lines) {
    totalQuantity += line.quantity;
  }

  // Apply cart limits
  for (const limit of cartLimits) {
    if (limit.limitType === "total_quantity") {
      // Check minimum quantity
      if (limit.minQty && totalQuantity < limit.minQty) {
        errors.push({
          message: limit.minQtyMsg.replace('{{minimum_cart_quantity}}', limit.minQty.toString()),
          target: "$.cart",
        });
      }

      // Check maximum quantity
      if (limit.maxQty && totalQuantity > limit.maxQty) {
        errors.push({
          message: limit.maxQtyMsg.replace('{{maximum_cart_quantity}}', limit.maxQty.toString()),
          target: "$.cart",
        });
      }
    }
  }

  const operations = [
    {
      validationAdd: {
        errors
      },
    },
  ];

  return { operations };
};