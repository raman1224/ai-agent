import "dotenv/config";
import express from "express";
import { connectDB } from "./config/db";
import router from "./routes/agent.route";
import { startPdfCleanup } from "./pdf/pdf.storage";
import { startPptCleanup } from "./ppt/ppt.storage";
import { startImageCleanup } from "./imagegen/imagegen.storage.js";
const app = express();
const PORT = process.env.PORT || 8003;

app.use(express.json());
app.use("/", router)
app.get("/", (req, res) => {
  res.send("Hello, World! from agent");
});
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  connectDB();
  startPdfCleanup();
  startPptCleanup();
  startImageCleanup();
});