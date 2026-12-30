import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { vectorStore } from "../config/vectorDb";
import fs from "fs"
import {PDFParse} from "pdf-parse"
import { getModel } from "../config/llmModels"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
export const pdfRag = async (state: any) => {
    try {
        const buffer = fs.readFileSync(state.file.path)
        const pdf = new PDFParse({
            data: buffer
        })
         const result = pdf.getText()
         const text = (await result).text
         const spilliter = new RecursiveCharacterTextSplitter({
            chunkSize:1000,
            chunkOverlap:200
         })
         const docs = await spilliter.createDocuments([text])
         const collectionName = `pdf-${Date.now()}`;
         const store = await vectorStore(docs, collectionName)
         const relevantDocs = await store.similaritySearch(state.prompt, 5)
         const context = relevantDocs.map(d=>d.pageContent).join("\n\n")
         const llm=await getModel("pdfRag")

         const messages=[
            new SystemMessage(`you are Nirnaaya AI  PDF assistant.
                Rules:
                -answer only from the uploaded pdf.
                -never make up information.
                -if the answer is not present in the PDF, reply: 
                "i couldn't find this information in the uploaded PDF.
                -use markdown formatting.
                `),
            new HumanMessage(`
                Context: ${context}
                Question:${state.prompt}
                `)
         ]
         const response = await llm.invoke(messages)
         return {
            ...state,
            aiResponse:(await response).content
         }

    } catch (error) {
        console.log(error);
        
                 return {
            ...state,
            aiResponse:"failed to analyze pdf"
         }

    }finally{
        fs.unlinkSync(state.file.path)
    }
}