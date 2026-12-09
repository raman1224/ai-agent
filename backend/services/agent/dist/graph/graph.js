"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.graph = void 0;
const langgraph_1 = require("@langchain/langgraph");
const state_1 = require("./state");
const chat_agent_1 = require("../agents/chat.agent");
const search_agent_1 = require("../agents/search.agent");
const coding_agent_1 = require("../agents/coding.agent");
const pdf_agent_1 = require("../agents/pdf.agent");
const ppt_agent_1 = require("../agents/ppt.agent");
const router_js_1 = require("./router.js");
const image_agent_1 = require("../agents/image.agent");
const pdfRag_agent_1 = require("../agents/pdfRag.agent");
const imageAnalyzer_agent_1 = require("../agents/imageAnalyzer.agent");
const workflow = new langgraph_1.StateGraph(state_1.agentState)
    .addNode("router", router_js_1.router)
    .addNode("chat", chat_agent_1.chatAgent)
    .addNode("search", search_agent_1.searchAgent)
    .addNode("coding", coding_agent_1.codingAgent)
    .addNode("pdf", pdf_agent_1.pdfAgent)
    .addNode("ppt", ppt_agent_1.pptAgent)
    .addNode("image", image_agent_1.imageAgent)
    .addNode("pdfRag", pdfRag_agent_1.pdfRag)
    .addNode("imageAnalyzer", imageAnalyzer_agent_1.imageAnalyzer);
workflow.addEdge("__start__", "router");
workflow.addConditionalEdges("router", (state) => {
    switch (state.agent) {
        case "chat":
            return "chat";
        case "search":
            return "search";
        case "coding":
            return "coding";
        case "pdf":
            return "pdf";
        case "ppt":
            return "ppt";
        case "image":
            return "image";
        case "pdfRag":
            return "pdfRag";
        case "imageAnalyzer":
            return "imageAnalyzer";
        default:
            return "__end__";
    }
}, {
    chat: "chat",
    search: "search",
    coding: "coding",
    pdf: "pdf",
    ppt: "ppt",
    image: "image",
    pdfRag: "pdfRag",
    imageAnalyzer: "imageAnalyzer",
    "__end__": "__end__"
});
workflow.addEdge("search", "chat");
workflow.addEdge("chat", "__end__");
workflow.addEdge("coding", "__end__");
workflow.addEdge("pdf", "__end__");
workflow.addEdge("ppt", "__end__");
workflow.addEdge("image", "__end__");
workflow.addEdge("pdfRag", "__end__");
workflow.addEdge("imageAnalyzer", "__end__");
exports.graph = workflow.compile();
