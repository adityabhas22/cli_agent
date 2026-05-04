#!/usr/bin/env node

import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import chalk from "chalk";
import { AgentRunner } from "./agent.js";
import { DEMO_PROMPT } from "./prompts.js";

function requireApiKey() {
  if (!process.env.OPENAI_API_KEY) {
    console.error(chalk.red("OPENAI_API_KEY is missing. Add it to .env before running the agent."));
    process.exit(1);
  }
}

async function runSinglePrompt(prompt) {
  const runner = new AgentRunner();
  await runner.run(prompt);
}

async function runInteractive() {
  const rl = readline.createInterface({ input, output });
  const runner = new AgentRunner();

  console.log(chalk.bold("Scaler Agent CLI"));
  console.log(chalk.dim("Type a task in natural language. Type /demo for the Scaler clone, /exit to quit.\n"));

  while (true) {
    const prompt = (await rl.question(chalk.blue("you> "))).trim();
    if (!prompt) continue;
    if (prompt === "/exit" || prompt === "exit" || prompt === "quit") break;

    const finalPrompt = prompt === "/demo" ? DEMO_PROMPT : prompt;
    try {
      await runner.run(finalPrompt);
    } catch (error) {
      console.error(chalk.red(error.stack || error.message));
    }
    console.log("");
  }

  rl.close();
}

requireApiKey();

const args = process.argv.slice(2);
if (args.includes("--demo")) {
  await runSinglePrompt(DEMO_PROMPT);
} else if (args.length > 0) {
  await runSinglePrompt(args.join(" "));
} else {
  await runInteractive();
}
