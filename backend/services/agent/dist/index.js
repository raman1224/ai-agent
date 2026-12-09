"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const db_1 = require("./config/db");
const agent_route_1 = __importDefault(require("./routes/agent.route"));
const pdf_storage_1 = require("./pdf/pdf.storage");
const ppt_storage_1 = require("./ppt/ppt.storage");
const imagegen_storage_js_1 = require("./imagegen/imagegen.storage.js");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 8003;
app.use(express_1.default.json());
app.use("/", agent_route_1.default);
app.get("/", (req, res) => {
    res.send("Hello, World! from agent");
});
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    (0, db_1.connectDB)();
    (0, pdf_storage_1.startPdfCleanup)();
    (0, ppt_storage_1.startPptCleanup)();
    (0, imagegen_storage_js_1.startImageCleanup)();
});
