// @ts-check
import { DiscountApplicationStrategy } from "@shopify/shopify-api/dist/ts/types.js";

/**
 * @typedef {import("../generated/api.js").RunInput} RunInput
 * @typedef {import("../generated/api.js").FunctionRunResult} FunctionRunResult
 * @typedef {import("../generated/api.js").CartOperation} CartOperation
 */

/**
 * @type {CartOperation[]}
 */
const EMPTY_DISCOUNT = {
  operations: [],
};

export function run(input) {
  const operations = input.cart.lines.reduce(
    (acc, line) => {
      const variantId = line.merchandise.id;
      // You can replace this with the actual logic to check product limits
      const hasLimit = false; 

      if (hasLimit) {
        const { quantity } = line;
        // Replace this with the actual limit
        const limit = 1; 

        if (quantity > limit) {
          const errorOperation = {
            update: {
              cartLineId: line.id,
              quantity: limit,
            },
          };
          acc.operations.push(errorOperation);
        }
      }

      return acc;
    },
    { operations: [] }
  );

  if (operations.operations.length > 0) {
    return {
      operations: operations.operations,
    };
  }

  return EMPTY_DISCOUNT;
}
