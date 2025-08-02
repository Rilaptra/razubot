import express from "express";
import * as fs from "fs";
import * as path from "path";
import { loggerBot } from "../utils/Utils";
import { CustomClient } from "../utils/types";

const isDevelopment = __dirname.includes("src");
const ts = isDevelopment ? "ts" : "js";

export function startApiServer(client: CustomClient, apiPort: string | number) {
  const app = express();
  const port = apiPort || 3000;
  app.get("/", (req, res) => {
    res.send("API server is running!");
  });
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization"
    );
    next();
  });
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use("/api", (req, res, next) => {
    req.client = client;
    next();
  });
  fs.readdirSync(path.join(__dirname, "../api")).forEach((route) => {
    app.use(`/api/${route}`, require(`../api/${route}/${route}.${ts}`).default);
  });
  app.listen(port, () => {
    loggerBot(`API server is running on port ${port}`, false);
  });
}
