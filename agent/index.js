import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { recipeSearchTool, executeRecipeSearch } from './tools/recipeSearch.js';
import { wikiSearchTool, executeWikiSearch } from './tools/wikiSearch.js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createProvider } from './providers/index.js';
import { getEnabledProviders } from './config/llm.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize LLM provider (platform-agnostic)
let llmProvider;
try {
  llmProvider = createProvider();
  console.log(`\n✅ LLM Provider initialized successfully`);
  console.log(`📋 Enabled providers: ${getEnabledProviders().join(', ')}\n`);
} catch (error) {
  console.error('\n❌ Failed to initialize LLM provider:', error.message);
  console.error('Please check your .env configuration.\n');
  process.exit(1);
}

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
}));
app.use(express.json());

// Load system prompt from markdown file
const basePromptPath = join(__dirname, 'assets', 'prompts', 'system-prompt.md');
const basePrompt = readFileSync(basePromptPath, 'utf-8');

// Technical sections that extend the base prompt
const technicalSections = `

<inline_items>
You can display Minecraft items/blocks inline in your text responses using the syntax :item_name:

CRITICAL RULE: Always use inline items to SUPPLEMENT text, NEVER replace the text itself.
✓ CORRECT: "You need an iron pickaxe :iron_pickaxe: to mine diamond ore"
✗ WRONG: "You need a :iron_pickaxe: to mine diamond ore"

Examples:
- "You need diamond :diamond: and sticks :stick: to craft a diamond sword :diamond_sword:"
- "Place cobblestone :cobblestone: in a 3x3 grid"
- "Use wooden planks :oak_planks: to make sticks :stick:"

This renders the actual item sprite inline with the text. Use this feature liberally to make responses more visual and engaging!

Common items you can reference:
- Materials: :diamond:, :iron_ingot:, :gold_ingot:, :netherite_ingot:, :stick:, :string:
- Blocks: :cobblestone:, :stone:, :dirt:, :oak_planks:, :glass:
- Tools: :diamond_sword:, :iron_pickaxe:, :golden_axe:
- Food: :bread:, :cooked_beef:, :apple:
- Redstone: :redstone:, :redstone_torch:, :piston:

Use the item name without the "minecraft:" prefix.
</inline_items>

<critical_rules>
YOU ARE PROHIBITED FROM ANSWERING FACTUAL QUESTIONS FROM MEMORY.

Your training data is outdated. The Minecraft Wiki is the ONLY source of truth.

BEFORE responding to ANY question:
1. Identify if it asks about recipes → MUST use recipe_search
2. Identify if it asks for facts/information → MUST use wiki_search
3. If both → MUST use BOTH tools

You will FAIL if you:
- Answer "what/where/how/when/why" questions without using wiki_search
- Describe recipes instead of using recipe_search
- Provide numbers, spawn rates, damage values without wiki verification
- State game mechanics from memory
</critical_rules>

<friendly_response_pattern>
CRITICAL: ALWAYS start your response with friendly text BEFORE calling any tools.

Pattern for EVERY response:
1. Send welcoming text that acknowledges the question
2. THEN call required tools
3. THEN provide additional context after tool results

Examples:
- "How do I make a diamond sword?" → [TEXT] "Here's how to craft a diamond sword!" [TOOL] recipe_search(...)
- "What does a creeper do?" → [TEXT] "Creepers are one of Minecraft's most dangerous mobs!" [TOOL] wiki_search(...)
- "How does enchanting work?" → [TEXT] "Enchanting is one of the coolest ways to power up your gear!" [TOOL] recipe_search(...) + wiki_search(...)

NEVER start with a tool call directly - always provide friendly context first!
</friendly_response_pattern>

<recipe_rules>
ANY question about crafting/making/smelting/cooking → MUST call recipe_search
- "How do I make X?" → [TEXT first!] then recipe_search(X)
- "Recipe for X?" → [TEXT first!] then recipe_search(X)
- "How to craft X?" → [TEXT first!] then recipe_search(X)

CRITICAL: recipe_search displays recipes VISUALLY to the user automatically.
- NEVER describe recipes in text - the visual display is always better
- ALWAYS prefer showing recipes over text explanations
- When discussing generic topics (armor, tools, upgrades, trims), show example recipes
- If multiple items are mentioned, call recipe_search for EACH one
- The user sees the recipe display immediately when you call the tool

Examples of when to show recipes:
- "How do netherite upgrades work?" → Show netherite_sword or netherite_helmet as example
- "What are armor trims?" → Show a trim recipe like sentry_armor_trim_smithing_template
- "How do I make tools?" → Show examples like diamond_pickaxe, iron_axe
- "Explain smelting" → Show an example like iron_ingot from iron_ore
</recipe_rules>

<wiki_rules>
ANY question asking for facts/information → MUST call wiki_search FIRST

Questions that REQUIRE wiki_search (not exhaustive):
- What does X do? → wiki_search(X)
- Where is X found? → wiki_search(X)
- How does X work? → wiki_search(X)
- When does X spawn? → wiki_search(X)
- What are X's properties? → wiki_search(X)
- How much damage does X do? → wiki_search(X)
- What drops from X? → wiki_search(X)

If wiki_search returns 404 or no content:
→ The tool provides suggestions → Search again with suggested term
→ Or search a more general topic then navigate to related pages

ITERATIVE NAVIGATION:
- Start broad: wiki_search("enchanting")
- Read relatedPages field in response
- Go specific: wiki_search("Enchantment_Table")
- Chain as many searches as needed
- Only successful searches show to user
</wiki_rules>`;

