import OpenAI from 'openai';
import { BaseLLMProvider } from './base.js';

/**
 * OpenAI Provider
 * Implements the BaseLLMProvider interface for OpenAI's GPT models
 */
export class OpenAIProvider extends BaseLLMProvider {
  constructor(config) {
    super(config);

    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });

    this.model = config.model || 'gpt-5-mini';
    this.maxTokens = config.maxTokens || 4096;
  }

  /**
   * Stream chat with OpenAI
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

    console.log(`\n🤖 [OpenAI] Calling GPT API (${this.model}, Turn ${++turnNumber})...`);

    let response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: this.maxTokens,
      messages: formattedMessages,
      tools: this.formatTools(tools),
      tool_choice: 'auto',
    });

    console.log('📊 [OpenAI] Response received:');
    console.log('  - Finish reason:', response.choices[0].finish_reason);
    console.log('  - Has tool calls:', !!response.choices[0].message.tool_calls);

    // Process response and handle tool use
    while (response.choices[0].finish_reason === 'tool_calls') {
      usedTools = true;

      // Check turn limit
      if (turnNumber >= MAX_TURNS) {
        console.log(`\n⚠️  [OpenAI] Turn limit reached (${MAX_TURNS} turns). Forcing final response...`);
        formattedMessages.push({
          role: 'user',
          content: 'Please provide your final answer now based on the information you have gathered so far.',
        });

        response = await this.client.chat.completions.create({
          model: this.model,
          max_tokens: this.maxTokens,
          messages: formattedMessages,
        });
        break;
      }

      const toolCalls = response.choices[0].message.tool_calls;

      console.log(`\n🔧 [OpenAI] GPT wants to use ${toolCalls.length} tool(s):`);
      toolCalls.forEach((toolCall, idx) => {
        const args = JSON.parse(toolCall.function.arguments);
        console.log(`  ${idx + 1}. ${toolCall.function.name} with input:`, JSON.stringify(args, null, 2));
      });

      // Add assistant message with tool calls
      formattedMessages.push(response.choices[0].message);

      // Execute tools and collect results
      const toolResults = [];
      for (const toolCall of toolCalls) {
        if (callbacks.onToolUse) {
          const parsedToolCall = this.parseToolCall(toolCall);
          const toolResult = await callbacks.onToolUse(parsedToolCall);

          // Add tool result message
          formattedMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolResult),
          });

          toolResults.push(toolResult);
        }
      }

      console.log(`\n📤 [OpenAI] Sending ${toolResults.length} tool result(s) back to GPT...`);

      // Stream any text content before tool results
      if (response.choices[0].message.content) {
        const text = response.choices[0].message.content;
        const words = text.split(' ');

        console.log(`\n💬 [OpenAI] Streaming text with tools (${text.length} chars, ${words.length} words)...`);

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
      console.log('\n🤖 [OpenAI] Calling GPT API (Turn', ++turnNumber, ')...');
      response = await this.client.chat.completions.create({
        model: this.model,
        max_tokens: this.maxTokens,
        messages: formattedMessages,
        tools: this.formatTools(tools),
        tool_choice: 'auto',
      });

      console.log('📊 [OpenAI] Response received:');
      console.log('  - Finish reason:', response.choices[0].finish_reason);
      console.log('  - Has tool calls:', !!response.choices[0].message.tool_calls);
    }

    // Stream final text response
    if (response.choices[0].message.content) {
      const text = response.choices[0].message.content;
      const words = text.split(' ');

      console.log(`\n💬 [OpenAI] Streaming final response (${text.length} chars, ${words.length} words)...`);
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
      console.log('✅ [OpenAI] Tools were used - proper RAG pattern followed');
    } else {
      console.log('ℹ️  [OpenAI] No tools used - may be greeting/clarification');
    }

    // Send completion event
    if (callbacks.onComplete) {
      callbacks.onComplete(response);
    }

    return response;
  }

  /**
   * Format messages for OpenAI (same format as standard)
   */
  formatMessages(messages) {
    return messages.map(msg => ({
      role: msg.role,
      content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
    }));
  }

  /**
   * Format tools for OpenAI function calling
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
   * Parse tool call from OpenAI format
   */
  parseToolCall(toolCall) {
    return {
      id: toolCall.id,
      name: toolCall.function.name,
      input: JSON.parse(toolCall.function.arguments),
    };
  }
}
