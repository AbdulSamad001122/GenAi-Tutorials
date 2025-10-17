import { Groq } from "groq-sdk";
import { tavily } from "@tavily/core";
import readline from "node:readline/promises";
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const tvly = tavily({ apiKey: process.env.TAVIL_API_KEY });

const messages = [
  {
    role: "system",
    content: `You are a helpful assistant.Who just answer the asked question and advice users like thier friends.And you should provide short and concide answers in points
          
          You have access to following tools :

          1. webSearch : Search the latest news , update and events and realtime data on the internet to get the latest updates`,
  },
];

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  while (true) {
    const question = await rl.question("You : ");

    if (question.trim().toLowerCase() === "bye") {
      break;
    }

    messages.push({
      role: "user",
      content: question,
    });

    while (true) {
      const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        messages: messages,

        tools: [
          {
            type: "function",
            function: {
              name: "webSearch",
              description:
                "Search the latest news , update and events and realtime data on the internet to get the latest updates",
              parameters: {
                type: "object",
                properties: {
                  query: {
                    type: "string",
                    description:
                      "The search query to perform search on the internet",
                  },
                },
                required: ["query"],
              },
            },
          },
        ],

        tool_choice: "auto",
      });

      messages.push(completion.choices[0].message);

      const toolCalls = completion.choices[0].message.tool_calls;

      if (!toolCalls) {
        console.log(`Assistant : ${completion.choices[0].message.content}\n`);
        break;
      }

      for (const tool of toolCalls) {
        const functionName = tool.function.name;
        const functionParams = tool.function.arguments;

        if (functionName === "webSearch") {
          const toolResult = await webSearch(JSON.parse(functionParams));

          messages.push({
            role: "tool",
            tool_call_id: tool.id,
            content: toolResult,
          });

          // 👇 call the model again with the tool result
          const followUp = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            temperature: 0,
            messages: messages,
          });
        }
      }
    }
  }

  rl.close();
}

main();

async function webSearch({ query }) {
  console.log("Calling Websearch...");

  const response = await tvly.search(query);

  const finalResult = response.results
    .map((result) => result.content)
    .join("\n\n");

  return finalResult;
}
