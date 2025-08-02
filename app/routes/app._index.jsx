import { json } from "@remix-run/node";
import {
  Page,
  Card,
  Text,
  Button,
  BlockStack,
  InlineStack,
  ProgressBar,
  Icon,
  Badge,
  Box,
  Divider,
  DataTable,
  Tooltip,
  Tabs,
} from "@shopify/polaris";
import { useLoaderData, useNavigate, useFetcher } from "@remix-run/react";
import { QuestionCircleIcon, SearchIcon, EditIcon, DeleteIcon } from "@shopify/polaris-icons";
import prisma from "../db.server";
import { useState, useCallback } from "react";

export const loader = async ({ request }) => {
  // Hardcode shop for testing - no authentication
  const shop = "credenceapps.myshopify.com";

  // Mock shop data
  const shopData = {
    name: "Credence Apps",
    myshopifyDomain: "credenceapps.myshopify.com"
  };

  // Fetch product limits and cart limits from database
  let productLimits = [];
  let cartLimits = [];
  
  try {
    productLimits = await prisma.productLimit.findMany({
      where: { shopId: shop },
      orderBy: { createdAt: 'desc' }
    });
    
    cartLimits = await prisma.cartLimit.findMany({
      where: { shopId: shop },
      orderBy: { createdAt: 'desc' }
    });
  } catch (error) {
    console.error("Error fetching limits:", error);
  }

  // Prioritize the shop name, then the myshopify domain if name is not available
  const displayableName = shopData.name || shopData.myshopifyDomain;

  return json({
    name: displayableName,
    productLimits,
    cartLimits,
  });
};

