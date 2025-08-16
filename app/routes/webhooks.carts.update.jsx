import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { admin } = await authenticate.webhook(request);
  
  try {
    const payload = await request.json();
    const cart = payload;
    
    // Get cart limits from your database
    const cartLimits = await prisma.cartLimit.findMany({
      where: {
        shop: admin.shop.domain,
        // Add date/status filters as needed
      }
    });
    
    if (!cartLimits.length) {
      return json({ success: true });
    }
    
    // Calculate cart totals
    let totalQuantity = 0;
    let totalValue = 0;
    
    if (cart.line_items) {
      for (const item of cart.line_items) {
        totalQuantity += item.quantity;
        totalValue += (item.price * item.quantity);
      }
    }
    
    // Check limits and enforce
    for (const limit of cartLimits) {
      if (limit.limitType === 'total_quantity' && limit.maxQty) {
        if (totalQuantity > limit.maxQty) {
          // Reduce quantities proportionally to meet limit
          const reductionRatio = limit.maxQty / totalQuantity;
          
          for (const item of cart.line_items) {
            const newQuantity = Math.floor(item.quantity * reductionRatio);
            
            // Update cart item quantity via Admin API
            await admin.rest.resources.CartLineItem.save({
              session: admin.session,
              id: item.id,
              quantity: Math.max(1, newQuantity)
            });
          }
          
          console.log(`Cart quantity reduced from ${totalQuantity} to ${limit.maxQty}`);
        }
      }
      
      if (limit.limitType === 'total_value' && limit.maxValue) {
        if (totalValue > limit.maxValue) {
          // Similar logic for value limits
          console.log(`Cart value ${totalValue} exceeds limit ${limit.maxValue}`);
        }
      }
    }
    
    return json({ success: true });
    
  } catch (error) {
    console.error("Cart webhook error:", error);
    return json({ error: error.message }, { status: 500 });
  }
};
