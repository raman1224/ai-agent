import {QdrantVectorStore} from "@langchain/qdrant"
import dotenv from "dotenv"
import { embeddings } from "./embeddings"
dotenv.config()

const vectorStore = async (docs, collectionName) => {
    return await QdrantVectorStore.fromDocuments(docs, embeddings, {
        url: process.env.QDRANT_URL,
        collectionName
    });
}