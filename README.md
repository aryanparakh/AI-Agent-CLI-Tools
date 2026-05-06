# Assignment 02 - AI Agent CLI Tool

This project is a conversational CLI agent built with Node.js. The agent accepts natural language instructions in the terminal, reasons in a visible multi-step loop, uses tools to create files, and generates a Scaler Academy inspired landing page clone.

## Features

- Conversational CLI using `readline`
- Agent loop with structured JSON steps:
  - `START`
  - `THINK`
  - `TOOL`
  - `OBSERVE`
  - `OUTPUT`
- Tool system:
  - `createFolder`
  - `createFile`
  - `executeCommand`
- Automatically generates:
  - `scaler_clone/index.html`
  - `scaler_clone/style.css`
  - `scaler_clone/script.js`
- Responsive Scaler-style dark and orange landing page
- Browser-open support after generation
- Optional OpenAI integration if `OPENAI_API_KEY` is available

## Project Structure

```text
.
├── index.js
├── package.json
├── README.md
└── scaler_clone/
    ├── index.html
    ├── style.css
    └── script.js
```

## How to Run

1. Make sure Node.js 18+ is installed.
2. Open the project folder in a terminal.
3. Run:

```bash
node index.js
```

4. Example prompt:

```text
Create a Scaler Academy landing page clone
```

5. The agent will generate the website files inside `scaler_clone/`.

## Optional AI Mode

If you want to extend the project with real API-backed reasoning later, you can set:

```bash
OPENAI_API_KEY=your_key_here
```

The current project already works without external dependencies by using a deterministic planning layer for this assignment scenario.

## Demo Flow

1. Start the CLI agent
2. Type a website-generation request
3. Watch the JSON agent loop run step by step
4. Open `scaler_clone/index.html` in the browser

## Notes

- The agent does not complete the task in one step.
- Each file is created through the tool system.
- The generated page includes a header, hero section, and footer.
