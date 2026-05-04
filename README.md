# CLI Agent

A terminal-based assignment project that accepts natural language instructions and creates a Scaler-style static website using HTML, CSS, and JavaScript.

## Setup

```bash
npm install
cp .env.example .env
```

Add your API key to `.env`.

## Run

Interactive mode:

```bash
npm start
```

Demo mode:

```bash
npm run demo
```

Validate the website files:

```bash
npm run validate
```

Preview the website:

```bash
npm run preview
```

The website files are created in:

```text
output/scaler-clone/
```

## Structure

```text
src/index.js      CLI entry point
src/agent.js      Agent loop
src/tools.js      File, web, and command tools
src/prompts.js    System and demo prompts
src/validate.js   Output validation
```
