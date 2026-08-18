import os

with open('server.ts', 'r') as f:
    code = f.read()

old_func = """function getGeminiClient(): GoogleGenAI {
  if (aiClient) return aiClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add your API key in the Settings > Secrets panel.");
  }

  if (apiKey.startsWith("ya29.")) {
    process.env.GOOGLE_GENAI_ACCESS_TOKEN = apiKey;
    const tempGemini = process.env.GEMINI_API_KEY;
    const tempGoogle = process.env.GOOGLE_API_KEY;
    
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;

    aiClient = new GoogleGenAI({
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    if (tempGemini) process.env.GEMINI_API_KEY = tempGemini;
    if (tempGoogle) process.env.GOOGLE_API_KEY = tempGoogle;
  } else {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  return aiClient;
}"""

new_func = """function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add your API key in the Settings > Secrets panel.");
  }

  if (apiKey.startsWith("ya29.")) {
    process.env.GOOGLE_GENAI_ACCESS_TOKEN = apiKey;
    const tempGemini = process.env.GEMINI_API_KEY;
    const tempGoogle = process.env.GOOGLE_API_KEY;
    
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;

    const client = new GoogleGenAI({
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    if (tempGemini) process.env.GEMINI_API_KEY = tempGemini;
    if (tempGoogle) process.env.GOOGLE_API_KEY = tempGoogle;
    
    return client;
  }

  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}"""

if old_func in code:
    code = code.replace(old_func, new_func)
else:
    print("WARNING: Could not find old_func in server.ts!")

with open('server.ts', 'w') as f:
    f.write(code)
