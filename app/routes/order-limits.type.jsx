import React, { useState, useCallback, useEffect } from "react";
import {
  Page,
  Card,
  Text,
  Button,
  BlockStack,
  InlineStack,
  Badge,
  Box,
  Divider,
  Tabs,
  TextField,
  Checkbox,
  Select,
  ButtonGroup,
  Layout,
  Link,
  LegacyCard,
  Frame,
  Toast,
} from "@shopify/polaris";
import { useNavigate, useFetcher, useSearchParams } from "@remix-run/react";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// Handle form submissions (CREATE/UPDATE/DELETE)
export const action = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { shop } = session;

    const formData = await request.formData();
    const method = formData.get('_method') || 'POST';
    const editId = formData.get('editId');
    const limitType = formData.get('limitType'); // 'product' or 'cart'

    // Convert FormData to object
    const data = Object.fromEntries(formData);
    
    console.log('Action called with method:', method);
    console.log('Shop:', shop);
    console.log('Limit Type:', limitType);
    console.log('Data:', data);

    switch (method) {
      case 'POST': {
        if (limitType === 'cart') {
          // CREATE - Create new cart limit
          const newLimit = await prisma.cartLimit.create({
            data: {
              limitName: data.limitName,
              limitType: data.limitType || 'total_quantity',
              minValue: data.minValue ? parseInt(data.minValue) * 100 : null, // Convert to cents
              maxValue: data.maxValue ? parseInt(data.maxValue) * 100 : null, // Convert to cents
              minQty: data.minQty ? parseInt(data.minQty) : null,
              maxQty: data.maxQty ? parseInt(data.maxQty) : null,
              minWeight: data.minWeight ? parseFloat(data.minWeight) : null,
              maxWeight: data.maxWeight ? parseFloat(data.maxWeight) : null,
              currency: data.currency || 'USD',
              weightUnit: data.weightUnit || 'kg',
              applyToCustomers: data.applyToCustomers || 'all',
              customerTags: data.customerTags || null,
              startDate: data.startDate ? new Date(data.startDate) : null,
              endDate: data.endDate && data.setEndDate ? new Date(data.endDate) : null,
              notifyWhen: data.notifyWhen || 'reached',
              rePurchaseLimit: data.rePurchaseLimit || 'none',
              contactButtonText: data.contactButtonText || 'Contact us',
              contactButtonMsg: data.contactButtonMsg || 'Please contact us for bulk orders',
              minQtyMsg: data.minQtyMsg || 'Your cart must contain at least {{minimum_cart_quantity}} items',
              maxQtyMsg: data.maxQtyMsg || 'Your cart can contain a maximum of {{maximum_cart_quantity}} items',
              minValueMsg: data.minValueMsg || 'Your cart total must be at least {{minimum_cart_value}} {{currency}}',
              maxValueMsg: data.maxValueMsg || 'Your cart total cannot exceed {{maximum_cart_value}} {{currency}}',
              minWeightMsg: data.minWeightMsg || 'Your cart weight must be at least {{minimum_cart_weight}} {{weight_unit}}',
              maxWeightMsg: data.maxWeightMsg || 'Your cart weight cannot exceed {{maximum_cart_weight}} {{weight_unit}}',
              shopId: shop,
            },
          });
          
          console.log('Created new cart limit:', newLimit);
          return json({ success: true, limit: newLimit, message: "Cart limit created successfully!" });
        } else {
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
          
          console.log('Created new product limit:', newLimit);
          return json({ success: true, limit: newLimit, message: "Product limit created successfully!" });
        }
      }

      case 'PUT': {
        // UPDATE - Update existing product limit
        if (!editId) {
          return json({ success: false, error: "Limit ID is required for update" }, { status: 400 });
        }

        const updatedLimit = await prisma.productLimit.update({
          where: { id: editId, shopId: shop },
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
        
        console.log('Updated limit:', updatedLimit);
        return json({ success: true, limit: updatedLimit, message: "Product limit updated successfully!" });
      }

      default:
        return json({ success: false, error: "Method not allowed" }, { status: 405 });
    }
  } catch (error) {
    console.error(`Error handling request:`, error);
    
    return json({ 
      success: false, 
      error: "An error occurred while processing your request: " + error.message 
    }, { status: 500 });
  }
};

const limitTypes = [
  {
    title: "Product limit",
    description: "Create limit on product quantity",
    image: "https://avada-order-limit.firebaseapp.com/assets/product-limit-BajEDetM.png",
    badge: "Most popular",
  },
  {
    title: "Collection limit",
    description: "Create limit on all product of a collection",
    image: "https://avada-order-limit.firebaseapp.com/assets/collection-limit-CQDkQLdI.png",
  },
  {
    title: "Customer limit",
    description: "Create limit based on customer tags",
    image: "https://avada-order-limit.firebaseapp.com/assets/customer-limit-CGtS7Gcp.png",
  },
  {
    title: "Cart limit",
    description: "Create limit on cart total quantity, value or weight",
    image: "https://avada-order-limit.firebaseapp.com/assets/order-limit-Cu_zHNPC.png",
    badge: "New",
  },
  {
    title: "Order limit", 
    description: "Create limit on orders based on value or product quantity",
    image: "https://avada-order-limit.firebaseapp.com/assets/order-limit-Cu_zHNPC.png",
  },
];

