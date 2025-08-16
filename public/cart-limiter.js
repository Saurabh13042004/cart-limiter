/**
 * Cart Limiter Frontend Validation Script
 * This script validates cart contents against configured limits and displays messages
 */

class CartLimiter {
  constructor(options = {}) {
    this.appUrl = options.appUrl || window.location.origin;
    this.shopDomain = options.shopDomain || window.Shopify?.shop;
    this.debug = options.debug || false;
    this.currentCart = null;
    this.validationTimeout = null;
    
    // DOM elements for displaying messages
    this.messageContainer = null;
    this.checkoutButtons = [];
    
    this.init();
  }

  init() {
    if (this.debug) console.log('CartLimiter: Initializing...');
    
    // Create message container
    this.createMessageContainer();
    
    // Find checkout buttons
    this.findCheckoutButtons();
    
    // Listen for cart updates
    this.bindCartEvents();
    
    // Initial validation
    this.validateCart();
  }

  createMessageContainer() {
    // Create a container for displaying limit messages
    this.messageContainer = document.createElement('div');
    this.messageContainer.id = 'cart-limiter-messages';
    this.messageContainer.style.cssText = `
      position: relative;
      margin: 15px 0;
      padding: 15px;
      border-radius: 6px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.4;
      display: none;
    `;
    
    // Insert before cart form or checkout buttons
    const cartForm = document.querySelector('form[action="/cart"]') || 
                    document.querySelector('.cart-form') ||
                    document.querySelector('.cart') ||
                    document.querySelector('[data-cart]');
    
    if (cartForm) {
      cartForm.insertBefore(this.messageContainer, cartForm.firstChild);
    } else {
      // Fallback: insert at top of body
      document.body.insertBefore(this.messageContainer, document.body.firstChild);
    }
  }

  findCheckoutButtons() {
    // Common selectors for checkout buttons
    const selectors = [
      'button[name="add"]',
      'input[name="add"]',
      'button[type="submit"]',
      '.btn--checkout',
      '.cart__checkout',
      '.checkout-button',
      '[data-checkout]',
      'a[href="/checkout"]',
      'a[href*="checkout"]'
    ];
    
    this.checkoutButtons = [];
    selectors.forEach(selector => {
      const buttons = document.querySelectorAll(selector);
      buttons.forEach(button => {
        if (!this.checkoutButtons.includes(button)) {
          this.checkoutButtons.push(button);
        }
      });
    });
    
    if (this.debug) console.log('CartLimiter: Found checkout buttons:', this.checkoutButtons);
  }

  bindCartEvents() {
    // Listen for various cart update events
    const events = ['cart:updated', 'cart:change', 'cart:add', 'cart:remove'];
    
    events.forEach(eventName => {
      document.addEventListener(eventName, () => {
        if (this.debug) console.log(`CartLimiter: ${eventName} event detected`);
        this.debounceValidation();
      });
    });

    // Listen for quantity changes
    document.addEventListener('change', (e) => {
      if (e.target.name && e.target.name.includes('quantity') || 
          e.target.classList.contains('quantity') ||
          e.target.type === 'number') {
        this.debounceValidation();
      }
    });

    // Listen for add to cart button clicks
    document.addEventListener('click', (e) => {
      if (e.target.name === 'add' || 
          e.target.classList.contains('add-to-cart') ||
          e.target.closest('.add-to-cart')) {
        setTimeout(() => this.debounceValidation(), 500); // Delay to allow cart update
      }
    });
  }

  debounceValidation() {
    clearTimeout(this.validationTimeout);
    this.validationTimeout = setTimeout(() => {
      this.validateCart();
    }, 300);
  }

  async validateCart() {
    try {
      // Get current cart data
      const cart = await this.fetchCart();
      if (!cart) return;

      this.currentCart = cart;

      // Prepare cart items for validation
      const cartItems = cart.items.map(item => ({
        quantity: item.quantity,
        price: item.price, // Already in cents from Shopify
        weight: item.grams || 0,
        product_id: item.product_id,
        variant_id: item.variant_id
      }));

      if (this.debug) console.log('CartLimiter: Validating cart:', cartItems);

      // Call validation API
      const response = await fetch(`${this.appUrl}/api/cart-limit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Shop-Domain': this.shopDomain
        },
        body: JSON.stringify({ cartItems })
      });

      const result = await response.json();

      if (this.debug) console.log('CartLimiter: Validation result:', result);

      // Display result
      this.displayValidationResult(result);

    } catch (error) {
      console.error('CartLimiter: Validation error:', error);
      this.hideMessage();
    }
  }

  async fetchCart() {
    try {
      const response = await fetch('/cart.js');
      if (!response.ok) throw new Error('Failed to fetch cart');
      return await response.json();
    } catch (error) {
      console.error('CartLimiter: Failed to fetch cart:', error);
      return null;
    }
  }

  displayValidationResult(result) {
    if (result.valid) {
      this.hideMessage();
      this.enableCheckoutButtons();
    } else {
      this.showErrorMessage(result.error, result);
      this.disableCheckoutButtons();
    }
  }

  showErrorMessage(message, result = {}) {
    if (!this.messageContainer) return;

    // Style as error message
    this.messageContainer.style.cssText += `
      display: block;
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    `;

    let html = `
      <div style="display: flex; align-items: flex-start; gap: 10px;">
        <span style="color: #dc2626; font-size: 18px;">⚠️</span>
        <div style="flex: 1;">
          <div style="font-weight: 600; margin-bottom: 5px;">Cart Limit Exceeded</div>
          <div>${message}</div>
    `;

    // Add contact button if provided
    if (result.contactButtonText && result.contactButtonMsg) {
      html += `
        <div style="margin-top: 10px;">
          <button 
            onclick="alert('${result.contactButtonMsg.replace(/'/g, "\\'")}')" 
            style="
              background: #dc2626; 
              color: white; 
              border: none; 
              padding: 8px 16px; 
              border-radius: 4px; 
              cursor: pointer;
              font-size: 13px;
            "
          >
            ${result.contactButtonText}
          </button>
        </div>
      `;
    }

    html += `
        </div>
      </div>
    `;

    this.messageContainer.innerHTML = html;
  }

  hideMessage() {
    if (this.messageContainer) {
      this.messageContainer.style.display = 'none';
    }
  }

  disableCheckoutButtons() {
    this.checkoutButtons.forEach(button => {
      button.disabled = true;
      button.style.opacity = '0.5';
      button.style.cursor = 'not-allowed';
      
      // Store original text if it's a checkout link
      if (!button.dataset.originalText && button.tagName === 'A') {
        button.dataset.originalText = button.textContent;
        button.textContent = 'Checkout Unavailable';
        button.style.pointerEvents = 'none';
      }
    });
  }

  enableCheckoutButtons() {
    this.checkoutButtons.forEach(button => {
      button.disabled = false;
      button.style.opacity = '1';
      button.style.cursor = 'pointer';
      
      // Restore original text for checkout links
      if (button.dataset.originalText) {
        button.textContent = button.dataset.originalText;
        delete button.dataset.originalText;
        button.style.pointerEvents = 'auto';
      }
    });
  }
}

// Auto-initialize when DOM is ready
function initCartLimiter() {
  if (typeof window.Shopify !== 'undefined') {
    window.cartLimiter = new CartLimiter({
      debug: false, // Set to true for debugging
      shopDomain: window.Shopify.shop
    });
  }
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCartLimiter);
} else {
  initCartLimiter();
}
