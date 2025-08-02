import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// GET - Fetch all product limits for the shop
export const loader = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const limits = await prisma.productLimit.findMany({
      where: { shopId: shop },
      orderBy: { createdAt: 'desc' }
    });

    return json({ success: true, limits });
  } catch (error) {
    console.error("Error fetching product limits:", error);
    
    // Check if it's a redirect response (authentication required)
    if (error instanceof Response && error.status === 302) {
      throw error; // Re-throw redirect responses
    }
    
    return json({ success: false, error: "Failed to fetch limits" }, { status: 500 });
  }
};

// POST/PUT/DELETE - Handle create, update, delete operations
export const action = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const url = new URL(request.url);
    const method = request.method;
    const limitId = url.searchParams.get('id');

    let data;
    
    // Handle different content types
    const contentType = request.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await request.json();
    } else {
      // Handle FormData
      const formData = await request.formData();
      data = Object.fromEntries(formData);
    }

    switch (method) {
      case 'POST': {
        // CREATE - Create new product limit
        const newLimit = await prisma.productLimit.create({
          data: {
            limitName: data.limitName,
            applyTo: data.applyTo,
            minQty: parseInt(data.minQty),
            maxQty: parseInt(data.maxQty),
            sellInMultiples: data.sellInMultiples === 'true' || data.sellInMultiples === true,
            applyToEachVariant: data.applyToEachVariant === 'true' || data.applyToEachVariant === true,
            productGids: JSON.stringify(data.productGids || []),
            startDate: data.startDate ? new Date(data.startDate) : null,
            endDate: data.endDate && data.setEndDate ? new Date(data.endDate) : null,
            notifyWhen: data.notifyWhen || 'reached',
            rePurchaseLimit: data.rePurchaseLimit || 'none',
            contactButtonText: data.contactButtonText || 'Contact us',
            contactButtonMsg: data.contactButtonMsg || 'Please contact us for bulk orders',
            minQtyMsg: data.minQtyMsg || 'You must select at least {{minimum_product_quantity}} products',
            maxQtyMsg: data.maxQtyMsg || 'You can only select a maximum of {{maximum_product_quantity}} products',
            minWeightMsg: data.minWeightMsg || 'You must select at least {{minimum_product_weight}} {{weight_unit}}',
            maxWeightMsg: data.maxWeightMsg || 'You can only select a maximum of {{maximum_product_weight}} {{weight_unit}}',
            breakMultipleMsg: data.breakMultipleMsg || 'The quantity must be a multiple of {{multiple}}',
            shopId: shop,
          },
        });
        
        return json({ success: true, limit: newLimit, message: "Product limit created successfully!" });
      }

      case 'PUT': {
        // UPDATE - Update existing product limit
        if (!limitId) {
          return json({ success: false, error: "Limit ID is required for update" }, { status: 400 });
        }

        const updatedLimit = await prisma.productLimit.update({
          where: { id: limitId, shopId: shop },
          data: {
            limitName: data.limitName,
            applyTo: data.applyTo,
            minQty: parseInt(data.minQty),
            maxQty: parseInt(data.maxQty),
            sellInMultiples: data.sellInMultiples === 'true' || data.sellInMultiples === true,
            applyToEachVariant: data.applyToEachVariant === 'true' || data.applyToEachVariant === true,
            productGids: JSON.stringify(data.productGids || []),
            startDate: data.startDate ? new Date(data.startDate) : null,
            endDate: data.endDate && data.setEndDate ? new Date(data.endDate) : null,
            notifyWhen: data.notifyWhen || 'reached',
            rePurchaseLimit: data.rePurchaseLimit || 'none',
            contactButtonText: data.contactButtonText || 'Contact us',
            contactButtonMsg: data.contactButtonMsg || 'Please contact us for bulk orders',
            minQtyMsg: data.minQtyMsg || 'You must select at least {{minimum_product_quantity}} products',
            maxQtyMsg: data.maxQtyMsg || 'You can only select a maximum of {{maximum_product_quantity}} products',
            minWeightMsg: data.minWeightMsg || 'You must select at least {{minimum_product_weight}} {{weight_unit}}',
            maxWeightMsg: data.maxWeightMsg || 'You can only select a maximum of {{maximum_product_weight}} {{weight_unit}}',
            breakMultipleMsg: data.breakMultipleMsg || 'The quantity must be a multiple of {{multiple}}',
          },
        });
        
        return json({ success: true, limit: updatedLimit, message: "Product limit updated successfully!" });
      }

      case 'DELETE': {
        // DELETE - Delete product limit
        if (!limitId) {
          return json({ success: false, error: "Limit ID is required for deletion" }, { status: 400 });
        }

        await prisma.productLimit.delete({
          where: { id: limitId, shopId: shop }
        });
        
        return json({ success: true, message: "Product limit deleted successfully!" });
      }

      default:
        return json({ success: false, error: "Method not allowed" }, { status: 405 });
    }
  } catch (error) {
    console.error(`Error handling request:`, error);
    
    // Check if it's a redirect response (authentication required)
    if (error instanceof Response && error.status === 302) {
      throw error; // Re-throw redirect responses
    }
    
    // If it's an authentication error, return a more specific error
    if (error.message && error.message.includes('authenticate')) {
      return json({ 
        success: false, 
        error: "Authentication failed. Please refresh the page and try again." 
      }, { status: 401 });
    }
    
    return json({ 
      success: false, 
      error: "An error occurred while processing your request" 
    }, { status: 500 });
  }
};
