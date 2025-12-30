/**
 * Base LLM Provider Interface
 * All providers must implement these methods to ensure compatibility
 */
export class BaseLLMProvider {
  constructor(config) {
    this.config = config;
  }

  /**
   * Stream a chat completion with tool support
   * @param {Array} messages - Chat messages in standard format
   * @param {Array} tools - Available tools in standard format
   * @param {Object} callbacks - Event callbacks
   * @param {Function} callbacks.onText - Called when text is streamed
   * @param {Function} callbacks.onToolUse - Called when tool is invoked
   * @param {Function} callbacks.onComplete - Called when streaming completes
   * @param {Function} callbacks.onError - Called on error
   * @returns {Promise<Object>} Final response
   */
  async streamChat(messages, tools, callbacks) {
    throw new Error('streamChat must be implemented by provider');
  }

  /**
   * Format messages for this provider's API
   * @param {Array} messages - Messages in standard format
   * @returns {Array} Provider-specific message format
   */
  formatMessages(messages) {
    throw new Error('formatMessages must be implemented by provider');
  }

  /**
   * Format tools for this provider's API
   * @param {Array} tools - Tools in standard format
   * @returns {Array} Provider-specific tool format
   */
  formatTools(tools) {
    throw new Error('formatTools must be implemented by provider');
  }

  /**
   * Parse tool call from provider response
   * @param {Object} data - Provider-specific tool call data
   * @returns {Object} Standardized tool call { name, input }
   */
  parseToolCall(data) {
    throw new Error('parseToolCall must be implemented by provider');
  }

  /**
   * Get provider name
   * @returns {string} Provider name
   */
  getName() {
    return this.constructor.name.replace('Provider', '').toLowerCase();
  }
}
