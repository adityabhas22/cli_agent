import OpenAI from "openai";
import chalk from "chalk";
import ora from "ora";
import { callTool } from "./tools.js";
import { SYSTEM_PROMPT } from "./prompts.js";

const MAX_STEPS = 40;

function buildTranscript(messages) {
  return messages
    .map((message) => {
      if (message.role === "tool") {
        return `OBSERVE: ${JSON.stringify({ step: "OBSERVE", content: message.content })}`;
      }
      return `${message.role.toUpperCase()}: ${message.content}`;
    })
    .join("\n\n");
}

function extractJsonObject(text) {
  const cleaned = String(text ?? "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    if (start >= 0) {
      let depth = 0;
      let inString = false;
      let escaped = false;

      for (let index = start; index < cleaned.length; index += 1) {
        const char = cleaned[index];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === "\\") {
          escaped = true;
          continue;
        }
        if (char === "\"") {
          inString = !inString;
          continue;
        }
        if (inString) continue;
        if (char === "{") depth += 1;
        if (char === "}") depth -= 1;

        if (depth === 0) {
          return JSON.parse(cleaned.slice(start, index + 1));
        }
      }
    }
    throw new Error(`Model returned non-JSON output: ${cleaned.slice(0, 400)}`);
  }
}

function printStep(parsed) {
  const label = parsed.step ?? "UNKNOWN";
  const content = parsed.content ?? "";
  const colors = {
    START: chalk.cyan,
    THINK: chalk.yellow,
    TOOL: chalk.magenta,
    OBSERVE: chalk.gray,
    OUTPUT: chalk.green
  };
  const color = colors[label] ?? chalk.white;
  console.log(color(`${label}: ${content}`));
  if (parsed.step === "TOOL") {
    console.log(chalk.dim(`  -> ${parsed.tool_name} ${JSON.stringify(parsed.tool_args ?? "")}`));
  }
}

export class AgentRunner {
  constructor({ model, reasoningEffort } = {}) {
    this.client = new OpenAI();
    this.model = model || process.env.OPENAI_MODEL || "gpt-5.5";
    this.reasoningEffort = reasoningEffort || process.env.AGENT_REASONING_EFFORT || "high";
  }

  async nextStep(messages) {
    const response = await this.client.responses.create({
      model: this.model,
      instructions: SYSTEM_PROMPT,
      input: buildTranscript(messages),
      reasoning: {
        effort: this.reasoningEffort
      },
      max_output_tokens: 30000
    });

    return extractJsonObject(response.output_text);
  }

  async run(userPrompt) {
    const messages = [{ role: "user", content: userPrompt }];
    console.log(chalk.dim(`Using model: ${this.model} (reasoning: ${this.reasoningEffort})`));

    for (let i = 0; i < MAX_STEPS; i += 1) {
      const spinner = ora("Waiting for agent...").start();
      let parsed;
      try {
        parsed = await this.nextStep(messages);
      } catch (error) {
        spinner.fail("Agent request failed");
        throw error;
      }
      spinner.stop();

      messages.push({ role: "assistant", content: JSON.stringify(parsed) });
      printStep(parsed);

      if (parsed.step === "TOOL") {
        let observation;
        try {
          observation = await callTool(parsed.tool_name, parsed.tool_args);
        } catch (error) {
          observation = `Tool error: ${error.message}`;
        }
        messages.push({ role: "tool", content: observation });
        console.log(chalk.gray(`OBSERVE: ${observation.slice(0, 1200)}${observation.length > 1200 ? "..." : ""}`));
        continue;
      }

      if (parsed.step === "OUTPUT") {
        return parsed.content;
      }
    }

    throw new Error(`Agent stopped after ${MAX_STEPS} steps without OUTPUT`);
  }
}
