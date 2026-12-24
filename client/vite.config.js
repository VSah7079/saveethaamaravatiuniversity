import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      "d17a-2409-40f0-115f-fe29-1c74-cacf-7d93-89ec.ngrok-free.app",
      "8fa2-2409-40f0-11cf-635d-3574-d86-b12a-80fb.ngrok-free.app",
      "3977-2409-40f0-fa-f366-9819-db12-1827-ec8b.ngrok-free.app",
      "6926-2409-40f0-10c-18bd-b55c-afe9-8b3e-2b25.ngrok-free.app",
    ],
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
