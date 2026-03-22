const envName = process.env.ENV_NAME || 'syd';
if (!envName) throw new Error("Env var ENV_NAME must be set");
import { join } from "path";
const envFile = join(".", `.env.${envName}`);
import * as fs from "fs";
if (!fs.existsSync(envFile))
  throw new Error(`Environment file ${envFile} does not exist`);
import * as dotenv from "dotenv";
dotenv.config({
  path: envFile,
});

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  esbuild: {
    supported: {
      'top-level-await': true //browsers can handle top-level-await features
    },
  },
  plugins: [react()],
  server: {
    port: 5174,
    open: true,
    hot: true
  },
  resolve: { alias: { "./runtimeConfig": "./runtimeConfig.browser" } },
  ...(process.env.NODE_ENV === "development" // needed for Amplify, only in DEV mode!
    ? {
        define: {
          global: {},
        },
      }
    : {}),
})