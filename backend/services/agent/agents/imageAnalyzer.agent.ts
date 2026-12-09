import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels"
import fs from "fs/promises"
export const imageAnalyzer = async (state: any) => {
    try {
        const llm=await getModel("imageAnalyer")
        const imageBuffer = await fs.readFile(state.file.path)
        const base64Image = imageBuffer.toString("base64")

        const messages=[
            new SystemMessage(
`you are Nirnaaya AI image analyzer agents. 
rules:
- anlyze only the uploaded image.
- answer the users question accurately.
- if text exists in the image, extract it.
- if charts or tables exist, explain them.
- if something is unclear, say so.
- use markdown when helpful.
- donot hallucinate. 
`
            ),
            new HumanMessage(
                {
                    content: [
                        {
                            type: "text",
                            text: state.prompt || "analyze the image"
                        }, 
                        {
                            type: "image_url",
                            "image_url": {
                                url:`data:${state.file.mimetype};base64,${base64Image}`
                            }
                        }
                    ]
                }
            ) 
        ]
        const response = await llm.invoke(messages)
        return {
            ...state,
            aiResponse:response.content 
        }
    } catch (error) {
      console.log(error);
      return {
        ...state,
        aiResponse: "failed to analyze file"
      }
      
        
    }
    finally{
       await fs.unlink(state.file.path)
    }
}