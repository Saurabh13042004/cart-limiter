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
