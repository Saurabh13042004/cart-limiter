import { flatRoutes } from "@remix-run/fs-routes";

export default flatRoutes([
  ["/app/product-limit", "./routes/app.product-limit.jsx"],
  ["/app/customer-limit", "./routes/app.customer-limit.jsx"],
  ["/app/collection-limit", "./routes/app.collection-limit.jsx"],
  ["/app/order-limit", "./routes/app.order-limit.jsx"],
  ["/app/settings", "./routes/app.settings.jsx"],
  ["/app/help", "./routes/app.help.jsx"],
  ["/order-limits/type", "./routes/order-limits.type.jsx"],
  ["/cart-limits/type", "./routes/cart-limits.type.jsx"],
]);
