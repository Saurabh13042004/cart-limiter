import React, { useState, useCallback, useEffect } from 'react';
import { 
  Page, 
  Layout, 
  Card, 
  Button, 
  TextField, 
  Select, 
  Toast, 
  Frame,
  Banner,
  Text,
  BlockStack,
  InlineStack,
  Divider
} from '@shopify/polaris';
import { useNavigate } from "@remix-run/react";

export default function CartLimitMonitor() {
  const navigate = useNavigate();
  const [cartData, setCartData] = useState(null);
  const [limits, setLimits] = useState([]);
  const [violations, setViolations] = useState([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [toastActive, setToastActive] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Fetch cart limits from API
  const fetchLimits = useCallback(async () => {
    try {
      const response = await fetch('/api/cart-limits');
      const data = await response.json();
      if (data.success) {
        setLimits(data.limits);
      }
    } catch (error) {
      console.error('Error fetching limits:', error);
    }
  }, []);

  // Monitor cart updates in real-time
  const monitorCart = useCallback(async () => {
    if (!isMonitoring) return;
    
    try {
      // Simulate cart monitoring (replace with actual Shopify API calls)
      const response = await fetch('/api/monitor-cart');
      const data = await response.json();
      
      if (data.cart) {
        setCartData(data.cart);
        
        // Check for violations
        const newViolations = [];
        
        limits.forEach(limit => {
          if (limit.limitType === 'total_quantity' && limit.maxQty) {
            const totalQuantity = data.cart.line_items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
            
            if (totalQuantity > limit.maxQty) {
              newViolations.push({
                type: 'quantity',
                limit: limit.maxQty,
                actual: totalQuantity,
                message: `Cart quantity (${totalQuantity}) exceeds limit (${limit.maxQty})`
              });
            }
          }
          
          if (limit.limitType === 'total_value' && limit.maxValue) {
            const totalValue = data.cart.line_items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0;
            
            if (totalValue > limit.maxValue) {
              newViolations.push({
                type: 'value',
                limit: limit.maxValue,
                actual: totalValue,
                message: `Cart value (${totalValue.toFixed(2)}) exceeds limit (${limit.maxValue})`
              });
            }
          }
        });
        
        setViolations(newViolations);
        
        if (newViolations.length > 0) {
          setToastMessage(`${newViolations.length} cart limit violation(s) detected!`);
          setToastActive(true);
        }
      }
    } catch (error) {
      console.error('Error monitoring cart:', error);
    }
  }, [isMonitoring, limits]);

  // Start/stop monitoring
  const toggleMonitoring = useCallback(() => {
    setIsMonitoring(!isMonitoring);
    if (!isMonitoring) {
      setToastMessage('Cart monitoring started');
      setToastActive(true);
    } else {
      setToastMessage('Cart monitoring stopped');
      setToastActive(true);
    }
  }, [isMonitoring]);

  // Auto-enforce limits
  const autoEnforceLimits = useCallback(async () => {
    try {
      const response = await fetch('/api/enforce-cart-limits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const data = await response.json();
      if (data.success) {
        setToastMessage('Cart limits enforced successfully');
        setToastActive(true);
        monitorCart(); // Refresh cart data
      }
    } catch (error) {
      console.error('Error enforcing limits:', error);
    }
  }, [monitorCart]);

  useEffect(() => {
    fetchLimits();
  }, [fetchLimits]);

  useEffect(() => {
    if (isMonitoring) {
      const interval = setInterval(monitorCart, 5000); // Check every 5 seconds
      return () => clearInterval(interval);
    }
  }, [monitorCart, isMonitoring]);

  const toastMarkup = toastActive ? (
    <Toast content={toastMessage} onDismiss={() => setToastActive(false)} />
  ) : null;

  return (
    <Frame>
      <Page
        title="Cart Limit Monitor"
        subtitle="Monitor and enforce cart limits in real-time"
        backAction={{ content: "Settings", onAction: () => navigate('/app') }}
        primaryAction={{
          content: isMonitoring ? 'Stop Monitoring' : 'Start Monitoring',
          onAction: toggleMonitoring
        }}
        secondaryActions={[
          { content: 'Enforce Limits', onAction: autoEnforceLimits },
          { content: 'Configure Limits', onAction: () => navigate('/app/settings') }
        ]}
      >
        <Layout>
          <Layout.Section>
            {violations.length > 0 && (
              <Card>
                <Banner status="critical">
                  <BlockStack gap="200">
                    <Text variant="headingMd">Cart Limit Violations Detected</Text>
                    {violations.map((violation, index) => (
                      <Text key={index} color="critical">
                        • {violation.message}
                      </Text>
                    ))}
                  </BlockStack>
                </Banner>
              </Card>
            )}

            <Card>
              <BlockStack gap="400">
                <Text variant="headingMd">Current Cart Status</Text>
                <Divider />
                
                {cartData ? (
                  <BlockStack gap="300">
                    <InlineStack gap="400" wrap>
                      <div>
                        <Text variant="headingSm">Total Items</Text>
                        <Text variant="bodyLg">
                          {cartData.line_items?.reduce((sum, item) => sum + item.quantity, 0) || 0}
                        </Text>
                      </div>
                      <div>
                        <Text variant="headingSm">Total Value</Text>
                        <Text variant="bodyLg">
                          ${cartData.line_items?.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2) || '0.00'}
                        </Text>
                      </div>
                    </InlineStack>
                    
                    {cartData.line_items && cartData.line_items.length > 0 && (
                      <div>
                        <Text variant="headingSm">Cart Items</Text>
                        <BlockStack gap="200">
                          {cartData.line_items.map((item, index) => (
                            <InlineStack key={index} gap="200" blockAlign="center">
                              <Text>{item.title || item.name}</Text>
                              <Text>Qty: {item.quantity}</Text>
                              <Text>${(item.price * item.quantity).toFixed(2)}</Text>
                            </InlineStack>
                          ))}
                        </BlockStack>
                      </div>
                    )}
                  </BlockStack>
                ) : (
                  <Text color="subdued">
                    {isMonitoring ? 'Monitoring for cart updates...' : 'Start monitoring to view cart data'}
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section secondary>
            <Card>
              <BlockStack gap="400">
                <Text variant="headingMd">Active Limits</Text>
                <Divider />
                
                {limits.length > 0 ? (
                  <BlockStack gap="300">
                    {limits.map((limit, index) => (
                      <Card key={index} sectioned>
                        <BlockStack gap="200">
                          <Text variant="headingSm">{limit.limitName}</Text>
                          <Text color="subdued">
                            Type: {limit.limitType.replace('_', ' ').toUpperCase()}
                          </Text>
                          {limit.maxQty && (
                            <Text>Max Quantity: {limit.maxQty}</Text>
                          )}
                          {limit.maxValue && (
                            <Text>Max Value: ${limit.maxValue}</Text>
                          )}
                        </BlockStack>
                      </Card>
                    ))}
                  </BlockStack>
                ) : (
                  <Text color="subdued">No active limits configured</Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
        {toastMarkup}
      </Page>
    </Frame>
  );
}
