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
import prisma from "../db.server";

// Handle form submissions (CREATE/UPDATE/DELETE)
export const action = async ({ request }) => {
  try {
    // Get shop from request headers or use a default for testing
    const shop = "credenceapps.myshopify.com"; // Hardcode for now

    const formData = await request.formData();
    const method = formData.get('_method') || 'POST';
    const editId = formData.get('editId');

    // Convert FormData to object
    const data = Object.fromEntries(formData);
    
    console.log('Cart Limit Action called with method:', method);
    console.log('Shop:', shop);
    console.log('Data:', data);

    switch (method) {
      case 'POST': {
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
      }

      case 'PUT': {
        // UPDATE - Update existing cart limit
        if (!editId) {
          return json({ success: false, error: "Limit ID is required for update" }, { status: 400 });
        }

        const updatedLimit = await prisma.cartLimit.update({
          where: { id: editId, shopId: shop },
          data: {
            limitName: data.limitName,
            limitType: data.limitType || 'total_quantity',
            minValue: data.minValue ? parseInt(data.minValue) * 100 : null,
            maxValue: data.maxValue ? parseInt(data.maxValue) * 100 : null,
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
          },
        });
        
        console.log('Updated cart limit:', updatedLimit);
        return json({ success: true, limit: updatedLimit, message: "Cart limit updated successfully!" });
      }

      default:
        return json({ success: false, error: "Method not allowed" }, { status: 405 });
    }
  } catch (error) {
    console.error(`Error handling cart limit request:`, error);
    
    return json({ 
      success: false, 
      error: "An error occurred while processing your request: " + error.message 
    }, { status: 500 });
  }
};

