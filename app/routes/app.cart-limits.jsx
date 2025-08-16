import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { useLoaderData, useNavigate, Link } from "@remix-run/react";
import {
  Page,
  Card,
  DataTable,
  Button,
  ButtonGroup,
  Badge,
  Text,
  BlockStack,
  InlineStack,
  EmptyState,
} from "@shopify/polaris";
import prisma from "../db.server";

// GET - Fetch all cart limits for the shop
export const loader = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const cartLimits = await prisma.cartLimit.findMany({
      where: { shopId: shop },
      orderBy: { createdAt: 'desc' }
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

// Handle DELETE operations
export const action = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const formData = await request.formData();
    const limitId = formData.get('limitId');
    const method = formData.get('_method');

    if (method === 'DELETE' && limitId) {
      await prisma.cartLimit.delete({
        where: { id: limitId, shopId: shop }
      });
      
      return json({ success: true, message: "Cart limit deleted successfully!" });
    }

    return json({ success: false, error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("Error deleting cart limit:", error);
    return json({ success: false, error: "Failed to delete limit" }, { status: 500 });
  }
};

export default function CartLimits() {
  const { limits } = useLoaderData();
  const navigate = useNavigate();

  const formatLimitType = (type) => {
    const types = {
      'total_quantity': 'Total Quantity',
      'total_value': 'Total Value',
      'total_weight': 'Total Weight'
    };
    return types[type] || type;
  };

  const formatLimitValue = (limit) => {
    switch (limit.limitType) {
      case 'total_quantity':
        return `${limit.minQty || 0} - ${limit.maxQty || '∞'} items`;
      case 'total_value':
        return `$${(limit.minValue || 0) / 100} - $${limit.maxValue ? (limit.maxValue / 100) : '∞'} ${limit.currency}`;
      case 'total_weight':
        return `${limit.minWeight || 0} - ${limit.maxWeight || '∞'} ${limit.weightUnit}`;
      default:
        return 'N/A';
    }
  };

  const getStatusBadge = (limit) => {
    const now = new Date();
    const startDate = limit.startDate ? new Date(limit.startDate) : null;
    const endDate = limit.endDate ? new Date(limit.endDate) : null;

    if (startDate && now < startDate) {
      return <Badge status="info">Scheduled</Badge>;
    }
    if (endDate && now > endDate) {
      return <Badge status="critical">Expired</Badge>;
    }
    return <Badge status="success">Active</Badge>;
  };

  const tableRows = limits.map((limit) => [
    limit.limitName,
    formatLimitType(limit.limitType),
    formatLimitValue(limit),
    limit.applyToCustomers === 'all' ? 'All customers' : 'Specific tags',
    getStatusBadge(limit),
    <ButtonGroup key={limit.id}>
      <Button 
        size="micro" 
        onClick={() => navigate(`/order-limits/type?edit=${limit.id}`)}
      >
        Edit
      </Button>
      <Button 
        size="micro" 
        destructive
        onClick={() => {
          if (confirm('Are you sure you want to delete this cart limit?')) {
            const form = new FormData();
            form.append('_method', 'DELETE');
            form.append('limitId', limit.id);
            
            fetch('/app/cart-limits', {
              method: 'POST',
              body: form
            }).then(() => {
              window.location.reload();
            });
          }
        }}
      >
        Delete
      </Button>
    </ButtonGroup>
  ]);

  const tableHeadings = [
    'Limit Name',
    'Type',
    'Range',
    'Customers',
    'Status',
    'Actions'
  ];

  return (
    <Page
      title="Cart Limits"
      subtitle="Manage cart quantity, value, and weight limits"
      primaryAction={{
        content: 'Create cart limit',
        onAction: () => navigate('/order-limits/type')
      }}
    >
      <BlockStack gap="400">
        {limits.length === 0 ? (
          <Card>
            <EmptyState
              heading="No cart limits found"
              action={{
                content: 'Create your first cart limit',
                onAction: () => navigate('/order-limits/type')
              }}
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>Set limits on cart quantity, value, or weight to control customer purchases.</p>
            </EmptyState>
          </Card>
        ) : (
          <Card>
            <DataTable
              columnContentTypes={[
                'text',
                'text', 
                'text',
                'text',
                'text',
                'text'
              ]}
              headings={tableHeadings}
              rows={tableRows}
            />
          </Card>
        )}

        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Integration Status</Text>
            <Text color="subdued">
              Cart limits are enforced through your cart validation extensions and frontend script.
            </Text>
            <InlineStack gap="200">
              <Button 
                external 
                url="https://shopify.dev/docs/apps/checkout/cart-validation"
              >
                Learn about Cart Validation
              </Button>
              <Button onClick={() => navigate('/app/help')}>
                Integration Guide
              </Button>
            </InlineStack>
          </BlockStack>
        </Card>
      </BlockStack>
    </Page>
  );
}
