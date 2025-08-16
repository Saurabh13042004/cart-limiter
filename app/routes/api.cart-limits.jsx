import { json } from "@remix-run/node";
import prisma from "../db.server";

// GET - Fetch cart limits for the extension
export const loader = async ({ request }) => {
  try {
    // Get the shop parameter from the URL
    const url = new URL(request.url);
    const shop = url.searchParams.get('shop') || "credenceapps.myshopify.com"; // fallback for testing

    console.log('Fetching cart limits for shop:', shop);

    // Fetch active cart limits from database
    const cartLimits = await prisma.cartLimit.findMany({
      where: { 
        shopId: shop,
        // Only get active limits (within date range if specified)
        OR: [
          { endDate: null }, // No end date
          { endDate: { gte: new Date() } } // End date is in the future
        ],
        startDate: { lte: new Date() } // Start date is in the past or today
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log('Found cart limits:', cartLimits.length);

    // Transform the limits for the extension
    const activeLimits = cartLimits.map(limit => ({
      id: limit.id,
      limitName: limit.limitName,
      limitType: limit.limitType,
      minValue: limit.minValue,
      maxValue: limit.maxValue,
      minQty: limit.minQty,
      maxQty: limit.maxQty,
      minWeight: limit.minWeight,
      maxWeight: limit.maxWeight,
      currency: limit.currency,
      weightUnit: limit.weightUnit,
      applyToCustomers: limit.applyToCustomers,
      customerTags: limit.customerTags,
      // Messages
      minQtyMsg: limit.minQtyMsg,
      maxQtyMsg: limit.maxQtyMsg,
      minValueMsg: limit.minValueMsg,
      maxValueMsg: limit.maxValueMsg,
      minWeightMsg: limit.minWeightMsg,
      maxWeightMsg: limit.maxWeightMsg,
    }));

    return json({ 
      success: true, 
      limits: activeLimits,
      shop: shop 
    });
  } catch (error) {
    console.error("Error fetching cart limits:", error);
    
    return json({ 
      success: false, 
      error: "Failed to fetch cart limits",
      limits: [] 
    }, { status: 500 });
  }
};

// POST - Validate cart against limits
export const action = async ({ request }) => {
  try {
    const body = await request.json();
    const { cart, shop = "credenceapps.myshopify.com" } = body;

    console.log('Validating cart for shop:', shop);
    console.log('Cart data:', cart);

    // Fetch active cart limits from database
    const cartLimits = await prisma.cartLimit.findMany({
      where: { 
        shopId: shop,
        // Only get active limits (within date range if specified)
        OR: [
          { endDate: null }, // No end date
          { endDate: { gte: new Date() } } // End date is in the future
        ],
        startDate: { lte: new Date() } // Start date is in the past or today
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log('Found cart limits for validation:', cartLimits.length);

    const errors = [];
    const warnings = [];

    // Calculate cart totals
    const totalQuantity = cart.items?.reduce((total, item) => total + (item.quantity || 0), 0) || cart.total_quantity || 0;
    const totalValue = cart.total_price || 0;
    const totalWeight = cart.total_weight || 0;

    console.log('Cart totals:', { totalQuantity, totalValue, totalWeight });

    // Validate against each limit
    for (const limit of cartLimits) {
      if (limit.limitType === "total_quantity") {
        // Check minimum quantity
        if (limit.minQty && totalQuantity < parseInt(limit.minQty)) {
          errors.push({
            message: limit.minQtyMsg?.replace('{{minimum_cart_quantity}}', limit.minQty) || 
                    `Your cart must contain at least ${limit.minQty} items`,
            type: 'quantity_min',
            limitId: limit.id
          });
        }

        // Check maximum quantity
        if (limit.maxQty && totalQuantity > parseInt(limit.maxQty)) {
          errors.push({
            message: limit.maxQtyMsg?.replace('{{maximum_cart_quantity}}', limit.maxQty) || 
                    `Your cart can contain a maximum of ${limit.maxQty} items`,
            type: 'quantity_max',
            limitId: limit.id
          });
        }
      }

      if (limit.limitType === "total_value") {
        // Check minimum value
        if (limit.minValue && totalValue < parseFloat(limit.minValue)) {
          errors.push({
            message: limit.minValueMsg?.replace('{{minimum_cart_value}}', limit.minValue).replace('{{currency}}', limit.currency) || 
                    `Your cart total must be at least ${limit.minValue} ${limit.currency}`,
            type: 'value_min',
            limitId: limit.id
          });
        }

        // Check maximum value
        if (limit.maxValue && totalValue > parseFloat(limit.maxValue)) {
          errors.push({
            message: limit.maxValueMsg?.replace('{{maximum_cart_value}}', limit.maxValue).replace('{{currency}}', limit.currency) || 
                    `Your cart total cannot exceed ${limit.maxValue} ${limit.currency}`,
            type: 'value_max',
            limitId: limit.id
          });
        }
      }

      if (limit.limitType === "total_weight") {
        // Check minimum weight
        if (limit.minWeight && totalWeight < parseFloat(limit.minWeight)) {
          errors.push({
            message: limit.minWeightMsg?.replace('{{minimum_cart_weight}}', limit.minWeight).replace('{{weight_unit}}', limit.weightUnit) || 
                    `Your cart weight must be at least ${limit.minWeight} ${limit.weightUnit}`,
            type: 'weight_min',
            limitId: limit.id
          });
        }

        // Check maximum weight
        if (limit.maxWeight && totalWeight > parseFloat(limit.maxWeight)) {
          errors.push({
            message: limit.maxWeightMsg?.replace('{{maximum_cart_weight}}', limit.maxWeight).replace('{{weight_unit}}', limit.weightUnit) || 
                    `Your cart weight cannot exceed ${limit.maxWeight} ${limit.weightUnit}`,
            type: 'weight_max',
            limitId: limit.id
          });
        }
      }
    }

    const isValid = errors.length === 0;

    console.log('Validation result:', { isValid, errors: errors.length, warnings: warnings.length });

    return json({
      success: true,
      valid: isValid,
      errors,
      warnings,
      totals: { totalQuantity, totalValue, totalWeight },
      limits: cartLimits.length
    });

  } catch (error) {
    console.error("Error validating cart:", error);
    
    return json({ 
      success: false, 
      valid: false,
      error: "Failed to validate cart",
      errors: [],
      warnings: []
    }, { status: 500 });
  }
};