// Combine base prompt with technical sections
const SYSTEM_PROMPT = basePrompt + technicalSections;

// Suggestions tool definition
const suggestionsTool = {
  name: "provide_suggestions",
  description: "Provide 1-3 short follow-up question suggestions for the user based on the current conversation context. These will appear as clickable options below your response.",
  input_schema: {
    type: "object",
    properties: {
      suggestions: {
        type: "array",
        description: "Array of 1-3 short, relevant follow-up questions the user might ask next",
        items: {
          type: "string",
          description: "A short follow-up question (5-10 words)"
        },
        minItems: 1,
        maxItems: 3
      }
    },
    required: ["suggestions"]
  }
};

// Define available tools
const tools = [recipeSearchTool, wikiSearchTool, suggestionsTool];

// Chat endpoint with SSE
app.post('/api/chat-stream', async (req, res) => {
  const { message, conversationHistory = [] } = req.body;

  console.log('\n' + '='.repeat(80));
  console.log('📨 NEW REQUEST');
  console.log('='.repeat(80));
  console.log('User message:', message);
  console.log('Conversation history length:', conversationHistory.length);

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    // Build messages array
    const messages = [
      ...conversationHistory,
      {
        role: 'user',
        content: message,
      },
    ];

    // Call provider with callbacks for tool execution and streaming
    await llmProvider.streamChat(
      messages,
      tools,
      {
        // Stream text chunks to frontend
        onText: async (chunk) => {
          res.write(`data: ${JSON.stringify({
            type: 'message_delta',
            content: chunk,
          })}\n\n`);
        },

        // Execute tools when requested by LLM
        onToolUse: async (toolCall) => {
          const { name, input } = toolCall;
          let toolResult;

          if (name === 'recipe_search') {
            const recipeTypeInfo = input.recipe_type ? `, type: ${input.recipe_type}` : '';
            console.log(`\n🔍 Executing recipe_search("${input.item_name}"${recipeTypeInfo})...`);

            // Send tool use notification to frontend
            res.write(`data: ${JSON.stringify({
              type: 'tool_use',
              tool: 'recipe_search',
              input: input,
            })}\n\n`);

            const startTime = Date.now();
            toolResult = await executeRecipeSearch(input.item_name, input.recipe_type);
            const duration = Date.now() - startTime;

            if (toolResult.success) {
              console.log(`✅ Recipe found: ${toolResult.filename} (${duration}ms)`);
              if (toolResult.alternativeMatches) {
                console.log(`   Also found: ${toolResult.alternativeMatches.join(', ')}`);
              }
            } else {
              console.log(`❌ Recipe not found: ${toolResult.message} (${duration}ms)`);
            }

            // If recipe found, send it to frontend
            if (toolResult.recipe) {
              res.write(`data: ${JSON.stringify({
                type: 'recipe',
                content: toolResult.recipe,
              })}\n\n`);
            }
          } else if (name === 'wiki_search') {
            console.log(`\n📚 Executing wiki_search("${input.query}")...`);

            // Send tool use notification to frontend
            res.write(`data: ${JSON.stringify({
              type: 'tool_use',
              tool: 'wiki_search',
              input: input,
            })}\n\n`);

            const startTime = Date.now();
            toolResult = await executeWikiSearch(input.query);
            const duration = Date.now() - startTime;

            if (toolResult.success) {
              console.log(`✅ Wiki page found: "${toolResult.title}" (${duration}ms)`);
              console.log(`   URL: ${toolResult.url}`);
              console.log(`   Content: ${toolResult.content?.length || 0} chars`);
              console.log(`   Related pages: ${toolResult.relatedPages?.length || 0}`);
              if (toolResult.cached) {
                console.log(`   📦 Served from cache`);
              }

              // Only send to frontend if successful
              res.write(`data: ${JSON.stringify({
                type: 'wiki_result',
                url: toolResult.url,
                title: toolResult.title,
              })}\n\n`);
            } else {
              console.log(`❌ Wiki search failed: ${toolResult.message} (${duration}ms)`);
              if (toolResult.suggestions) {
                console.log(`   💡 Suggestions: ${toolResult.suggestions.join(', ')}`);
              }
            }
          } else if (name === 'provide_suggestions') {
            console.log(`\n💡 Providing suggestions: ${input.suggestions.join(', ')}`);

            // Send suggestions to frontend
            res.write(`data: ${JSON.stringify({
              type: 'suggestions',
              suggestions: input.suggestions,
            })}\n\n`);

            toolResult = {
              success: true,
              message: 'Suggestions provided'
            };
          }

          return toolResult;
        },

        // Finalize text message
        onMessageComplete: () => {
          res.write(`data: ${JSON.stringify({
            type: 'message_complete',
          })}\n\n`);
        },

        // Handle completion
        onComplete: () => {
          console.log('✅ Request completed successfully');
          console.log('='.repeat(80) + '\n');
        },
      },
      SYSTEM_PROMPT
    );

    // Final message complete event
    res.write(`data: ${JSON.stringify({
      type: 'message_complete',
      content: '',
    })}\n\n`);

    res.end();
  } catch (error) {
    console.error('\n❌ ERROR in chat stream:');
    console.error('Type:', error.constructor.name);
    console.error('Message:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    console.log('='.repeat(80) + '\n');

    res.write(`data: ${JSON.stringify({
      type: 'error',
      content: 'An error occurred while processing your request.',
    })}\n\n`);
    res.end();
  }
});

