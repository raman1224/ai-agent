import {QdrantVectorStore} from "@langchain/qdrant"
import dotenv from "dotenv"
import { embeddings } from "./embeddings"
import { Document } from "@langchain/core/documents"
dotenv.config()

export const vectorStore = async (docs: Document[], collectionName: string): Promise<QdrantVectorStore> => {
    return await QdrantVectorStore.fromDocuments(docs, embeddings, {
        url: process.env.QDRANT_URL,
        collectionName
    });
}