// Handle delete operations
export const action = async ({ request }) => {
  // Hardcode shop for testing - no authentication
  const shop = "credenceapps.myshopify.com";

  const formData = await request.formData();
  const method = formData.get('_method');
  const limitId = formData.get('limitId');
  const limitType = formData.get('limitType'); // 'product' or 'cart'

  try {
    if (method === 'DELETE' && limitId && limitType) {
      if (limitType === 'product') {
        await prisma.productLimit.delete({
          where: { id: limitId, shopId: shop }
        });
        return json({ success: true, message: "Product limit deleted successfully!" });
      } else if (limitType === 'cart') {
        await prisma.cartLimit.delete({
          where: { id: limitId, shopId: shop }
        });
        return json({ success: true, message: "Cart limit deleted successfully!" });
      }
    }

    return json({ success: false, error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error(`Error deleting limit:`, error);
    return json({ 
      success: false, 
      error: "An error occurred while deleting the limit" 
    }, { status: 500 });
  }
};

export default function Dashboard() {
  const { name, productLimits, cartLimits } = useLoaderData();
  const navigate = useNavigate();
  const fetcher = useFetcher();

  // Tab state for limits management
  const [selectedTabIndex, setSelectedTabIndex] = useState(0);
  const handleTabChange = useCallback(
    (selectedTabIndex) => setSelectedTabIndex(selectedTabIndex),
    [],
  );

  const tabs = [
    {
      id: "product-limits",
      content: `Product Limits (${productLimits.length})`,
      accessibilityLabel: "Product limits",
      panelID: "product-limits-panel",
    },
    {
      id: "cart-limits", 
      content: `Cart Limits (${cartLimits.length})`,
      accessibilityLabel: "Cart limits",
      panelID: "cart-limits-panel",
    },
  ];

  // Function to handle limit deletion
  const handleDeleteLimit = (limitId, limitType) => {
    if (confirm('Are you sure you want to delete this limit?')) {
      const formData = new FormData();
      formData.append('_method', 'DELETE');
      formData.append('limitId', limitId);
      formData.append('limitType', limitType);
      
      fetcher.submit(formData, {
        method: 'POST',
        action: '/',
      });
    }
  };

  // Function to handle limit editing
  const handleEditProductLimit = (limitId) => {
    navigate(`/order-limits/type?edit=${limitId}`);
  };

  const handleEditCartLimit = (limitId) => {
    navigate(`/cart-limits/type?edit=${limitId}`);
  };

  // Placeholder data
  const impressions = 0;
  const contacts = 0;
  const checklist = [
    "Activate app",
    "Create your first product limit", 
    "Create your first cart limit",
    "Visualize how it appears on your store",
  ];
  const totalLimits = productLimits.length + cartLimits.length;
  const completed = totalLimits > 1 ? 4 : totalLimits > 0 ? 2 : 1; // Update progress based on created limits
  const percent = (completed / checklist.length) * 100;

  // Prepare data for Product Limits DataTable
  const productLimitTableRows = productLimits.map((limit) => [
    limit.limitName,
    limit.applyTo === 'all' ? 'All Products' : 
    limit.applyTo === 'specific' ? 'Specific Products' : 'Exclude Products',
    `${limit.minQty} - ${limit.maxQty}`,
    limit.createdAt ? new Date(limit.createdAt).toLocaleDateString() : 'N/A',
    <InlineStack gap="200" key={limit.id}>
      <Tooltip content="Edit limit">
        <Button 
          size="slim" 
          icon={EditIcon} 
          onClick={() => handleEditProductLimit(limit.id)}
        />
      </Tooltip>
      <Tooltip content="Delete limit">
        <Button 
          size="slim" 
          icon={DeleteIcon} 
          variant="primary"
          tone="critical"
          onClick={() => handleDeleteLimit(limit.id, 'product')}
        />
      </Tooltip>
    </InlineStack>
  ]);

  // Prepare data for Cart Limits DataTable
  const cartLimitTableRows = cartLimits.map((limit) => [
    limit.limitName,
    limit.limitType === 'total_quantity' ? 'Total Quantity' : 
    limit.limitType === 'total_value' ? 'Total Value' : 'Total Weight',
    limit.limitType === 'total_quantity' ? `${limit.minQty || 0} - ${limit.maxQty || '∞'}` :
    limit.limitType === 'total_value' ? `${(limit.minValue/100) || 0} - ${(limit.maxValue/100) || '∞'} ${limit.currency}` :
    `${limit.minWeight || 0} - ${limit.maxWeight || '∞'} ${limit.weightUnit}`,
    limit.createdAt ? new Date(limit.createdAt).toLocaleDateString() : 'N/A',
    <InlineStack gap="200" key={limit.id}>
      <Tooltip content="Edit limit">
        <Button 
          size="slim" 
          icon={EditIcon} 
          onClick={() => handleEditCartLimit(limit.id)}
        />
      </Tooltip>
      <Tooltip content="Delete limit">
        <Button 
          size="slim" 
          icon={DeleteIcon} 
          variant="primary"
          tone="critical"
          onClick={() => handleDeleteLimit(limit.id, 'cart')}
        />
      </Tooltip>
    </InlineStack>
  ]);

  return (
    <Page>
      <BlockStack gap="400">
        {/* Header */}
        <InlineStack align="space-between" blockAlign="center">
          <BlockStack>
            <Text as="h1" variant="headingXl">
              Hi {name}! <span role="img" aria-label="wave">👋</span>
            </Text>
            <Text variant="bodyMd" color="subdued">
              Welcome to cart-limiter
            </Text>
          </BlockStack>
          <InlineStack gap="200">
            <Button plain disclosure>
              <span role="img" aria-label="flag">🇬🇧</span> English
            </Button>
            <Button plain>
              What's new <Badge status="critical">3</Badge>
            </Button>
          </InlineStack>
        </InlineStack>

        {/* Overview Card */}
        <Card>
          <InlineStack gap="400">
            <Box minWidth="200px">
              <Text variant="headingMd">Impressions</Text>
              <Text as="h2" variant="heading2xl">{impressions}</Text>
              <Text color="subdued">/ 100 free impressions</Text>
            </Box>
            <Divider borderColor="border" orientation="vertical"/>
            <Box minWidth="200px">
              <Text variant="headingMd">Contacts</Text>
              <Text as="h2" variant="heading2xl">{contacts}</Text>
            </Box>
          </InlineStack>
        </Card>

        {/* Checklist/Quick Guide */}
        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Quick guide</Text>
            <Text color="subdued">Use this guide to quickly setup your limits</Text>
            <Text>
              {completed} of {checklist.length} tasks completed
            </Text>
            <ProgressBar progress={percent} size="small"/>
            <BlockStack gap="100">
              {checklist.map((item, i) => (
                <InlineStack key={item} gap="100" blockAlign="center">
                  <Badge status={i < completed ? "success" : "default"}>
                    {i < completed ? "✓" : i + 1}
                  </Badge>
                  <Text color={i < completed ? undefined : "subdued"}>{item}</Text>
                </InlineStack>
              ))}
            </BlockStack>
          </BlockStack>
        </Card>

        {/* Limit Management Card */}
        <Card>
          <InlineStack align="space-between" blockAlign="center">
            <Text variant="headingMd">Limit management</Text>
            <Button primary onClick={() => navigate("/order-limits/type")}>Create Limit</Button>
          </InlineStack>
          
          <Box paddingBlockStart="400">
            <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted>
              {/* Tab content is rendered based on selected index */}
            </Tabs>
            <Divider />
            
            {/* Product Limits Tab Content */}
            {tabs[selectedTabIndex].id === "product-limits" && (
              <Box paddingBlockStart="400">
                {productLimits.length > 0 ? (
                  <DataTable
                    columnContentTypes={['text', 'text', 'text', 'text', 'text']}
                    headings={['Limit Name', 'Apply To', 'Quantity Range', 'Created Date', 'Actions']}
                    rows={productLimitTableRows}
                  />
                ) : (
                  <Box paddingBlockStart="400" paddingBlockEnd="400" width="100%" display="flex" alignItems="center" flexDirection="column">
                    <Icon source={SearchIcon} color="subdued"/>
                    <Text variant="headingMd" alignment="center">No product limits found</Text>
                    <Text color="subdued" alignment="center">Create your first product limit to get started</Text>
                    <Box paddingBlockStart="300">
                      <Button primary onClick={() => navigate("/order-limits/type")}>Create Limit</Button>
                    </Box>
                  </Box>
                )}
              </Box>
            )}
            
            {/* Cart Limits Tab Content */}
            {tabs[selectedTabIndex].id === "cart-limits" && (
              <Box paddingBlockStart="400">
                {cartLimits.length > 0 ? (
                  <DataTable
                    columnContentTypes={['text', 'text', 'text', 'text', 'text']}
                    headings={['Limit Name', 'Limit Type', 'Range', 'Created Date', 'Actions']}
                    rows={cartLimitTableRows}
                  />
                ) : (
                  <Box paddingBlockStart="400" paddingBlockEnd="400" width="100%" display="flex" alignItems="center" flexDirection="column">
                    <Icon source={SearchIcon} color="subdued"/>
                    <Text variant="headingMd" alignment="center">No cart limits found</Text>
                    <Text color="subdued" alignment="center">Create your first cart limit to get started</Text>
                    <Box paddingBlockStart="300">
                      <Button primary onClick={() => navigate("/order-limits/type")}>Create Limit</Button>
                    </Box>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </Card>

        {/* Helpdesk Card */}
        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Helpdesk</Text>
            <Text color="subdued">Our support team is ready to assist you 24/7 through our in-app live chat feature, ensuring help is always available when you need it.</Text>
            <InlineStack gap="200">
              <Button>Chat with us</Button>
              <Button>Read guide</Button>
            </InlineStack>
          </BlockStack>
        </Card>

        {/* Footer */}
        <Box paddingBlockStart="400" width="100%" display="flex" alignItems="center" justifyContent="center">
          <Text color="subdued">Created by <span style={{color: '#5c6ac4', fontWeight: 600}}>Avada</span> with love</Text>
        </Box>
      </BlockStack>
    </Page>
  );
}