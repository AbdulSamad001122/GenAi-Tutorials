import readline from "node:readline/promises";
import Groq from "groq-sdk";
import dotenv from "dotenv";
import { vectorStore } from "./prepare.js";

dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function chatbot() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  while (true) {
    const question = await rl.question("\nYou: ");

    if (question.trim().toLowerCase() === "bye") {
      break;
    }

    // retrieval

    const relevantChunks = await vectorStore.similaritySearch(question, 10);

    const context = relevantChunks
      .map((chunk) => chunk.pageContent)
      .join("\n\n");

    // console.log(context);

    const SYSTEM_PROMPT = `'You are an assistant for question-answering tasks. Use the following relevant pieces of retrieved context to answer the question. If you don't know the answer, say I don't know.'`;

    const userQuery = `Question: ${question}
    Relevant context: ${context}
    Answer:`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      temperature: 0,
      messages: [
        {
          role: "system",

          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: userQuery,
        },
      ],
    });

    console.log(`Assisitant : ${completion.choices[0].message.content}`);
  }

  rl.close();
}

chatbot();
