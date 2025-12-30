# Merlin Agent API

Express.js backend for the Merlin Minecraft assistant with **multi-LLM provider support**.

## Features

- **Multi-LLM Provider Support**: Works with Anthropic Claude, OpenAI GPT, Ollama (local), or OpenRouter
- **Provider Abstraction**: Switch between LLM providers without code changes
- **Recipe Search Tool**: Searches through 1000+ Minecraft recipes by item name
- **Wiki Search Tool**: Fetches and caches information from minecraft.wiki
- **Server-Sent Events (SSE)**: Streams responses to frontend with real-time updates
- **Tool Calling**: LLM can invoke tools for recipe and wiki searches

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Configure your LLM provider in `.env`:

**Option 1: Anthropic Claude (default)**
```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_api_key_here
ANTHROPIC_MODEL=claude-haiku-4-5
```

**Option 2: OpenAI GPT**
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4-turbo-preview
```

**Option 3: Local Ollama (no API key needed)**
```env
LLM_PROVIDER=ollama
OLLAMA_ENABLED=true
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama2
```

**Option 4: OpenRouter**
```env
LLM_PROVIDER=openrouter
OPENROUTER_API_KEY=your_api_key_here
OPENROUTER_MODEL=anthropic/claude-4.5-haiku
```

See `.env.example` for all configuration options.

4. Start the server:
```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

## API Endpoints

### POST /api/chat-stream

Main chat endpoint that streams SSE events.

**Request:**
```json
{
  "message": "How do I craft a diamond sword?",
  "conversationHistory": []
}
```

**Response (SSE Stream):**

```
data: {"type":"tool_use","tool":"recipe_search","input":{"item_name":"diamond_sword"}}

data: {"type":"recipe","content":{...recipe JSON...}}

data: {"type":"message_delta","content":"To craft a "}

data: {"type":"message_delta","content":"diamond sword, "}

data: {"type":"message_complete","content":""}
```

### GET /api/health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "message": "Merlin agent is running"
}
```

## SSE Event Types

- `tool_use`: Claude is calling a tool (recipe_search or wiki_search)
- `recipe`: Recipe JSON data to render in the UI
- `wiki_result`: Wiki search result with URL, title, and snippet
- `message_delta`: Streaming text chunk
- `message_complete`: Message finished streaming
- `error`: Error occurred

## Tools

### Recipe Search

Searches for Minecraft recipes by item name. Supports fuzzy matching and all recipe types:
- Crafting (shaped/shapeless)
- Smelting
- Blasting
- Smoking
- Stonecutting
- Smithing (transform/trim)

### Wiki Search

Fetches information from minecraft.wiki with:
- In-memory caching (1 hour TTL)
- Content extraction (title, snippet, sections)
- Recommended starting pages for common topics

## Architecture

```
agent/
├── index.js              # Express server & SSE endpoint
├── providers/            # LLM provider abstraction
│   ├── base.js           # Base provider interface
│   ├── anthropic.js      # Anthropic Claude provider
│   ├── openai.js         # OpenAI GPT provider
│   ├── ollama.js         # Ollama local models provider
│   └── index.js          # Provider factory
├── config/
│   └── llm.config.js     # Provider configuration & auto-detection
├── tools/
│   ├── recipeSearch.js   # Recipe search tool
│   └── wikiSearch.js     # Wiki search tool with caching
├── assets/
│   └── recipes/          # 1000+ Minecraft recipe JSON files
├── package.json
├── .env.example
└── README.md
```

## Provider Abstraction

All LLM providers implement a common interface defined in `providers/base.js`:

```javascript
class BaseLLMProvider {
  async streamChat(messages, tools, callbacks, systemPrompt)
  formatMessages(messages)
  formatTools(tools)
  parseToolCall(toolCall)
}
```

**Key Features:**
- **Unified API**: All providers use the same interface
- **Callback Pattern**: Tool execution, text streaming, and completion handled via callbacks
- **Auto-detection**: Providers are auto-enabled based on environment variables
- **Easy Extension**: Add new providers by implementing the base interface

**Supported Providers:**

| Provider | Class | Notes |
|----------|-------|-------|
| Anthropic | `AnthropicProvider` | Claude 4.5-Haiku |
| OpenAI | `OpenAIProvider` | gpt-5-mini, Azure OpenAI |
| Ollama | `OllamaProvider` | Local models (llama2, mistral, etc.) |
| OpenRouter | `OpenAIProvider` | Uses OpenAI-compatible API |

## Environment Variables

### Required

- `LLM_PROVIDER`: Which provider to use (`anthropic`, `openai`, `ollama`, or `openrouter`)

### Provider-Specific

**Anthropic:**
- `ANTHROPIC_API_KEY`: Your Claude API key
- `ANTHROPIC_MODEL`: Model to use (default: `claude-haiku-4-5`)
- `ANTHROPIC_MAX_TOKENS`: Max tokens per response (default: 4096)

**OpenAI:**
- `OPENAI_API_KEY`: Your OpenAI API key
- `OPENAI_MODEL`: Model to use (default: `gpt-5`)
- `OPENAI_MAX_TOKENS`: Max tokens per response (default: 4096)
- `OPENAI_BASE_URL`: Custom endpoint URL (optional, for Azure OpenAI)

**Ollama:**
- `OLLAMA_ENABLED`: Set to `true` to enable
- `OLLAMA_URL`: Ollama server URL (default: `http://localhost:11434`)
- `OLLAMA_MODEL`: Model to use (default: `llama2`)
- `OLLAMA_MAX_TOKENS`: Max tokens per response (default: 4096)

**OpenRouter:**
- `OPENROUTER_API_KEY`: Your OpenRouter API key
- `OPENROUTER_MODEL`: Model to use (default: `anthropic/claude-4.5-haiku`)
- `OPENROUTER_MAX_TOKENS`: Max tokens per response (default: 4096)

### Server Configuration

- `PORT`: Server port (default: 3001)
- `NODE_ENV`: Environment mode (development/production)
- `FRONTEND_URL`: CORS allowed origin (default: http://localhost:5173)
