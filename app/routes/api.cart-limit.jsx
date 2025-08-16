import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// POST - Validate cart against shop limits
export const action = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;
    const data = await request.json();
    const cartItems = data.cartItems || [];

    // Fetch all active cart limits from DB
    const cartLimits = await prisma.cartLimit.findMany({
      where: { 
        shopId: shop,
        // Check if limit is active (within date range if specified)
        OR: [
          { startDate: null },
          { startDate: { lte: new Date() } }
        ],
        AND: [
          {
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } }
            ]
          }
        ]
      }
    });

    if (!cartLimits.length) {
      return json({ valid: true, message: "No limits configured" });
    }

    // Calculate cart totals
    let totalQuantity = 0;
    let totalValue = 0; // in cents
    let totalWeight = 0;

    for (const item of cartItems) {
      totalQuantity += item.quantity || 0;
      totalValue += (item.quantity || 0) * (item.price || 0); // price should be in cents
      totalWeight += (item.quantity || 0) * (item.weight || 0);
    }

    // Check each cart limit
    for (const limit of cartLimits) {
      let error = null;

      switch (limit.limitType) {
        case 'total_quantity':
          if (limit.minQty && totalQuantity < limit.minQty) {
            error = limit.minQtyMsg
              .replace('{{minimum_cart_quantity}}', limit.minQty)
              .replace('{{current_cart_quantity}}', totalQuantity);
          }
          if (limit.maxQty && totalQuantity > limit.maxQty) {
            error = limit.maxQtyMsg
              .replace('{{maximum_cart_quantity}}', limit.maxQty)
              .replace('{{current_cart_quantity}}', totalQuantity);
          }
          break;

        case 'total_value':
          const minValue = limit.minValue || 0;
          const maxValue = limit.maxValue || Infinity;
          
          if (totalValue < minValue) {
            error = limit.minValueMsg
              .replace('{{minimum_cart_value}}', (minValue / 100).toFixed(2))
              .replace('{{currency}}', limit.currency || 'USD')
              .replace('{{current_cart_value}}', (totalValue / 100).toFixed(2));
          }
          if (totalValue > maxValue) {
            error = limit.maxValueMsg
              .replace('{{maximum_cart_value}}', (maxValue / 100).toFixed(2))
              .replace('{{currency}}', limit.currency || 'USD')
              .replace('{{current_cart_value}}', (totalValue / 100).toFixed(2));
          }
          break;

        case 'total_weight':
          const minWeight = limit.minWeight || 0;
          const maxWeight = limit.maxWeight || Infinity;
          
          if (totalWeight < minWeight) {
            error = limit.minWeightMsg
              .replace('{{minimum_cart_weight}}', minWeight)
              .replace('{{weight_unit}}', limit.weightUnit || 'kg')
              .replace('{{current_cart_weight}}', totalWeight.toFixed(2));
          }
          if (totalWeight > maxWeight) {
            error = limit.maxWeightMsg
              .replace('{{maximum_cart_weight}}', maxWeight)
              .replace('{{weight_unit}}', limit.weightUnit || 'kg')
              .replace('{{current_cart_weight}}', totalWeight.toFixed(2));
          }
          break;
      }

      // If we found an error, return it
      if (error) {
        return json({ 
          valid: false, 
          error,
          limitType: limit.limitType,
          limitName: limit.limitName,
          contactButtonText: limit.contactButtonText,
          contactButtonMsg: limit.contactButtonMsg
        });
      }
    }

    // All limits passed
    return json({ valid: true, message: "Cart is valid" });

  } catch (error) {
    console.error("Cart validation error:", error);
    
    // Check if it's a redirect response (authentication required)
    if (error instanceof Response && error.status === 302) {
      throw error; // Re-throw redirect responses
    }
    
    return json({ 
      valid: false, 
      error: "Validation service temporarily unavailable" 
    }, { status: 500 });
  }
};

// GET - Get active cart limits for a shop (for frontend to know what limits exist)
export const loader = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const cartLimits = await prisma.cartLimit.findMany({
      where: { 
        shopId: shop,
        // Only active limits
        OR: [
          { startDate: null },
          { startDate: { lte: new Date() } }
        ],
        AND: [
          {
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } }
            ]
          }
        ]
      },
      select: {
        id: true,
        limitName: true,
        limitType: true,
        minQty: true,
        maxQty: true,
        minValue: true,
        maxValue: true,
        minWeight: true,
        maxWeight: true,
        currency: true,
        weightUnit: true,
        contactButtonText: true,
        contactButtonMsg: true
      }
    });

    return json({ success: true, limits: cartLimits });
  } catch (error) {
    console.error("Error fetching cart limits:", error);
    
    if (error instanceof Response && error.status === 302) {
      throw error;
    }
    
    return json({ success: false, error: "Failed to fetch limits" }, { status: 500 });
  }
};
