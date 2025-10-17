import dotenv from "dotenv";
import { CohereEmbeddings } from "@langchain/cohere";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";

dotenv.config();

const embeddings = new CohereEmbeddings({
  model: "embed-english-v3.0",
});

const pinecone = new PineconeClient();

const pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME);

export const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
  pineconeIndex,
  maxConcurrency: 5,
});

export async function IndexDoc(filepath) {
  const loader = new PDFLoader(filepath, { splitPages: false });
  const doc = await loader.load();

  const docText = doc[0].pageContent;

  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 5000,
    chunkOverlap: 300,
  });

  const texts = await textSplitter.splitText(docText);

  const documents = texts.map((chunk) => {
    return {
      pageContent: chunk,
      metadata: doc[0].metadata,
    };
  });

  await vectorStore.addDocuments(documents);

  // console.log(documents);

}
