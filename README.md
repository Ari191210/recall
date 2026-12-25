# Recall

A free revision app for Class 11 Physics, Chemistry, Maths and Computer Science (CBSE 2026-27).

**Live: https://recall-pcm.vercel.app**

You write the answer first. Recall marks it straight away and, for common mistakes, tells you what went wrong: "Halving the equation means a square root, not dividing by 2", not just "incorrect".

## What is in it

| Subject | Chapters | Questions |
|---|---|---|
| Physics | 14 | 266 |
| Chemistry | 11 | 488 |
| Maths | 14 | 176 |
| Computer Science | 11 | 254 |

There are also 367 formulas to recall, 137 derivations, 262 interactive explainers (most in 3D) and Python questions that run your code in the browser.

Three chapters have a full question set so far: Some Basic Concepts of Chemistry, Equilibrium, and Units and Measurements. The rest have shorter sets.

## How marking works

- **Formulas and numbers** are checked in the browser. Any equivalent form of a formula is accepted, and known mistakes get their own message.
- **Derivations** are checked line by line with algebra, also in the browser. A line it cannot prove is shown as "Not checked", not as wrong.
- **Photos of handwritten derivations** are read by a vision model running on your own computer through [Ollama](https://ollama.com). The photo never leaves the machine. This part does not work on the public link.
- **Python** runs in the browser with [Pyodide](https://pyodide.org).

There is no account and no paid API. Progress is saved in your browser.

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm start        # builds, then serves http://localhost:5199
```

For photo marking, install Ollama and get the model:

```sh
ollama pull qwen3-vl:8b-instruct
```

## Tests

```sh
npm test                 # marking logic, and answers recalculated for the three full chapters
node test/coverage.mjs   # every syllabus topic has content
node test/lines.mjs      # reference derivations against the algebra checker
node test/scenes.mjs     # every explainer draws
node test/python.mjs     # Python answers against real Python
```

## Known limits

- No teacher has reviewed the content yet. If you find a mistake, please open an issue.
- Photo marking can misjudge a line. It was tested on a handwriting font, not on many people's writing.

## Built with

React, Vite, Three.js, KaTeX, Pyodide and Ollama. Built with Claude Code.

Exercises marked "NCERT" follow the NCERT Class 11 textbooks; "Like NCERT" means the numbers were changed. This project is not affiliated with NCERT or CBSE. Pyodide is included under its own licence, MPL-2.0.
