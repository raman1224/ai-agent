"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.codingAgent = void 0;
const llmModels_1 = require("../config/llmModels");
const getText = (content) => {
    if (typeof content === "string") {
        return content;
    }
    if (Array.isArray(content)) {
        return content
            .map((block) => {
            if (typeof block === "string") {
                return block;
            }
            if (typeof block === "object" &&
                block !== null &&
                "text" in block &&
                typeof block.text === "string") {
                return block.text;
            }
            return "";
        })
            .join("");
    }
    return String(content ?? "");
};
const getProjectFiles = (response) => {
    const taggedFiles = Array.from(response.matchAll(/<file\s+name=["']([^"']+)["']\s*>([\s\S]*?)<\/file>/gi), ([, name, content]) => ({
        name: name.trim(),
        content: content.replace(/^\r?\n|\r?\n$/g, ""),
    }));
    if (taggedFiles.length > 0) {
        return taggedFiles;
    }
    const json = response
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
    const start = json.indexOf("{");
    const end = json.lastIndexOf("}");
    if (start === -1 || end < start) {
        throw new Error("Coding model returned invalid project JSON. Please retry.");
    }
    let project;
    try {
        project = JSON.parse(json.slice(start, end + 1));
    }
    catch {
        throw new Error("Coding model returned invalid project JSON. Please retry.");
    }
    if (typeof project !== "object" ||
        project === null ||
        !("files" in project) ||
        !Array.isArray(project.files)) {
        throw new Error("Coding model did not return any project files. Please retry.");
    }
    const files = project.files.filter((file) => typeof file === "object" &&
        file !== null &&
        "name" in file &&
        typeof file.name === "string" &&
        "content" in file &&
        typeof file.content === "string");
    if (files.length === 0) {
        throw new Error("Coding model did not return any project files. Please retry.");
    }
    return files;
};
const codingAgent = async (state) => {
    const intentLlm = await (0, llmModels_1.getModel)("intent");
    const llm = await (0, llmModels_1.getModel)("coding");
    const intentRes = await intentLlm.invoke(`
        you are an intent classifier.
        return only one of these value.
        CODE_GENERATION
        CODE_REVIEW
        CODE_EXPLANATION
        DEBUGGING
        OPTIMIZATION
        CONVERSION
        DOCUMENTATION
        User Request:
        ${state.prompt}
        `);
    const intentText = getText(intentRes.content).trim().toUpperCase();
    const supportedIntents = [
        "CODE_GENERATION",
        "CODE_REVIEW",
        "CODE_EXPLANATION",
        "DEBUGGING",
        "OPTIMIZATION",
        "CONVERSION",
        "DOCUMENTATION",
    ];
    const intent = supportedIntents.find((candidate) => intentText.includes(candidate)) ??
        "CODE_GENERATION";
    if (intent === "CODE_GENERATION") {
        const prompt = `
            You are Nirnaaya AI Coding Agent.
            
            generate the requested project.

            Default stack:
            - HTML
            - CSS 
            - JavaScript

            use React / Next.js / Vue ONLY if explicitly requested.

            Rules:
            - Responsive
            - Modern UI
            - CSS Variables
            - Flexbox/Grid
            - Smooth Scroll
            - Hover Effects
            - Beautiful spacing
            - Single page unless user asks otherwise.

            IMAGES 
            ================
            Always use real Unsplash images.
            Never use placeholders.
        
            Return only these file blocks, with complete file contents and no markdown fences:
            <file name="index.html">
            ...
            </file>
            <file name="style.css">
            ...
            </file>
            <file name="script.js">
            ...
            </file>

        Rules:
         - Include all three files, even if a file has no styles or scripts.
         - Do not put JSON or markdown fences around the file blocks.
         - No explanation
         - No extra text
         - Never mention intent

        User Request:
        ${state.prompt}

            `;
        const res = await llm.invoke(prompt);
        const files = getProjectFiles(getText(res.content));
        return {
            ...state,
            aiResponse: "Code generated successfully.",
            artifacts: [
                {
                    id: Date.now(),
                    type: "Project",
                    files,
                    title: state.prompt,
                },
            ],
        };
    }
    const res = await llm.invoke(`
       The user's request is:
       ${intent}
       Return Markdown only.
       Never generate project files.
       use heading like:

       # Overview
       ## Explanation
       ## Problems
       ## Improvements
       ## Best Practices
       ## Optimized code (if needed)

       User Request:
       ${state.prompt}
    `);
    return {
        ...state,
        aiResponse: getText(res.content),
        artifacts: [],
    };
};
exports.codingAgent = codingAgent;
