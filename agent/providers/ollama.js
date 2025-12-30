import { BaseLLMProvider } from './base.js';

/**
 * Ollama Provider
 * Implements the BaseLLMProvider interface for local Ollama models
 */
export class OllamaProvider extends BaseLLMProvider {
  constructor(config) {
    super(config);

    this.baseURL = config.baseURL || 'http://localhost:11434';
    this.model = config.model || 'llama2';
    this.maxTokens = config.maxTokens || 4096;
  }

  /**
   * Stream chat with Ollama
   */
  async streamChat(messages, tools, callbacks, systemPrompt) {
    const MAX_TURNS = 15;
    let turnNumber = 0;
    let usedTools = false;

    // Add system prompt as first message
    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...this.formatMessages(messages),
    ];

    console.log(`\n🤖 [Ollama] Calling Ollama API (${this.model}, Turn ${++turnNumber})...`);

    let response = await this._callOllama(formattedMessages, tools);

    console.log('📊 [Ollama] Response received');

    // Check for tool calls in response
    const toolCalls = this._parseToolCallsFromResponse(response);

    while (toolCalls.length > 0) {
      usedTools = true;

      // Check turn limit
      if (turnNumber >= MAX_TURNS) {
        console.log(`\n⚠️  [Ollama] Turn limit reached (${MAX_TURNS} turns). Forcing final response...`);
        formattedMessages.push({
          role: 'user',
          content: 'Please provide your final answer now based on the information you have gathered so far.',
        });

        response = await this._callOllama(formattedMessages, []);
        break;
      }

      console.log(`\n🔧 [Ollama] Model wants to use ${toolCalls.length} tool(s):`);
      toolCalls.forEach((toolCall, idx) => {
        console.log(`  ${idx + 1}. ${toolCall.name} with input:`, JSON.stringify(toolCall.input, null, 2));
      });

      // Add assistant message
      formattedMessages.push({
        role: 'assistant',
        content: response.message.content,
      });

      // Execute tools
      for (const toolCall of toolCalls) {
        if (callbacks.onToolUse) {
          const toolResult = await callbacks.onToolUse(toolCall);

          formattedMessages.push({
            role: 'tool',
            content: JSON.stringify(toolResult),
          });
        }
      }

      // Stream text if any
      if (response.message.content && !toolCalls.length) {
        const text = response.message.content;
        const words = text.split(' ');

        console.log(`\n💬 [Ollama] Streaming text (${text.length} chars, ${words.length} words)...`);

        for (let i = 0; i < words.length; i++) {
          const chunk = words[i] + (i < words.length - 1 ? ' ' : '');

          if (callbacks.onText) {
            await callbacks.onText(chunk);
          }

          await new Promise((resolve) => setTimeout(resolve, 30));
        }

        if (callbacks.onMessageComplete) {
          callbacks.onMessageComplete();
        }
      }

      // Get next response
      console.log('\n🤖 [Ollama] Calling Ollama API (Turn', ++turnNumber, ')...');
      response = await this._callOllama(formattedMessages, tools);
    }

    // Stream final text response
    if (response.message.content) {
      const text = response.message.content;
      const words = text.split(' ');

      console.log(`\n💬 [Ollama] Streaming final response (${text.length} chars, ${words.length} words)...`);
      console.log('Preview:', text.substring(0, 100) + (text.length > 100 ? '...' : ''));

      for (let i = 0; i < words.length; i++) {
        const chunk = words[i] + (i < words.length - 1 ? ' ' : '');

        if (callbacks.onText) {
          await callbacks.onText(chunk);
        }

        await new Promise((resolve) => setTimeout(resolve, 30));
      }
    }

    if (usedTools) {
      console.log('✅ [Ollama] Tools were used - proper RAG pattern followed');
    } else {
      console.log('ℹ️  [Ollama] No tools used - may be greeting/clarification');
    }

    // Send completion event
    if (callbacks.onComplete) {
      callbacks.onComplete(response);
    }

    return response;
  }

  /**
   * Call Ollama API
   * @private
   */
  async _callOllama(messages, tools) {
    const response = await fetch(`${this.baseURL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        tools: tools.length > 0 ? this.formatTools(tools) : undefined,
        stream: false,
        options: {
          num_predict: this.maxTokens,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Parse tool calls from Ollama response
   * @private
   */
  _parseToolCallsFromResponse(response) {
    const toolCalls = [];

    // Check if response contains tool calls
    // Ollama's format may vary, so we need to handle different formats
    if (response.message.tool_calls) {
      return response.message.tool_calls.map(tc => this.parseToolCall(tc));
    }

    // Try to parse from content if structured as JSON
    try {
      const content = response.message.content;
      if (content.includes('tool_call')) {
        const parsed = JSON.parse(content);
        if (parsed.tool_call) {
          toolCalls.push(this.parseToolCall(parsed.tool_call));
        }
      }
    } catch (e) {
      // Not JSON, no tool calls
    }

    return toolCalls;
  }

  /**
   * Format messages for Ollama
   */
  formatMessages(messages) {
    return messages.map(msg => ({
      role: msg.role,
      content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
    }));
  }

  /**
   * Format tools for Ollama
   */
  formatTools(tools) {
    return tools.map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.input_schema,
      },
    }));
  }

  /**
   * Parse tool call from Ollama format
   */
  parseToolCall(toolCall) {
    return {
      id: toolCall.id || `call_${Date.now()}`,
      name: toolCall.function?.name || toolCall.name,
      input: toolCall.function?.arguments ? JSON.parse(toolCall.function.arguments) : toolCall.arguments,
    };
  }
}
