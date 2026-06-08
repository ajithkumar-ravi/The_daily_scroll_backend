import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// Load .env from the workspace root
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import app from "./app";

if (process.env.START_LOCAL_SERVER === "true") {
  const PORT = process.env.PORT || 8080;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

// Export the Express app for Vercel serverless deployment
export default app;