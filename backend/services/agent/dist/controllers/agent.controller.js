"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.agent = void 0;
const axios_1 = __importDefault(require("axios"));
const graph_1 = require("../graph/graph");
const memory_1 = require("../config/memory");
const agent = async (req, res) => {
    try {
        const { prompt, conversationId, agent: selectedAgent } = req.body;
        const file = req.file;
        // The gateway adds this header only for authenticated users.
        const authenticatedUserId = req.headers["x-user-id"];
        const isLoggedIn = typeof authenticatedUserId === "string" &&
            authenticatedUserId.trim().length > 0;
        if (typeof prompt !== "string" ||
            !prompt.trim() ||
            typeof conversationId !== "string" ||
            !conversationId.trim()) {
            return res.status(400).json({
                message: "Prompt and conversationId are required",
            });
        }
        // Guests receive a temporary identity for LangGraph memory.
        const userId = isLoggedIn
            ? authenticatedUserId
            : `guest:${conversationId}`;
        // Only logged-in users save messages to the Chat service / MongoDB.
        if (isLoggedIn) {
            await axios_1.default.post(`${process.env.CHAT_SERVICE}/save-message`, {
                conversationId,
                role: "user",
                content: prompt,
            }, {
                headers: {
                    "x-user-id": userId,
                },
            });
        }
        // Add the current prompt to temporary/normal Redis memory
        // before invoking the graph, so agents can use it as context.
        await (0, memory_1.addMessage)({
            conversationId,
            role: "user",
            content: prompt,
            isGuest: !isLoggedIn,
        });
        const result = await graph_1.graph.invoke({
            prompt,
            conversationId,
            agent: selectedAgent,
            userId,
            file
        });
        if (typeof result.aiResponse !== "string") {
            throw new Error("Agent did not return a text response");
        }
        // Save the AI response in Redis memory.
        await (0, memory_1.addMessage)({
            conversationId,
            role: "assistant",
            content: result.aiResponse,
            isGuest: !isLoggedIn,
        });
        // Only logged-in users save the AI response to MongoDB.
        if (isLoggedIn) {
            await axios_1.default.post(`${process.env.CHAT_SERVICE}/save-message`, {
                conversationId,
                role: "assistant",
                content: result.aiResponse,
                images: result.images,
                artifacts: result.artifacts,
            }, {
                headers: {
                    "x-user-id": userId,
                },
            });
        }
        return res.status(200).json({
            answer: result.aiResponse,
            images: result.images,
            artifacts: result.artifacts,
        });
    }
    catch (error) {
        console.error("Agent request failed:", error);
        if (axios_1.default.isAxiosError(error)) {
            console.error("Chat service error:", error.response?.data);
        }
        const genericMessage = "Agent request failed. Check the agent service logs and model API configuration.";
        const knownMessage = error instanceof Error &&
            (error.message === "GROQ_API_KEY is not configured" ||
                error.message.startsWith("Coding model "))
            ? error.message
            : undefined;
        return res.status(500).json({
            message: knownMessage ??
                (process.env.NODE_ENV === "production" || !(error instanceof Error)
                    ? genericMessage
                    : error.message),
        });
    }
};
exports.agent = agent;
