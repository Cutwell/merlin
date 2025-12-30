import Anthropic from '@anthropic-ai/sdk';
import { BaseLLMProvider } from './base.js';

/**
 * Anthropic Claude Provider
 * Implements the BaseLLMProvider interface for Anthropic's Claude API
 */
export class AnthropicProvider extends BaseLLMProvider {
  constructor(config) {
    super(config);

    this.client = new Anthropic({
      apiKey: config.apiKey,
    });

    this.model = config.model || 'claude-haiku-4-5';
    this.maxTokens = config.maxTokens || 4096;
  }

  /**
   * Stream chat with Anthropic Claude
   */
  async streamChat(messages, tools, callbacks, systemPrompt) {
    const MAX_TURNS = 15;
    let turnNumber = 0;
    let toolResults = [];
    let usedTools = false;

    console.log(`\n🤖 [Anthropic] Calling Claude API (${this.model}, Turn ${++turnNumber})...`);

    let response = await this.client.messages.create({
      model: this.model,
      max_tokens: this.maxTokens,
      system: systemPrompt,
      tools: this.formatTools(tools),
      messages: this.formatMessages(messages),
    });

    console.log('📊 [Anthropic] Response received:');
    console.log('  - Stop reason:', response.stop_reason);
    console.log('  - Content blocks:', response.content.length);
    console.log('  - Block types:', response.content.map(b => b.type).join(', '));

    // Track if tools were used
    if (response.stop_reason === 'tool_use') {
      usedTools = true;
    }

    // Process response and handle tool use
    while (response.stop_reason === 'tool_use') {
      usedTools = true;

      // Check turn limit
      if (turnNumber >= MAX_TURNS) {
        console.log(`\n⚠️  [Anthropic] Turn limit reached (${MAX_TURNS} turns). Forcing final response...`);
        messages.push({
          role: 'user',
          content: 'Please provide your final answer now based on the information you have gathered so far.',
        });

        response = await this.client.messages.create({
          model: this.model,
          max_tokens: this.maxTokens,
          system: systemPrompt,
          messages: this.formatMessages(messages),
        });
        break;
      }

      // Find tool use blocks
      const toolUseBlocks = response.content.filter(
        (block) => block.type === 'tool_use'
      );

      console.log(`\n🔧 [Anthropic] Claude wants to use ${toolUseBlocks.length} tool(s):`);
      toolUseBlocks.forEach((block, idx) => {
        console.log(`  ${idx + 1}. ${block.name} with input:`, JSON.stringify(block.input, null, 2));
      });

      // Notify about tool use via callback
      for (const toolUse of toolUseBlocks) {
        if (callbacks.onToolUse) {
          const toolCallResult = await callbacks.onToolUse(this.parseToolCall(toolUse));

          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolUse.id,
            content: JSON.stringify(toolCallResult),
          });
        }
      }

      console.log(`\n📤 [Anthropic] Sending ${toolResults.length} tool result(s) back to Claude...`);

      // Stream any text content from this turn
      const textBlocks = response.content.filter(block => block.type === 'text');
      if (textBlocks.length > 0) {
        for (const textBlock of textBlocks) {
          if (textBlock.type === 'thinking') continue;

          const text = textBlock.text;
          const words = text.split(' ');

          const toolNames = toolUseBlocks.map(b => b.name).join(', ');
          console.log(`\n💬 [Anthropic] Streaming text with tools (${text.length} chars, ${words.length} words, tools: ${toolNames})...`);

          for (let i = 0; i < words.length; i++) {
            const chunk = words[i] + (i < words.length - 1 ? ' ' : '');

            if (callbacks.onText) {
              await callbacks.onText(chunk);
            }

            // Small delay for streaming effect
            await new Promise((resolve) => setTimeout(resolve, 30));
          }
        }

        // Send message_complete to finalize the text message before tool results
        console.log('📝 [Anthropic] Finalizing text message before tool execution...');
        if (callbacks.onMessageComplete) {
          callbacks.onMessageComplete();
        }
      }

      // Continue conversation with tool results
      messages.push({
        role: 'assistant',
        content: response.content,
      });

      messages.push({
        role: 'user',
        content: toolResults,
      });

      // Get next response
      console.log('\n🤖 [Anthropic] Calling Claude API (Turn', ++turnNumber, ')...');
      response = await this.client.messages.create({
        model: this.model,
        max_tokens: this.maxTokens,
        system: systemPrompt,
        tools: this.formatTools(tools),
        messages: this.formatMessages(messages),
      });

      console.log('📊 [Anthropic] Response received:');
      console.log('  - Stop reason:', response.stop_reason);
      console.log('  - Content blocks:', response.content.length);
      console.log('  - Block types:', response.content.map(b => b.type).join(', '));

      toolResults = [];
    }

    // Stream final text response
    const textContent = response.content.find((block) => block.type === 'text');
    if (textContent && textContent.type !== 'thinking') {
      const text = textContent.text;
      const words = text.split(' ');

      console.log(`\n💬 [Anthropic] Streaming final response (${text.length} chars, ${words.length} words)...`);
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
      console.log('✅ [Anthropic] Tools were used - proper RAG pattern followed');
    } else {
      console.log('ℹ️  [Anthropic] No tools used - may be greeting/clarification');
    }

    // Send completion event
    if (callbacks.onComplete) {
      callbacks.onComplete(response);
    }

    return response;
  }

  /**
   * Format messages - Anthropic format is already standard
   */
  formatMessages(messages) {
    return messages;
  }

  /**
   * Format tools - Anthropic format is already standard
   */
  formatTools(tools) {
    return tools;
  }

  /**
   * Parse tool call from Anthropic format
   */
  parseToolCall(toolUse) {
    return {
      id: toolUse.id,
      name: toolUse.name,
      input: toolUse.input,
    };
  }
}
