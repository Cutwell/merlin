![Merlin! It's dangerous to go alone!](/merlin/public/merlin-thumbnail.jpg)

# Merlin

Merlin helps players discover crafting recipes, smelting processes, and game mechanics.

[Try a demo using WebLLM](https://merlin-craft.pages.dev/).

## Features

- **Multi-LLM Support**: Works with Anthropic Claude, OpenAI GPT, local Ollama models, or OpenRouter
- **3D Character Viewer**: Interactive Babylon.js-powered Merlin character model
- **Minecraft-Style UI**: Authentic retro interface with recipe components
- **Real-time Streaming**: Server-sent events for responsive chat experience
- **Recipe Database**: 1000+ Minecraft recipes (crafting, smelting, blasting, smoking, stonecutting, smithing)
- **Wiki Integration**: Fetches information from minecraft.wiki with caching

## Quick Start

### Installation

1. **Clone the repository:**

2. **Install dependencies:**
```bash
# Frontend
cd merlin
npm install

# Backend
cd ../agent
npm install
```

3. **Configure LLM provider:**
```bash
cd agent
cp .env.example .env
```

Edit `.env` and configure your preferred provider:

**Option 1: Anthropic Claude (default)**
```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_api_key_here
```

**Option 2: OpenAI GPT**
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=your_api_key_here
```

**Option 3: Local Ollama (no API key needed)**
```env
LLM_PROVIDER=ollama
OLLAMA_ENABLED=true
OLLAMA_MODEL=llama2
```

**Option 4: OpenRouter**
```env
LLM_PROVIDER=openrouter
OPENROUTER_API_KEY=your_api_key_here
```

4. **Start the servers:**

```bash
# Terminal 1: Backend
cd agent
npm run dev

# Terminal 2: Frontend
cd merlin
npm run dev
```

5. **Open your browser:**
```
http://localhost:5173
```

## LLM Provider Configuration

Merlin uses a platform-agnostic provider system, allowing you to switch between different LLM providers without code changes.

### Supported Providers

| Provider | API Key Required | Notes |
|----------|-----------------|-------|
| **Anthropic** | Yes | Claude 4.5-Haiku (default) |
| **OpenAI** | Yes | gpt-5-mini, Azure OpenAI compatible |
| **Ollama** | No | Run models locally (llama2, mistral, etc.) |
| **OpenRouter** | Yes | Access multiple providers via gateway |

### Switching Providers

Simply change the `LLM_PROVIDER` environment variable in `agent/.env`:

```env
# Use Claude
LLM_PROVIDER=anthropic

# Use GPT-4
LLM_PROVIDER=openai

# Use local Ollama
LLM_PROVIDER=ollama
```

See `agent/.env.example` for detailed configuration options for each provider.

## License

MIT

## Acknowledgments

- Minecraft textures and recipe data from Minecraft Wiki