export default function LimitTypeSelect() {
  const [showProductLimitForm, setShowProductLimitForm] = useState(false);
  const [showCollectionLimitForm, setShowCollectionLimitForm] = useState(false);
  const [showCustomerLimitForm, setShowCustomerLimitForm] = useState(false);
  const [showCartLimitForm, setShowCartLimitForm] = useState(false);
  const navigate = useNavigate();
  const fetcher = useFetcher();
  const [searchParams] = useSearchParams();

  // Check if we're in edit mode
  const editId = searchParams.get('edit');
  const isEditMode = !!editId;

  // Toast state
  const [toastActive, setToastActive] = useState(false);
  const [toastContent, setToastContent] = useState('');
  const [toastError, setToastError] = useState(false);

  const toggleToastActive = useCallback(() => setToastActive((active) => !active), []);

  const toastMarkup = toastActive ? (
    <Toast content={toastContent} onDismiss={toggleToastActive} error={toastError} />
  ) : null;

  const handleSave = async () => {
    const method = isEditMode ? 'PUT' : 'POST';
    
    // Use app route instead of api route to maintain session
    const action = '/order-limits/type';

    // Submit as FormData with method override
    const formData = new FormData();
    formData.append('_method', method);
    formData.append('limitType', 'product'); // Specify this is a product limit
    if (isEditMode) {
      formData.append('editId', editId);
    }
    
    Object.keys(form).forEach(key => {
      if (form[key] !== null && form[key] !== undefined) {
        formData.append(key, form[key]);
      }
    });

    fetcher.submit(formData, {
      method: 'POST',
      action,
    });
  };

  const handleCartSave = async () => {
    const method = isEditMode ? 'PUT' : 'POST';
    
    // Use app route instead of api route to maintain session
    const action = '/order-limits/type';

    // Submit as FormData with method override
    const formData = new FormData();
    formData.append('_method', method);
    formData.append('limitType', 'cart'); // Specify this is a cart limit
    if (isEditMode) {
      formData.append('editId', editId);
    }
    
    Object.keys(cartForm).forEach(key => {
      if (cartForm[key] !== null && cartForm[key] !== undefined) {
        formData.append(key, cartForm[key]);
      }
    });

    fetcher.submit(formData, {
      method: 'POST',
      action,
    });
  };

  // Handle fetcher response
  useEffect(() => {
    if (fetcher.data?.success) {
      setToastContent(fetcher.data.message || "Product limit saved successfully!");
      setToastError(false);
      toggleToastActive();
      
      // Navigate back to dashboard after successful save
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } else if (fetcher.data?.error) {
      setToastContent(fetcher.data.error);
      setToastError(true);
      toggleToastActive();
    }
  }, [fetcher.data, navigate, toggleToastActive]);

  // Using Polaris Tabs requires an array of tab objects and an index
  const [selectedTabIndex, setSelectedTabIndex] = useState(0);
  const handleTabChange = useCallback(
    (selectedTabIndex) => setSelectedTabIndex(selectedTabIndex),
    [],
  );

  const tabs = [
    {
      id: "general",
      content: "General",
      accessibilityLabel: "General settings",
      panelID: "general-panel",
    },
    {
      id: "message",
      content: "Message",
      accessibilityLabel: "Message and language settings",
      panelID: "message-panel",
    },
  ];

  // Product limit form state
  const [form, setForm] = useState({
    limitName: "Product limit #1",
    applyTo: "all",
    minQty: "1", // Keep as string for TextField
    maxQty: "5", // Keep as string for TextField
    sellInMultiples: false,
    applyToEachVariant: false,
    startDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
    setEndDate: false,
    endDate: "",
    notifyWhen: "reached",
    rePurchaseLimit: "none",
    contactButtonText: "Contact us",
    contactButtonMsg: 'Please click "{Button text}" if you want to buy in bulk',
    minQtyMsg: "You must select at least {{minimum_product_quantity}} products",
    maxQtyMsg: "You can only select a maximum of {{maximum_product_quantity}} products",
    minWeightMsg: "You must select at least {{minimum_product_weight}} {{weight_unit}}",
    maxWeightMsg: "You can only select a maximum of {{maximum_product_weight}} {{weight_unit}}",
    breakMultipleMsg: "The quantity must be a multiple of {{multiple}}",
  });

  const handleFormChange = useCallback(
    (field) => (value) => {
      setForm((prevForm) => ({ ...prevForm, [field]: value }));
    },
    [],
  );

  // Collection limit form state
  const [collectionForm, setCollectionForm] = useState({
    limitName: "Collection limit #1",
    conditionType: "total_quantity",
    minQty: "1",
    maxQty: "5",
    minValue: "",
    maxValue: "",
    sellInMultiples: false,
    startDate: new Date().toISOString().split('T')[0],
    setEndDate: false,
    endDate: "",
    notifyWhen: "reached",
    contactButtonText: "Contact us",
    contactButtonMsg: 'Please click "{Button text}" if you want to buy in bulk',
    minQtyMsg: "You must select at least {{minimum_product_quantity}} products in this collection.",
    maxQtyMsg: "You can only select a maximum of {{maximum_product_quantity}} products in this collection.",
    minValueMsg: "You can only purchase a minimum of {{minimum_total_product_value}} {{currency}} in this collection.",
    maxValueMsg: "You are only allowed to purchase a maximum of {{maximum_total_product_value}} {{currency}} in this collection.",
    minWeightMsg: "You must select at least {{minimum_product_weight}} {{weight_unit}}",
    maxWeightMsg: "You can only select a maximum of {{maximum_product_weight}} {{weight_unit}}",
    breakMultipleMsg: "The quantity must be a multiple of {{multiple}}",
  });

  const handleCollectionFormChange = useCallback(
    (field) => (value) => {
      setCollectionForm((prevForm) => ({ ...prevForm, [field]: value }));
    },
    [],
  );

  // Customer limit form state
  const [customerForm, setCustomerForm] = useState({
    limitName: "Customer limit #1",
    searchTags: "",
    applyTo: "order",
    conditionType: "total_quantity",
    minQty: "1",
    maxQty: "5",
    minValue: "",
    maxValue: "",
    minWeight: "",
    maxWeight: "",
    startDate: new Date().toISOString().split('T')[0],
    setEndDate: false,
    endDate: "",
    notifyWhen: "reached",
    contactButtonText: "Contact us",
    contactButtonMsg: 'Please click "{Button text}" if you want to buy in bulk',
    minQtyMsg: "You must select at least {{minimum_product_quantity}} products",
    maxQtyMsg: "You can only select a maximum of {{maximum_product_quantity}} products",
    minValueMsg: "You can only purchase a minimum of {{minimum_total_product_value}} {{currency}}.",
    maxValueMsg: "You are only allowed to purchase a maximum of {{maximum_total_product_value}} {{currency}}.",
    minWeightMsg: "You must select at least {{minimum_product_weight}} {{weight_unit}}",
    maxWeightMsg: "You can only select a maximum of {{maximum_product_weight}} {{weight_unit}}",
    breakMultipleMsg: "The quantity must be a multiple of {{multiple}}",
  });

  const handleCustomerFormChange = useCallback(
    (field) => (value) => {
      setCustomerForm((prevForm) => ({ ...prevForm, [field]: value }));
    },
    [],
  );

  // Cart limit form state
  const [cartForm, setCartForm] = useState({
    limitName: "Cart limit #1",
    limitType: "total_quantity",
    minValue: "",
    maxValue: "",
    minQty: "",
    maxQty: "10",
    minWeight: "",
    maxWeight: "",
    currency: "USD",
    weightUnit: "kg",
    applyToCustomers: "all",
    customerTags: "",
    startDate: new Date().toISOString().split('T')[0],
    setEndDate: false,
    endDate: "",
    notifyWhen: "reached",
    rePurchaseLimit: "none",
    contactButtonText: "Contact us",
    contactButtonMsg: 'Please click "{Button text}" if you want to buy in bulk',
    minQtyMsg: "Your cart must contain at least {{minimum_cart_quantity}} items",
    maxQtyMsg: "Your cart can contain a maximum of {{maximum_cart_quantity}} items",
    minValueMsg: "Your cart total must be at least {{minimum_cart_value}} {{currency}}",
    maxValueMsg: "Your cart total cannot exceed {{maximum_cart_value}} {{currency}}",
    minWeightMsg: "Your cart weight must be at least {{minimum_cart_weight}} {{weight_unit}}",
    maxWeightMsg: "Your cart weight cannot exceed {{maximum_cart_weight}} {{weight_unit}}",
  });

  const handleCartFormChange = useCallback(
    (field) => (value) => {
      setCartForm((prevForm) => ({ ...prevForm, [field]: value }));
    },
    [],
  );

  // Options for Select components
  const notifyWhenOptions = [
    { label: "The limit has been reached", value: "reached" },
    // Add other options if available
  ];

  const rePurchaseLimitOptions = [
    { label: "No re-purchase limit", value: "none" },
    // Add other options like "Daily", "Weekly", "Monthly", etc.
  ];

  const conditionTypeOptions = [
    { label: "Total product quantity", value: "total_quantity" },
    // Add more if needed
  ];

  const customerConditionTypeOptions = [
    { label: "Total product quantity", value: "total_quantity" },
    // Add more if needed
  ];

  if (showProductLimitForm) {
    return (
      <Frame>
        <Page
          title="Product limit"
          backAction={{ content: "Product limit types", onAction: () => setShowProductLimitForm(false) }}
          primaryAction={{ content: "Save", onAction: handleSave }}
          secondaryActions={[
            { content: "Discard", onAction: () => console.log("Form discarded!") },
          ]}
        >
          <Layout>
            <Layout.Section>
              {/* Required notification block */}
              <Card>
                <BlockStack gap="200">
                  <Text color="critical" variant="bodyMd">
                    <b>Required notification block on theme</b>
                  </Text>
                  <Text variant="bodyMd">
                    Please go to Online Store → Customize → Product page to add the block to show notification when limits reach.
                    <Link url="#" external> Learn more</Link> {/* Added a link to make it look actionable */}
                  </Text>
                </BlockStack>
              </Card>

              {/* Tabs and Form Content */}
              <Card>
                <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted>
                  {/* Polaris Tabs component renders the tab buttons, content goes below based on selectedTabIndex */}
                </Tabs>
                <Divider /> {/* Polaris Divider provides better visual separation */}

                {/* General Tab Content */}
                {tabs[selectedTabIndex].id === "general" && (
                  <BlockStack gap="400" paddingBlockStart="400">
                    <Text variant="headingMd">General Settings</Text> {/* More descriptive heading */}

                    <TextField
                      label="Limit Name"
                      value={form.limitName}
                      onChange={handleFormChange("limitName")}
                      helpText="Name of this limit campaign which only you can see."
                      autoComplete="off"
                    />

                    <Text variant="bodyMd">Select products to limit</Text>
                    <InlineStack gap="400">
                      <label>
                        <input
                          type="radio"
                          name="applyTo"
                          checked={form.applyTo === "all"}
                          onChange={() => handleFormChange("applyTo")("all")}
                        /> All products
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="applyTo"
                          checked={form.applyTo === "specific"}
                          onChange={() => handleFormChange("applyTo")("specific")}
                        /> Specific products
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="applyTo"
                          checked={form.applyTo === "exclude"}
                          onChange={() => handleFormChange("applyTo")("exclude")}
                        /> Exclude products
                      </label>
                    </InlineStack>

                    {/* You would add product/collection selectors here based on applyTo value */}
                    {/* For example, if applyTo === "specific", render a ProductPicker */}
                    {form.applyTo !== "all" && (
                      <Card background="bg-subdued"> {/* A simple visual cue */}
                        <BlockStack gap="200">
                          <Text variant="bodyMd" color="subdued">
                            {form.applyTo === "specific" ? "Select products..." : "Exclude products..."}
                          </Text>
                          <Button>Browse products</Button> {/* Placeholder for product selector */}
                        </BlockStack>
                      </Card>
                    )}


                    <BlockStack gap="300"> {/* Grouping related inputs */}
                      <Text variant="headingMd">Limit conditions</Text>
                      <InlineStack gap="400" wrap> {/* Use wrap for responsiveness */}
                        <TextField
                          label="Minimum quantity"
                          type="number"
                          value={form.minQty}
                          onChange={handleFormChange("minQty")}
                          min={1}
                          autoComplete="off"
                          inputMode="numeric"
                          // Optional: error state if minQty > maxQty
                        />
                        <TextField
                          label="Maximum quantity"
                          type="number"
                          value={form.maxQty}
                          onChange={handleFormChange("maxQty")}
                          min={parseInt(form.minQty) || 1} // Ensure max is not less than min
                          autoComplete="off"
                          inputMode="numeric"
                        />
                      </InlineStack>
                      <Checkbox
                        label="Sell product in multiples"
                        checked={form.sellInMultiples}
                        onChange={handleFormChange("sellInMultiples")}
                      />
                      <Checkbox
                        label="Apply to each variant"
                        checked={form.applyToEachVariant}
                        onChange={handleFormChange("applyToEachVariant")}
                      />
                    </BlockStack>

                    <BlockStack gap="300">
                      <Text variant="headingMd">Advanced Settings</Text>

                      <InlineStack gap="400" wrap>
                        <TextField
                          label="Start date"
                          type="date"
                          value={form.startDate}
                          onChange={handleFormChange("startDate")}
                          autoComplete="off"
                        />
                        <Checkbox
                          label="Set end date"
                          checked={form.setEndDate}
                          onChange={handleFormChange("setEndDate")}
                        />
                        {form.setEndDate && (
                          <TextField
                            label="End date"
                            type="date"
                            value={form.endDate}
                            onChange={handleFormChange("endDate")}
                            min={form.startDate} // End date cannot be before start date
                            autoComplete="off"
                          />
                        )}
                      </InlineStack>

                      <Select
                        label="Notify about limit when"
                        options={notifyWhenOptions}
                        onChange={handleFormChange("notifyWhen")}
                        value={form.notifyWhen}
                      />
                      <Select
                        label="Limit customer re-purchase"
                        options={rePurchaseLimitOptions}
                        onChange={handleFormChange("rePurchaseLimit")}
                        value={form.rePurchaseLimit}
                        helpText="For a period of time, total purchases from each customer cannot exceed limit. This feature requires customers log in to function properly."
                      />
                    </BlockStack>

                    <BlockStack gap="300">
                      <Text variant="headingMd">"Contact us" in notification</Text>
                      <TextField
                        label="Contact us button text"
                        value={form.contactButtonText}
                        onChange={handleFormChange("contactButtonText")}
                        autoComplete="off"
                      />
                      <TextField
                        label="Contact us message"
                        value={form.contactButtonMsg}
                        onChange={handleFormChange("contactButtonMsg")}
                        autoComplete="off"
                        multiline={3} // Allows for multi-line input
                        helpText="Use `{{Button text}}` to embed the button within the message."
                      />
                    </BlockStack>
                  </BlockStack>
                )}

                {/* Message Tab Content */}
                {tabs[selectedTabIndex].id === "message" && (
                  <BlockStack gap="400" paddingBlockStart="400">
                    <Text variant="headingMd">Message and language</Text>
                    <Text color="subdued" variant="bodyMd">
                      Customers Browse in languages that are not supported will see content in default language.
                    </Text>
                    <Divider />
                    <BlockStack gap="300">
                      <Text variant="headingLg">English (Default)</Text> {/* Heading for the language */}
                      {/* Simplified for clarity, you might have separate sections for success/default/error messages */}
                      <TextField
                        label="Minimum quantity limit message"
                        value={form.minQtyMsg}
                        onChange={handleFormChange("minQtyMsg")}
                        autoComplete="off"
                        multiline={2}
                      />
                      <TextField
                        label="Maximum quantity limit message"
                        value={form.maxQtyMsg}
                        onChange={handleFormChange("maxQtyMsg")}
                        autoComplete="off"
                        multiline={2}
                      />
                      <TextField
                        label="Minimum weight limit message"
                        value={form.minWeightMsg}
                        onChange={handleFormChange("minWeightMsg")}
                        autoComplete="off"
                        multiline={2}
                      />
                      <TextField
                        label="Maximum weight limit message"
                        value={form.maxWeightMsg}
                        onChange={handleFormChange("maxWeightMsg")}
                        autoComplete="off"
                        multiline={2}
                      />
                      <TextField
                        label="Break multiple limit message"
                        value={form.breakMultipleMsg}
                        onChange={handleFormChange("breakMultipleMsg")}
                        autoComplete="off"
                        multiline={2}
                      />
                    </BlockStack>
                    <BlockStack gap="200">
                      <Text variant="bodyMd">Variables you can use:</Text>
                      <Text color="subdued" variant="bodySm">
                        {`
  {{minimum_product_quantity}}: Minimum number of products allowed to select
  `}
                        {'<br />'}
                        {`
  {{maximum_product_quantity}}: Maximum number of products allowed to select
  `}
                        {'<br />'}
                        {`
  {{multiple}}: The value of “multiple”
  `}
                        {'<br />'}
                        {`
  {{Button text}}: Variable to add 'Contact us button' into 'Contact us' message
  `}
                      </Text>
                    </BlockStack>

                    {/* Preview block (Using Polaris components for consistency) */}
                    <LegacyCard sectioned> {/* LegacyCard is good for distinct sections */}
                      <Text variant="headingMd">Preview</Text>
                      <InlineStack gap="400" blockAlign="center" wrap>
                        <Box width="80px" height="80px" background="bg-surface" borderColor="border" borderWidth="1">
                          <img src="https://via.placeholder.com/80" alt="Product thumbnail" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                        </Box>
                        <BlockStack gap="100">
                          <Text variant="bodyMd" fontWeight="semibold">Product Name Example</Text>
                          <Text variant="bodyMd">Rs 1,000</Text>
                          <Text variant="bodyMd">Quantity 6</Text>
                          <Text color="critical" alignment="start">
                            {form.maxQtyMsg.replace('{{maximum_product_quantity}}', form.maxQty)}
                          </Text>
                          <ButtonGroup>
                            <Button primary>ADD TO CART</Button>
                            <Button>BUY IT NOW</Button>
                          </ButtonGroup>
                        </BlockStack>
                      </InlineStack>
                    </LegacyCard>
                  </BlockStack>
                )}
              </Card>
            </Layout.Section>
            <Layout.Section secondary>
              {/* You could add a "Save/Discard" floating action card here if needed,
                  or a persistent help/contextual information card */}
              <Card>
                <BlockStack gap="200">
                  <Text variant="headingMd">Need help?</Text>
                  <Text color="subdued" variant="bodySm">
                    Get assistance with setting up your product limits.
                  </Text>
                  <Button fullWidth>Contact Support</Button>
                </BlockStack>
              </Card>
            </Layout.Section>
          </Layout>
          {toastMarkup}
        </Page>
      </Frame>
    );
  }

  if (showCollectionLimitForm) {
    return (
      <Page
        title="Collection limit"
        backAction={{ content: "Limit types", onAction: () => setShowCollectionLimitForm(false) }}
        primaryAction={{ content: "Save", onAction: () => console.log("Collection form saved!", collectionForm) }}
        secondaryActions={[
          { content: "Discard", onAction: () => setShowCollectionLimitForm(false) },
        ]}
      >
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="200">
                <Text color="critical" variant="bodyMd">
                  <b>Required notification block on theme</b>
                </Text>
                <Text variant="bodyMd">
                  Please go to Online Store → Customize → Product page to add the block to show notification when limits reach.
                  <Link url="#" external> Learn more</Link>
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted />
              <Divider />
              {tabs[selectedTabIndex].id === "general" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">General Settings</Text>
                  <TextField
                    label="Limit Name"
                    value={collectionForm.limitName}
                    onChange={handleCollectionFormChange("limitName")}
                    helpText="Name of this limit campaign which only you can see."
                    autoComplete="off"
                  />
                  <Text variant="bodyMd">Select collections to limit</Text>
                  <Button>Browse collections</Button>
                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit conditions</Text>
                    <Select
                      label="Condition type"
                      options={conditionTypeOptions}
                      value={collectionForm.conditionType}
                      onChange={handleCollectionFormChange("conditionType")}
                    />
                    <InlineStack gap="400" wrap>
                      <TextField
                        label="Minimum quantity from collection"
                        type="number"
                        value={collectionForm.minQty}
                        onChange={handleCollectionFormChange("minQty")}
                        min={1}
                        autoComplete="off"
                        inputMode="numeric"
                      />
                      <TextField
                        label="Maximum quantity from collection"
                        type="number"
                        value={collectionForm.maxQty}
                        onChange={handleCollectionFormChange("maxQty")}
                        min={parseInt(collectionForm.minQty) || 1}
                        autoComplete="off"
                        inputMode="numeric"
                      />
                    </InlineStack>
                  </BlockStack>
                  <BlockStack gap="300">
                    <Text variant="headingMd">Advanced Settings</Text>
                    <InlineStack gap="400" wrap>
                      <TextField
                        label="Start date"
                        type="date"
                        value={collectionForm.startDate}
                        onChange={handleCollectionFormChange("startDate")}
                        autoComplete="off"
                      />
                      <Checkbox
                        label="Set end date"
                        checked={collectionForm.setEndDate}
                        onChange={handleCollectionFormChange("setEndDate")}
                      />
                      {collectionForm.setEndDate && (
                        <TextField
                          label="End date"
                          type="date"
                          value={collectionForm.endDate}
                          onChange={handleCollectionFormChange("endDate")}
                          min={collectionForm.startDate}
                          autoComplete="off"
                        />
                      )}
                    </InlineStack>
                  </BlockStack>
                  <Select
                    label="Notify about limit when"
                    options={notifyWhenOptions}
                    onChange={handleCollectionFormChange("notifyWhen")}
                    value={collectionForm.notifyWhen}
                  />
                  <BlockStack gap="300">
                    <Text variant="headingMd">"Contact us" in notification</Text>
                    <TextField
                      label="Contact us button text"
                      value={collectionForm.contactButtonText}
                      onChange={handleCollectionFormChange("contactButtonText")}
                      autoComplete="off"
                    />
                    <TextField
                      label="Contact us message"
                      value={collectionForm.contactButtonMsg}
                      onChange={handleCollectionFormChange("contactButtonMsg")}
                      autoComplete="off"
                      multiline={3}
                      helpText="Use `{{Button text}}` to embed the button within the message."
                    />
                  </BlockStack>
                </BlockStack>
              )}
              {tabs[selectedTabIndex].id === "message" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">Message and language</Text>
                  <Text color="subdued" variant="bodyMd">
                    Customers browsing in languages that is not supported will see content in default language.
                  </Text>
                  <Divider />
                  <BlockStack gap="300">
                    <Text variant="headingLg">English (Default)</Text>
                    <TextField
                      label="Minimum quantity limit message"
                      value={collectionForm.minQtyMsg}
                      onChange={handleCollectionFormChange("minQtyMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum quantity limit message"
                      value={collectionForm.maxQtyMsg}
                      onChange={handleCollectionFormChange("maxQtyMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Minimum value limit message"
                      value={collectionForm.minValueMsg}
                      onChange={handleCollectionFormChange("minValueMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum value limit message"
                      value={collectionForm.maxValueMsg}
                      onChange={handleCollectionFormChange("maxValueMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Minimum weight limit message"
                      value={collectionForm.minWeightMsg}
                      onChange={handleCollectionFormChange("minWeightMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum weight limit message"
                      value={collectionForm.maxWeightMsg}
                      onChange={handleCollectionFormChange("maxWeightMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Break multiple limit message"
                      value={collectionForm.breakMultipleMsg}
                      onChange={handleCollectionFormChange("breakMultipleMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Contact us button text"
                      value={collectionForm.contactButtonText}
                      onChange={handleCollectionFormChange("contactButtonText")}
                      autoComplete="off"
                    />
                    <TextField
                      label="Contact us message"
                      value={collectionForm.contactButtonMsg}
                      onChange={handleCollectionFormChange("contactButtonMsg")}
                      autoComplete="off"
                      multiline={3}
                    />
                  </BlockStack>
                  <BlockStack gap="200">
                    <Text variant="bodyMd">Variables you can use:</Text>
                    <Text color="subdued" variant="bodySm">
                      {`
{{minimum_product_quantity}}: Minimum number of products allowed to select
`}
                      {'<br />'}
                      {`
{{maximum_product_quantity}}: Maximum number of products allowed to select
`}
                      {'<br />'}
                      {`
{{minimum_total_product_value}}: Minimum total value that a Customer can purchase
`}
                      {'<br />'}
                      {`
{{maximum_total_product_value}}: Maximum total value that a Customer can purchase
`}
                      {'<br />'}
                      {`
{{multiple}}: The value of “multiple”
`}
                      {'<br />'}
                      {`
{{Button text}}: Variable to add 'Contact us button' into 'Contact us' message
`}
                    </Text>
                  </BlockStack>
                  <LegacyCard sectioned>
                    <Text variant="headingMd">Preview</Text>
                    <InlineStack gap="400" blockAlign="center" wrap>
                      <Box width="80px" height="80px" background="bg-surface" borderColor="border" borderWidth="1">
                        <img src="https://via.placeholder.com/80" alt="Collection thumbnail" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      </Box>
                      <BlockStack gap="100">
                        <Text variant="bodyMd" fontWeight="semibold">Collection Name Example</Text>
                        <Text variant="bodyMd">Rs 1,000</Text>
                        <Text variant="bodyMd">Quantity 6</Text>
                        <Text color="critical" alignment="start">
                          {collectionForm.maxQtyMsg.replace('{{maximum_product_quantity}}', collectionForm.maxQty)}
                        </Text>
                        <ButtonGroup>
                          <Button primary>ADD TO CART</Button>
                          <Button>BUY IT NOW</Button>
                        </ButtonGroup>
                      </BlockStack>
                    </InlineStack>
                  </LegacyCard>
                </BlockStack>
              )}
            </Card>
          </Layout.Section>
          <Layout.Section secondary>
            <Card>
              <BlockStack gap="200">
                <Text variant="headingMd">Need help?</Text>
                <Text color="subdued" variant="bodySm">
                  Get assistance with setting up your collection limits.
                </Text>
                <Button fullWidth>Contact Support</Button>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (showCustomerLimitForm) {
    return (
      <Page
        title="Customer limit"
        backAction={{ content: "Limit types", onAction: () => setShowCustomerLimitForm(false) }}
        primaryAction={{ content: "Save", onAction: () => console.log("Customer form saved!", customerForm) }}
        secondaryActions={[
          { content: "Discard", onAction: () => setShowCustomerLimitForm(false) },
        ]}
      >
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="200">
                <Text color="critical" variant="bodyMd">
                  <b>Required notification block on theme</b>
                </Text>
                <Text variant="bodyMd">
                  Please go to Online Store → Customize → Product page to add the block to show notification when limits reach.
                  <Link url="#" external> Learn more</Link>
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted />
              <Divider />
              {tabs[selectedTabIndex].id === "general" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">General Settings</Text>
                  <TextField
                    label="Limit Name"
                    value={customerForm.limitName}
                    onChange={handleCustomerFormChange("limitName")}
                    helpText="Name of this limit campaign which only you can see."
                    autoComplete="off"
                  />
                  <Text variant="bodyMd">Select target to limit</Text>
                  <TextField
                    label="Search customer tags"
                    value={customerForm.searchTags}
                    onChange={handleCustomerFormChange("searchTags")}
                    helpText="Create exclusive product access for VIP customers with Joy Loyalty tiers"
                    autoComplete="off"
                  />
                  <Text variant="bodyMd">Apply limit to</Text>
                  <InlineStack gap="400">
                    <label>
                      <input
                        type="radio"
                        name="applyTo"
                        checked={customerForm.applyTo === "order"}
                        onChange={() => handleCustomerFormChange("applyTo")("order")}
                      /> Apply to order
                    </label>
                  </InlineStack>
                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit conditions</Text>
                    <Select
                      label="Condition type"
                      options={customerConditionTypeOptions}
                      value={customerForm.conditionType}
                      onChange={handleCustomerFormChange("conditionType")}
                    />
                    <InlineStack gap="400" wrap>
                      <TextField
                        label="Minimum quantity in order"
                        type="number"
                        value={customerForm.minQty}
                        onChange={handleCustomerFormChange("minQty")}
                        min={1}
                        autoComplete="off"
                        inputMode="numeric"
                      />
                      <TextField
                        label="Maximum quantity in order"
                        type="number"
                        value={customerForm.maxQty}
                        onChange={handleCustomerFormChange("maxQty")}
                        min={parseInt(customerForm.minQty) || 1}
                        autoComplete="off"
                        inputMode="numeric"
                      />
                    </InlineStack>
                  </BlockStack>
                  <BlockStack gap="300">
                    <Text variant="headingMd">Advanced Settings</Text>
                    <InlineStack gap="400" wrap>
                      <TextField
                        label="Start date"
                        type="date"
                        value={customerForm.startDate}
                        onChange={handleCustomerFormChange("startDate")}
                        autoComplete="off"
                      />
                      <Checkbox
                        label="Set end date"
                        checked={customerForm.setEndDate}
                        onChange={handleCustomerFormChange("setEndDate")}
                      />
                      {customerForm.setEndDate && (
                        <TextField
                          label="End date"
                          type="date"
                          value={customerForm.endDate}
                          onChange={handleCustomerFormChange("endDate")}
                          min={customerForm.startDate}
                          autoComplete="off"
                        />
                      )}
                    </InlineStack>
                  </BlockStack>
                  <Select
                    label="Notify about limit when"
                    options={notifyWhenOptions}
                    onChange={handleCustomerFormChange("notifyWhen")}
                    value={customerForm.notifyWhen}
                  />
                  <BlockStack gap="300">
                    <Text variant="headingMd">"Contact us" in notification</Text>
                    <TextField
                      label="Contact us button text"
                      value={customerForm.contactButtonText}
                      onChange={handleCustomerFormChange("contactButtonText")}
                      autoComplete="off"
                    />
                    <TextField
                      label="Contact us message"
                      value={customerForm.contactButtonMsg}
                      onChange={handleCustomerFormChange("contactButtonMsg")}
                      autoComplete="off"
                      multiline={3}
                      helpText="Use `{{Button text}}` to embed the button within the message."
                    />
                  </BlockStack>
                </BlockStack>
              )}
              {tabs[selectedTabIndex].id === "message" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">Message and language</Text>
                  <Text color="subdued" variant="bodyMd">
                    Customers browsing in languages that is not supported will see content in default language.
                  </Text>
                  <Divider />
                  <BlockStack gap="300">
                    <Text variant="headingLg">English (Default)</Text>
                    <TextField
                      label="Minimum quantity limit message"
                      value={customerForm.minQtyMsg}
                      onChange={handleCustomerFormChange("minQtyMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum quantity limit message"
                      value={customerForm.maxQtyMsg}
                      onChange={handleCustomerFormChange("maxQtyMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Minimum value limit message"
                      value={customerForm.minValueMsg}
                      onChange={handleCustomerFormChange("minValueMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum value limit message"
                      value={customerForm.maxValueMsg}
                      onChange={handleCustomerFormChange("maxValueMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Minimum weight limit message"
                      value={customerForm.minWeightMsg}
                      onChange={handleCustomerFormChange("minWeightMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum weight limit message"
                      value={customerForm.maxWeightMsg}
                      onChange={handleCustomerFormChange("maxWeightMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Break multiple limit message"
                      value={customerForm.breakMultipleMsg}
                      onChange={handleCustomerFormChange("breakMultipleMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Contact us button text"
                      value={customerForm.contactButtonText}
                      onChange={handleCustomerFormChange("contactButtonText")}
                      autoComplete="off"
                    />
                    <TextField
                      label="Contact us message"
                      value={customerForm.contactButtonMsg}
                      onChange={handleCustomerFormChange("contactButtonMsg")}
                      autoComplete="off"
                      multiline={3}
                    />
                  </BlockStack>
                  <BlockStack gap="200">
                    <Text variant="bodyMd">Variables you can use:</Text>
                    <Text color="subdued" variant="bodySm">
                      {`
{{minimum_product_quantity}}: Minimum number of products allowed to select
`}
                      {'<br />'}
                      {`
{{maximum_product_quantity}}: Maximum number of products allowed to select
`}
                      {'<br />'}
                      {`
{{minimum_total_product_value}}: Minimum total value that a Customer can purchase
`}
                      {'<br />'}
                      {`
{{maximum_total_product_value}}: Maximum total value that a Customer can purchase
`}
                      {'<br />'}
                      {`
{{minimum_product_weight}}: Minimum weight of products allowed to select
`}
                      {'<br />'}
                      {`
{{maximum_product_weight}}: Maximum weight of products allowed to select
`}
                      {'<br />'}
                      {`
{{multiple}}: The value of “multiple”
`}
                      {'<br />'}
                      {`
{{Button text}}: Variable to add 'Contact us button' into 'Contact us' message
`}
                    </Text>
                  </BlockStack>
                  <LegacyCard sectioned>
                    <Text variant="headingMd">Preview</Text>
                    <InlineStack gap="400" blockAlign="center" wrap>
                      <Box width="80px" height="80px" background="bg-surface" borderColor="border" borderWidth="1">
                        <img src="https://via.placeholder.com/80" alt="Customer preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      </Box>
                      <BlockStack gap="100">
                        <Text variant="bodyMd" fontWeight="semibold">Customer Example</Text>
                        <Text variant="bodyMd">Rs 1,000</Text>
                        <Text variant="bodyMd">Quantity 6</Text>
                        <Text color="critical" alignment="start">
                          {customerForm.maxQtyMsg.replace('{{maximum_product_quantity}}', customerForm.maxQty)}
                        </Text>
                        <ButtonGroup>
                          <Button primary>ADD TO CART</Button>
                          <Button>BUY IT NOW</Button>
                        </ButtonGroup>
                      </BlockStack>
                    </InlineStack>
                  </LegacyCard>
                </BlockStack>
              )}
            </Card>
          </Layout.Section>
          <Layout.Section secondary>
            <Card>
              <BlockStack gap="200">
                <Text variant="headingMd">Need help?</Text>
                <Text color="subdued" variant="bodySm">
                  Get assistance with setting up your customer limits.
                </Text>
                <Button fullWidth>Contact Support</Button>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (showCartLimitForm) {
    return (
      <Page
        title="Cart limit"
        backAction={{ content: "Limit types", onAction: () => setShowCartLimitForm(false) }}
        primaryAction={{ content: "Save", onAction: handleCartSave }}
        secondaryActions={[
          { content: "Discard", onAction: () => setShowCartLimitForm(false) },
        ]}
      >
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="200">
                <Text color="critical" variant="bodyMd">
                  <b>Required cart validation function</b>
                </Text>
                <Text variant="bodyMd">
                  Cart limits are enforced through the cart validation extension that's already deployed with your app.
                  <Link url="#" external> Learn more</Link>
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted />
              <Divider />
              {tabs[selectedTabIndex].id === "general" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">General Settings</Text>
                  <TextField
                    label="Limit Name"
                    value={cartForm.limitName}
                    onChange={handleCartFormChange("limitName")}
                    helpText="Name of this cart limit campaign which only you can see."
                    autoComplete="off"
                  />

                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit Type</Text>
                    <Select
                      label="What to limit in the cart"
                      options={[
                        { label: "Total quantity", value: "total_quantity" },
                        { label: "Total value", value: "total_value" },
                        { label: "Total weight", value: "total_weight" },
                      ]}
                      value={cartForm.limitType}
                      onChange={handleCartFormChange("limitType")}
                    />
                  </BlockStack>

                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit Conditions</Text>
                    
                    {cartForm.limitType === "total_quantity" && (
                      <InlineStack gap="400" wrap>
                        <TextField
                          label="Minimum total quantity"
                          type="number"
                          value={cartForm.minQty}
                          onChange={handleCartFormChange("minQty")}
                          min={0}
                          autoComplete="off"
                          helpText="Minimum number of items in cart"
                        />
                        <TextField
                          label="Maximum total quantity"
                          type="number"
                          value={cartForm.maxQty}
                          onChange={handleCartFormChange("maxQty")}
                          min={parseInt(cartForm.minQty) || 0}
                          autoComplete="off"
                          helpText="Maximum number of items in cart"
                        />
                      </InlineStack>
                    )}

                    {cartForm.limitType === "total_value" && (
                      <>
                        <Select
                          label="Currency"
                          options={[
                            { label: "USD ($)", value: "USD" },
                            { label: "EUR (€)", value: "EUR" },
                            { label: "GBP (£)", value: "GBP" },
                          ]}
                          value={cartForm.currency}
                          onChange={handleCartFormChange("currency")}
                        />
                        <InlineStack gap="400" wrap>
                          <TextField
                            label="Minimum cart value"
                            type="number"
                            value={cartForm.minValue}
                            onChange={handleCartFormChange("minValue")}
                            min={0}
                            autoComplete="off"
                            helpText="Minimum total cart value"
                            prefix="$"
                          />
                          <TextField
                            label="Maximum cart value"
                            type="number"
                            value={cartForm.maxValue}
                            onChange={handleCartFormChange("maxValue")}
                            min={parseInt(cartForm.minValue) || 0}
                            autoComplete="off"
                            helpText="Maximum total cart value"
                            prefix="$"
                          />
                        </InlineStack>
                      </>
                    )}

                    {cartForm.limitType === "total_weight" && (
                      <>
                        <Select
                          label="Weight Unit"
                          options={[
                            { label: "Kilograms (kg)", value: "kg" },
                            { label: "Pounds (lbs)", value: "lbs" },
                          ]}
                          value={cartForm.weightUnit}
                          onChange={handleCartFormChange("weightUnit")}
                        />
                        <InlineStack gap="400" wrap>
                          <TextField
                            label="Minimum cart weight"
                            type="number"
                            value={cartForm.minWeight}
                            onChange={handleCartFormChange("minWeight")}
                            min={0}
                            step={0.1}
                            autoComplete="off"
                            helpText="Minimum total cart weight"
                            suffix={cartForm.weightUnit}
                          />
                          <TextField
                            label="Maximum cart weight"
                            type="number"
                            value={cartForm.maxWeight}
                            onChange={handleCartFormChange("maxWeight")}
                            min={parseFloat(cartForm.minWeight) || 0}
                            step={0.1}
                            autoComplete="off"
                            helpText="Maximum total cart weight"
                            suffix={cartForm.weightUnit}
                          />
                        </InlineStack>
                      </>
                    )}
                  </BlockStack>

                  <BlockStack gap="300">
                    <Text variant="headingMd">Customer Targeting</Text>
                    <Select
                      label="Apply to customers"
                      options={[
                        { label: "All customers", value: "all" },
                        { label: "Specific customer tags", value: "tags" },
                      ]}
                      value={cartForm.applyToCustomers}
                      onChange={handleCartFormChange("applyToCustomers")}
                    />
                    
                    {cartForm.applyToCustomers === "tags" && (
                      <TextField
                        label="Customer tags"
                        value={cartForm.customerTags}
                        onChange={handleCartFormChange("customerTags")}
                        helpText="Enter customer tags separated by commas"
                        autoComplete="off"
                        placeholder="vip, wholesale, premium"
                      />
                    )}
                  </BlockStack>

                  <BlockStack gap="300">
                    <Text variant="headingMd">Advanced Settings</Text>
                    <InlineStack gap="400" wrap>
                      <TextField
                        label="Start date"
                        type="date"
                        value={cartForm.startDate}
                        onChange={handleCartFormChange("startDate")}
                        autoComplete="off"
                      />
                      <Checkbox
                        label="Set end date"
                        checked={cartForm.setEndDate}
                        onChange={handleCartFormChange("setEndDate")}
                      />
                      {cartForm.setEndDate && (
                        <TextField
                          label="End date"
                          type="date"
                          value={cartForm.endDate}
                          onChange={handleCartFormChange("endDate")}
                          min={cartForm.startDate}
                          autoComplete="off"
                        />
                      )}
                    </InlineStack>
                  </BlockStack>
                </BlockStack>
              )}

              {tabs[selectedTabIndex].id === "message" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">Message and language</Text>
                  <TextField
                    label="Minimum quantity limit message"
                    value={cartForm.minQtyMsg}
                    onChange={handleCartFormChange("minQtyMsg")}
                    autoComplete="off"
                    multiline={2}
                  />
                  <TextField
                    label="Maximum quantity limit message"
                    value={cartForm.maxQtyMsg}
                    onChange={handleCartFormChange("maxQtyMsg")}
                    autoComplete="off"
                    multiline={2}
                  />
                  <TextField
                    label="Minimum value limit message"
                    value={cartForm.minValueMsg}
                    onChange={handleCartFormChange("minValueMsg")}
                    autoComplete="off"
                    multiline={2}
                  />
                  <TextField
                    label="Maximum value limit message"
                    value={cartForm.maxValueMsg}
                    onChange={handleCartFormChange("maxValueMsg")}
                    autoComplete="off"
                    multiline={2}
                  />
                </BlockStack>
              )}
            </Card>
          </Layout.Section>
          <Layout.Section secondary>
            <Card>
              <BlockStack gap="200">
                <Text variant="headingMd">Need help?</Text>
                <Text color="subdued" variant="bodySm">
                  Get assistance with setting up your cart limits.
                </Text>
                <Button fullWidth>Contact Support</Button>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
        {toastMarkup}
      </Page>
    );
  }

  // Original LimitTypeSelect page remains the same
  return (
    <Page title="Select limit type">
      <BlockStack gap="400">
        {/* Header (removed dynamic name for simplicity as it's not in this file's context) */}
        <InlineStack align="space-between" blockAlign="center">
          <BlockStack>
            <Text as="h1" variant="headingXl">
              Select a limit type <span role="img" aria-label="wave">👋</span>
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
        <Box
          paddingInline="400"
          paddingBlock="400"
          width="100%"
          display="flex"
          flexDirection="column"
        >
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
            maxWidth: '900px',
            margin: '0 auto',
            width: '100%'
          }}>
            {limitTypes.map((type) => (
              <Card key={type.title} sectioned={false}>
                <BlockStack gap="0">
                  <div style={{
                    width: '100%',
                    height: '200px',
                    backgroundColor: '#f6f6f7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px 8px 0 0',
                    overflow: 'hidden',
                  }}>
                    <img
                      src={type.image}
                      alt={type.title}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        padding: '16px'
                      }}
                    />
                  </div>
                  <div style={{ padding: '20px' }}>
                    <BlockStack gap="200">
                      <InlineStack gap="200" blockAlign="center">
                        <Text variant="headingMd" as="h3">
                          {type.title}
                        </Text>
                        {type.badge && (
                          <Badge status="info">{type.badge}</Badge>
                        )}
                      </InlineStack>
                      <Text color="subdued">
                        {type.description}
                      </Text>
                      {type.title === "Product limit" ? (
                        <Button primary onClick={() => { setShowProductLimitForm(true); setShowCollectionLimitForm(false); setShowCustomerLimitForm(false); setShowCartLimitForm(false); }}>Select</Button>
                      ) : type.title === "Collection limit" ? (
                        <Button primary onClick={() => { setShowCollectionLimitForm(true); setShowProductLimitForm(false); setShowCustomerLimitForm(false); setShowCartLimitForm(false); }}>Select</Button>
                      ) : type.title === "Customer limit" ? (
                        <Button primary onClick={() => { setShowCustomerLimitForm(true); setShowProductLimitForm(false); setShowCollectionLimitForm(false); setShowCartLimitForm(false); }}>Select</Button>
                      ) : type.title === "Cart limit" ? (
                        <Button primary onClick={() => { setShowCartLimitForm(true); setShowProductLimitForm(false); setShowCollectionLimitForm(false); setShowCustomerLimitForm(false); }}>Select</Button>
                      ) : (
                        <Button primary>Select</Button>
                      )}
                    </BlockStack>
                  </div>
                </BlockStack>
              </Card>
            ))}
          </div>
        </Box>
        <Box paddingBlockStart="400" width="100%" display="flex" alignItems="center" justifyContent="center">
          <Text color="subdued">Created by <span style={{ color: '#5c6ac4', fontWeight: 600 }}>Avada</span> with love</Text>
        </Box>
      </BlockStack>
    </Page>
  );
}