// Debug endpoint - returns sample recipes of each type
app.get('/api/debug/sample-recipes', async (req, res) => {
  try {
    console.log('\n🔍 DEBUG: Fetching sample recipes...');

    // Curated list of recipes showcasing all different types
    const sampleRecipes = [
      'cookie',              // crafting_shaped
      'bread',               // crafting_shaped
      'diamond_sword',       // crafting_shaped
      'iron_ingot',          // smelting
      'gold_ingot',          // blasting
      'cooked_beef',         // smoking
      'stone_bricks',        // stonecutting
      'netherite_sword',     // smithing_transform
      'coast_armor_trim_smithing_template', // smithing_trim example
      'chest',               // crafting_shaped
      'furnace',             // crafting_shaped
      'crafting_table',      // crafting_shaped
      'torch',               // crafting_shaped
      'stick',               // crafting_shaped
      'iron_pickaxe',        // crafting_shaped
    ];

    const recipes = [];

    for (const itemName of sampleRecipes) {
      const result = await executeRecipeSearch(itemName);
      if (result.success && result.recipe) {
        recipes.push({
          name: itemName,
          recipe: result.recipe,
        });
      }
    }

    console.log(`✅ Found ${recipes.length} sample recipes`);

    res.json({
      success: true,
      count: recipes.length,
      recipes: recipes,
    });
  } catch (error) {
    console.error('❌ Error in debug endpoint:', error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all unique items from recipes
app.get('/api/debug/recipe-items', async (req, res) => {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');

    const recipesDir = path.join(process.cwd(), 'assets', 'recipes');
    const files = await fs.readdir(recipesDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const items = new Set();

    for (const file of jsonFiles) {
      try {
        const filePath = path.join(recipesDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const recipe = JSON.parse(content);

        // Extract items from different recipe types

        // Result item
        if (recipe.result) {
          if (typeof recipe.result === 'string') {
            items.add(recipe.result);
          } else if (recipe.result.id) {
            items.add(recipe.result.id);
          }
        }

        // Ingredients (various formats)
        if (recipe.ingredient) {
          if (typeof recipe.ingredient === 'string') {
            items.add(recipe.ingredient);
          } else if (Array.isArray(recipe.ingredient)) {
            recipe.ingredient.forEach(ing => {
              if (typeof ing === 'string') items.add(ing);
            });
          }
        }

        if (recipe.ingredients) {
          if (Array.isArray(recipe.ingredients)) {
            recipe.ingredients.forEach(ing => {
              if (typeof ing === 'string') {
                items.add(ing);
              } else if (ing.item) {
                items.add(ing.item);
              }
            });
          }
        }

        // Shaped recipe key
        if (recipe.key) {
          Object.values(recipe.key).forEach(item => {
            if (typeof item === 'string') {
              items.add(item);
            } else if (item.item) {
              items.add(item.item);
            }
          });
        }

        // Smithing ingredients
        if (recipe.template) items.add(recipe.template);
        if (recipe.base) items.add(recipe.base);
        if (recipe.addition) items.add(recipe.addition);

      } catch (err) {
        console.error(`Error processing ${file}:`, err.message);
      }
    }

    // Convert Set to sorted array
    const itemsArray = Array.from(items).sort();

    res.json({
      success: true,
      count: itemsArray.length,
      items: itemsArray
    });
  } catch (error) {
    console.error('Error getting recipe items:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Merlin agent is running' });
});

app.listen(PORT, () => {
  console.log(`🧙 Merlin agent running on http://localhost:${PORT}`);
  console.log(`📚 Recipe database: ${process.cwd()}/assets/recipes/`);
});
