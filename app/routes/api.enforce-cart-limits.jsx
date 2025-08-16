import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  
  try {
    // Get active cart limits
    const cartLimits = await prisma.cartLimit.findMany({
      where: {
        shop: admin.session.shop,
        // Add additional filters for active limits
      }
    });

    if (!cartLimits.length) {
      return json({ success: true, message: "No limits to enforce" });
    }

    // Get current cart data using Shopify Admin API
    const carts = await admin.rest.resources.Cart.all({
      session: admin.session,
      limit: 10 // Adjust as needed
    });

    let enforcedCount = 0;

    for (const cart of carts.data || []) {
      let cartModified = false;
      
      // Calculate cart totals
      let totalQuantity = 0;
      let totalValue = 0;
      
      if (cart.line_items) {
        for (const item of cart.line_items) {
          totalQuantity += item.quantity;
          totalValue += (item.price * item.quantity);
        }
      }

      // Apply quantity limits
      for (const limit of cartLimits) {
        if (limit.limitType === 'total_quantity' && limit.maxQty && totalQuantity > limit.maxQty) {
          // Reduce quantities proportionally
          const reductionRatio = limit.maxQty / totalQuantity;
          
          for (const item of cart.line_items) {
            const newQuantity = Math.max(1, Math.floor(item.quantity * reductionRatio));
            
            if (newQuantity !== item.quantity) {
              // Update cart line item
              await admin.rest.resources.CartLineItem.save({
                session: admin.session,
                cart_id: cart.id,
                id: item.id,
                quantity: newQuantity
              });
              cartModified = true;
            }
          }
        }
        
        if (limit.limitType === 'total_value' && limit.maxValue && totalValue > limit.maxValue) {
          // Remove items or reduce quantities to meet value limit
          let currentValue = totalValue;
          
          for (const item of cart.line_items.reverse()) {
            if (currentValue <= limit.maxValue) break;
            
            const itemValue = item.price * item.quantity;
            
            if (currentValue - itemValue >= 0) {
              // Remove entire item
              await admin.rest.resources.CartLineItem.delete({
                session: admin.session,
                cart_id: cart.id,
                id: item.id
              });
              currentValue -= itemValue;
              cartModified = true;
            } else {
              // Reduce quantity
              const maxAllowedQty = Math.floor((limit.maxValue - (currentValue - itemValue)) / item.price);
              if (maxAllowedQty > 0 && maxAllowedQty < item.quantity) {
                await admin.rest.resources.CartLineItem.save({
                  session: admin.session,
                  cart_id: cart.id,
                  id: item.id,
                  quantity: maxAllowedQty
                });
                cartModified = true;
              }
            }
          }
        }
      }
      
      if (cartModified) {
        enforcedCount++;
      }
    }

    return json({ 
      success: true, 
      message: `Limits enforced on ${enforcedCount} cart(s)`,
      enforcedCount 
    });

  } catch (error) {
    console.error("Error enforcing cart limits:", error);
    return json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
};
