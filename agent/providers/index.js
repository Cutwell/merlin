import { AnthropicProvider } from './anthropic.js';
import { OpenAIProvider } from './openai.js';
import { OllamaProvider } from './ollama.js';
import { getProviderConfig } from '../config/llm.config.js';

/**
 * Map of provider names to their implementation classes
 */
const providerMap = {
  anthropic: AnthropicProvider,
  openai: OpenAIProvider,
  ollama: OllamaProvider,
  openrouter: OpenAIProvider, // OpenRouter uses OpenAI-compatible API
};

/**
 * Create and return an instance of the configured LLM provider
 * @returns {BaseLLMProvider} Instantiated provider
 * @throws {Error} If provider is not supported
 */
export function createProvider() {
  const config = getProviderConfig();
  const ProviderClass = providerMap[config.name];

  if (!ProviderClass) {
    const supportedProviders = Object.keys(providerMap).join(', ');
    throw new Error(
      `Provider "${config.name}" is not supported. ` +
      `Supported providers: ${supportedProviders}`
    );
  }

  console.log(`✅ Initializing ${config.name} provider...`);

  return new ProviderClass(config);
}

/**
 * Get list of supported provider names
 * @returns {Array<string>} Supported provider names
 */
export function getSupportedProviders() {
  return Object.keys(providerMap);
}
