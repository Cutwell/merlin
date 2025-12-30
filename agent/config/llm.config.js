import dotenv from 'dotenv';

dotenv.config();

/**
 * LLM Provider Configurations
 * Each provider has its own configuration options
 */
export const providers = {
  // Anthropic Claude
  anthropic: {
    enabled: !!process.env.ANTHROPIC_API_KEY,
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5',
    maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS) || 4096,
  },

  // OpenAI GPT
  openai: {
    enabled: !!process.env.OPENAI_API_KEY,
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 4096,
    baseURL: process.env.OPENAI_BASE_URL, // Optional: for Azure or custom endpoints
  },

  // Ollama (Local Models)
  ollama: {
    enabled: process.env.OLLAMA_ENABLED === 'true',
    baseURL: process.env.OLLAMA_URL || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama2',
    maxTokens: parseInt(process.env.OLLAMA_MAX_TOKENS) || 4096,
  },

  // OpenRouter (Multi-provider gateway)
  openrouter: {
    enabled: !!process.env.OPENROUTER_API_KEY,
    apiKey: process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_MODEL || 'anthropic/claude-4.5-haiku',
    maxTokens: parseInt(process.env.OPENROUTER_MAX_TOKENS) || 4096,
    baseURL: 'https://openrouter.ai/api/v1',
  },
};

/**
 * Get the active provider name from environment
 * Defaults to 'anthropic' if not specified
 */
export const activeProvider = process.env.LLM_PROVIDER || 'anthropic';

/**
 * Get the active provider configuration
 * @returns {Object} Provider configuration with name
 * @throws {Error} If provider is not enabled or doesn't exist
 */
export function getProviderConfig() {
  const config = providers[activeProvider];

  if (!config) {
    const availableProviders = Object.keys(providers).join(', ');
    throw new Error(
      `Unknown provider "${activeProvider}". Available providers: ${availableProviders}`
    );
  }

  if (!config.enabled) {
    throw new Error(
      `Provider "${activeProvider}" is not enabled. ` +
      `Please set the required environment variables (e.g., ${activeProvider.toUpperCase()}_API_KEY)`
    );
  }

  console.log(`\n🔧 Using LLM Provider: ${activeProvider}`);
  console.log(`   Model: ${config.model}`);
  console.log(`   Max Tokens: ${config.maxTokens}`);

  return {
    name: activeProvider,
    ...config,
  };
}

/**
 * List all enabled providers
 * @returns {Array<string>} Names of enabled providers
 */
export function getEnabledProviders() {
  return Object.entries(providers)
    .filter(([_, config]) => config.enabled)
    .map(([name, _]) => name);
}
