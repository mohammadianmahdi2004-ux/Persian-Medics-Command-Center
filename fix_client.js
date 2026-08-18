const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const oldClient = `function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add your API key in the Settings > Secrets panel.");
  }

  // If apiKey is an OAuth token (starts with 'ya29.'), send via Authorization Bearer header
  if (apiKey.startsWith("ya29.")) {
    return new GoogleGenAI({
      httpOptions: {
        headers: {
          Authorization: \`Bearer \${apiKey}\`,
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}`;

const newClient = `function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add your API key in the Settings > Secrets panel.");
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}`;

code = code.replace(oldClient, newClient);
fs.writeFileSync('server.ts', code);