export default function CartLimitForm() {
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

  // Cart limit form state
  const [form, setForm] = useState({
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

  const handleFormChange = useCallback(
    (field) => (value) => {
      setForm((prevForm) => ({ ...prevForm, [field]: value }));
    },
    [],
  );

  const handleSave = async () => {
    const method = isEditMode ? 'PUT' : 'POST';
    
    // Use app route instead of api route to maintain session
    const action = '/cart-limits/type';

    // Submit as FormData with method override
    const formData = new FormData();
    formData.append('_method', method);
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

  // Handle fetcher response
  useEffect(() => {
    if (fetcher.data?.success) {
      setToastContent(fetcher.data.message || "Cart limit saved successfully!");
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

  // Options for Select components
  const limitTypeOptions = [
    { label: "Total quantity", value: "total_quantity" },
    { label: "Total value", value: "total_value" },
    { label: "Total weight", value: "total_weight" },
  ];

  const currencyOptions = [
    { label: "USD ($)", value: "USD" },
    { label: "EUR (€)", value: "EUR" },
    { label: "GBP (£)", value: "GBP" },
    { label: "INR (₹)", value: "INR" },
  ];

  const weightUnitOptions = [
    { label: "Kilograms (kg)", value: "kg" },
    { label: "Pounds (lbs)", value: "lbs" },
    { label: "Grams (g)", value: "g" },
  ];

  const customerOptions = [
    { label: "All customers", value: "all" },
    { label: "Specific customer tags", value: "tags" },
  ];

  const notifyWhenOptions = [
    { label: "The limit has been reached", value: "reached" },
  ];

  const rePurchaseLimitOptions = [
    { label: "No re-purchase limit", value: "none" },
  ];

  return (
    <Frame>
      <Page
        title="Cart limit"
        backAction={{ content: "Limit types", onAction: () => navigate('/order-limits/type') }}
        primaryAction={{ content: "Save", onAction: handleSave }}
        secondaryActions={[
          { content: "Discard", onAction: () => navigate('/order-limits/type') },
        ]}
      >
        <Layout>
          <Layout.Section>
            {/* Required notification block */}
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

            {/* Tabs and Form Content */}
            <Card>
              <Tabs tabs={tabs} selected={selectedTabIndex} onSelect={handleTabChange} fitted>
                {/* Polaris Tabs component renders the tab buttons, content goes below based on selectedTabIndex */}
              </Tabs>
              <Divider />

              {/* General Tab Content */}
              {tabs[selectedTabIndex].id === "general" && (
                <BlockStack gap="400" paddingBlockStart="400">
                  <Text variant="headingMd">General Settings</Text>

                  <TextField
                    label="Limit Name"
                    value={form.limitName}
                    onChange={handleFormChange("limitName")}
                    helpText="Name of this cart limit campaign which only you can see."
                    autoComplete="off"
                  />

                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit Type</Text>
                    <Select
                      label="What to limit in the cart"
                      options={limitTypeOptions}
                      value={form.limitType}
                      onChange={handleFormChange("limitType")}
                    />
                  </BlockStack>

                  <BlockStack gap="300">
                    <Text variant="headingMd">Limit Conditions</Text>
                    
                    {/* Quantity Limits */}
                    {form.limitType === "total_quantity" && (
                      <InlineStack gap="400" wrap>
                        <TextField
                          label="Minimum total quantity"
                          type="number"
                          value={form.minQty}
                          onChange={handleFormChange("minQty")}
                          min={0}
                          autoComplete="off"
                          inputMode="numeric"
                          helpText="Minimum number of items in cart"
                        />
                        <TextField
                          label="Maximum total quantity"
                          type="number"
                          value={form.maxQty}
                          onChange={handleFormChange("maxQty")}
                          min={parseInt(form.minQty) || 0}
                          autoComplete="off"
                          inputMode="numeric"
                          helpText="Maximum number of items in cart"
                        />
                      </InlineStack>
                    )}

                    {/* Value Limits */}
                    {form.limitType === "total_value" && (
                      <>
                        <Select
                          label="Currency"
                          options={currencyOptions}
                          value={form.currency}
                          onChange={handleFormChange("currency")}
                        />
                        <InlineStack gap="400" wrap>
                          <TextField
                            label="Minimum cart value"
                            type="number"
                            value={form.minValue}
                            onChange={handleFormChange("minValue")}
                            min={0}
                            autoComplete="off"
                            inputMode="numeric"
                            helpText="Minimum total cart value"
                            prefix={form.currency === "USD" ? "$" : form.currency === "EUR" ? "€" : form.currency === "GBP" ? "£" : "₹"}
                          />
                          <TextField
                            label="Maximum cart value"
                            type="number"
                            value={form.maxValue}
                            onChange={handleFormChange("maxValue")}
                            min={parseInt(form.minValue) || 0}
                            autoComplete="off"
                            inputMode="numeric"
                            helpText="Maximum total cart value"
                            prefix={form.currency === "USD" ? "$" : form.currency === "EUR" ? "€" : form.currency === "GBP" ? "£" : "₹"}
                          />
                        </InlineStack>
                      </>
                    )}

                    {/* Weight Limits */}
                    {form.limitType === "total_weight" && (
                      <>
                        <Select
                          label="Weight Unit"
                          options={weightUnitOptions}
                          value={form.weightUnit}
                          onChange={handleFormChange("weightUnit")}
                        />
                        <InlineStack gap="400" wrap>
                          <TextField
                            label="Minimum cart weight"
                            type="number"
                            value={form.minWeight}
                            onChange={handleFormChange("minWeight")}
                            min={0}
                            step={0.1}
                            autoComplete="off"
                            inputMode="numeric"
                            helpText="Minimum total cart weight"
                            suffix={form.weightUnit}
                          />
                          <TextField
                            label="Maximum cart weight"
                            type="number"
                            value={form.maxWeight}
                            onChange={handleFormChange("maxWeight")}
                            min={parseFloat(form.minWeight) || 0}
                            step={0.1}
                            autoComplete="off"
                            inputMode="numeric"
                            helpText="Maximum total cart weight"
                            suffix={form.weightUnit}
                          />
                        </InlineStack>
                      </>
                    )}
                  </BlockStack>

                  <BlockStack gap="300">
                    <Text variant="headingMd">Customer Targeting</Text>
                    <Select
                      label="Apply to customers"
                      options={customerOptions}
                      value={form.applyToCustomers}
                      onChange={handleFormChange("applyToCustomers")}
                    />
                    
                    {form.applyToCustomers === "tags" && (
                      <TextField
                        label="Customer tags"
                        value={form.customerTags}
                        onChange={handleFormChange("customerTags")}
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
                          min={form.startDate}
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
                      helpText="For a period of time, total purchases from each customer cannot exceed limit."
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
                      multiline={3}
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
                    Customers browsing in languages that are not supported will see content in default language.
                  </Text>
                  <Divider />
                  <BlockStack gap="300">
                    <Text variant="headingLg">English (Default)</Text>
                    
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
                      label="Minimum value limit message"
                      value={form.minValueMsg}
                      onChange={handleFormChange("minValueMsg")}
                      autoComplete="off"
                      multiline={2}
                    />
                    <TextField
                      label="Maximum value limit message"
                      value={form.maxValueMsg}
                      onChange={handleFormChange("maxValueMsg")}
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
                  </BlockStack>
                  
                  <BlockStack gap="200">
                    <Text variant="bodyMd">Variables you can use:</Text>
                    <Text color="subdued" variant="bodySm">
                      {`{{minimum_cart_quantity}}: Minimum number of items allowed in cart`}
                      <br />
                      {`{{maximum_cart_quantity}}: Maximum number of items allowed in cart`}
                      <br />
                      {`{{minimum_cart_value}}: Minimum cart value`}
                      <br />
                      {`{{maximum_cart_value}}: Maximum cart value`}
                      <br />
                      {`{{minimum_cart_weight}}: Minimum cart weight`}
                      <br />
                      {`{{maximum_cart_weight}}: Maximum cart weight`}
                      <br />
                      {`{{currency}}: Currency symbol`}
                      <br />
                      {`{{weight_unit}}: Weight unit`}
                      <br />
                      {`{{Button text}}: Variable to add 'Contact us button' into 'Contact us' message`}
                    </Text>
                  </BlockStack>

                  {/* Preview block */}
                  <LegacyCard sectioned>
                    <Text variant="headingMd">Preview</Text>
                    <InlineStack gap="400" blockAlign="center" wrap>
                      <Box width="80px" height="80px" background="bg-surface" borderColor="border" borderWidth="1">
                        <img src="https://via.placeholder.com/80" alt="Cart preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      </Box>
                      <BlockStack gap="100">
                        <Text variant="bodyMd" fontWeight="semibold">Shopping Cart</Text>
                        <Text variant="bodyMd">Total: $150.00</Text>
                        <Text variant="bodyMd">Items: 12</Text>
                        <Text color="critical" alignment="start">
                          {form.limitType === "total_quantity" && form.maxQty && 
                            form.maxQtyMsg.replace('{{maximum_cart_quantity}}', form.maxQty)
                          }
                          {form.limitType === "total_value" && form.maxValue && 
                            form.maxValueMsg.replace('{{maximum_cart_value}}', form.maxValue).replace('{{currency}}', form.currency)
                          }
                          {form.limitType === "total_weight" && form.maxWeight && 
                            form.maxWeightMsg.replace('{{maximum_cart_weight}}', form.maxWeight).replace('{{weight_unit}}', form.weightUnit)
                          }
                        </Text>
                        <ButtonGroup>
                          <Button primary>CHECKOUT</Button>
                          <Button>CONTINUE SHOPPING</Button>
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
                  Get assistance with setting up your cart limits.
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
