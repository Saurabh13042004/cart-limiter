import { Javy, JavyConfig } from "@shopify/javy-js";
import { shopify } from "./shopify";

const javy = new Javy(shopify);
const config = {
  // The name of the export in your entrypoint that will be executed.
  export: "run",
};

javy.build(config);
