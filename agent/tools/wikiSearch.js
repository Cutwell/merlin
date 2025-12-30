import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load help articles from markdown files
let helpArticlesCache = {};
try {
  const helpArticlesDir = join(__dirname, '..', 'assets', 'help_articles');
  const files = readdirSync(helpArticlesDir).filter(f => f.endsWith('.md'));

  for (const file of files) {
    const filePath = join(helpArticlesDir, file);
    const content = readFileSync(filePath, 'utf-8');

    // Extract title from first line (removing # markdown syntax)
    const firstLine = content.split('\n')[0];
    const title = firstLine.replace(/^#\s+/, '').trim();

    // Use filename as search key (normalized)
    const searchKey = file.replace('.md', '').replace(/-/g, ' ').toLowerCase();

    helpArticlesCache[searchKey] = {
      title: title,
      content: content,
      sections: extractSections(content),
      filename: file,
      cachedAt: new Date().toISOString(),
    };
  }

  console.log(`Loaded ${Object.keys(helpArticlesCache).length} help articles from markdown files`);
} catch (error) {
  console.warn('Could not load help articles from markdown files:', error.message);
}

/**
 * Extract section headers from markdown content
 * @param {string} content - Markdown content
 * @returns {Array<string>} - Array of section titles
 */
function extractSections(content) {
  const sections = [];
  const lines = content.split('\n');

  for (const line of lines) {
    // Match ## headers (H2)
    const match = line.match(/^##\s+(.+)$/);
    if (match && sections.length < 8) { // Limit to 8 sections
      sections.push(match[1].trim());
    }
  }

  return sections;
}

// Simple in-memory cache
const wikiCache = new Map();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

/**
 * Search for a help article by query
 * @param {string} query - Search query
 * @returns {object|null} - {title, searchKey} or null if not found
 */
function findHelpArticle(query) {
  const normalizedQuery = query.toLowerCase().trim();

  // Try exact match first
  for (const [searchKey, article] of Object.entries(helpArticlesCache)) {
    if (searchKey === normalizedQuery || article.title.toLowerCase() === normalizedQuery) {
      return { title: article.title, searchKey };
    }
  }

  // Try fuzzy match (contains all words)
  const queryWords = normalizedQuery.split(/\s+/);
  for (const [searchKey, article] of Object.entries(helpArticlesCache)) {
    const titleLower = article.title.toLowerCase();
    if (queryWords.every(word => titleLower.includes(word) || searchKey.includes(word))) {
      return { title: article.title, searchKey };
    }
  }

  return null;
}

// Recommended starting pages for common topics
const RECOMMENDED_PAGES = {
  crafting: 'https://minecraft.wiki/w/Crafting',
  smelting: 'https://minecraft.wiki/w/Smelting',
  brewing: 'https://minecraft.wiki/w/Brewing',
  enchanting: 'https://minecraft.wiki/w/Enchanting',
  mining: 'https://minecraft.wiki/w/Mining',
  farming: 'https://minecraft.wiki/w/Farming',
  combat: 'https://minecraft.wiki/w/Combat',
  redstone: 'https://minecraft.wiki/w/Redstone',
  nether: 'https://minecraft.wiki/w/The_Nether',
  end: 'https://minecraft.wiki/w/The_End',
};

// Tool definition for Claude
export const wikiSearchTool = {
  name: 'wiki_search',
  description: `Search the Minecraft Wiki for detailed information. Returns the page content, sections, and links to related pages. You can navigate iteratively by searching related pages if needed.

ITERATIVE SEARCHING:
- If a page returns 404 or has no content, try a different search term (more general, alternate spelling, related topic)
- If the page doesn't have the specific info you need, check the "relatedPages" field and search one of those pages
- You can chain multiple wiki_search calls to navigate from general → specific topics
- Example: Search "Enchanting" first, then search "Enchantment_Table" for specifics

ALWAYS use this tool for questions about:
- Game mechanics (how enchanting works, how to brew potions, damage calculations)
- Mob behavior and spawning (creeper mechanics, zombie spawning, mob drops)
- Item properties (durability values, damage values, stack sizes)
- Finding resources (where to find diamonds, ore generation, structure locations)
- Biomes and structures (biome features, stronghold generation, village types)
- Enchantments and effects (enchantment levels, status effects, potion recipes)
- Game updates and versions (what's new, feature changes)
- Tips and strategies (efficient mining, combat techniques, farming methods)
- Beginner guides and tutorials (getting started, first night survival, etc.)

Recommended starting pages for broad topics:
- Crafting, Smelting, Brewing, Enchanting, Mining, Farming, Combat, Redstone
- The_Nether, The_End

IMPORTANT: If you get a 404 or empty page error, try searching again with a modified query. The tool will suggest alternatives.`,
  input_schema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'The search query or specific topic to look up. Can be a general topic (e.g., "enchanting") or a related page from a previous search (e.g., "Enchantment_Table"). Use underscores for spaces in page names from relatedPages.',
      },
    },
    required: ['query'],
  },
};

/**
 * Search Minecraft Wiki
 * @param {string} query - Search query
 * @returns {Object} - Wiki search results
 */
export async function executeWikiSearch(query) {
  try {
    console.log(`  [Wiki Search] Input: "${query}"`);

    // Normalize query
    const normalizedQuery = query.trim().toLowerCase();

    // Check for local help articles first
    const helpArticle = findHelpArticle(normalizedQuery);
    if (helpArticle) {
      console.log(`  [Wiki Search] Found local help article: "${helpArticle.title}"`);
      return await fetchHelpArticle(helpArticle.searchKey);
    }

    // Check if it's a recommended topic
    const recommendedUrl = RECOMMENDED_PAGES[normalizedQuery];
    if (recommendedUrl) {
      console.log(`  [Wiki Search] Using recommended page: ${recommendedUrl}`);
      return await fetchWikiPage(recommendedUrl);
    }

    // Build wiki URL from query
    const wikiPageName = query
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('_');

    const wikiUrl = `https://minecraft.wiki/w/${encodeURIComponent(wikiPageName)}`;
    console.log(`  [Wiki Search] Constructed URL: ${wikiUrl}`);

    return await fetchWikiPage(wikiUrl);
  } catch (error) {
    console.error('  [Wiki Search] ✗ ERROR:', error.message);
    return {
      success: false,
      message: `Error searching wiki: ${error.message}`,
      url: null,
      title: 'Error',
    };
  }
}

/**
 * Fetch and parse a wiki page
 * @param {string} url - Wiki URL
 * @returns {Object} - Parsed wiki data
 */
async function fetchWikiPage(url) {
  // Check cache first
  const cached = wikiCache.get(url);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    const age = Math.round((Date.now() - cached.timestamp) / 1000);
    console.log(`  [Wiki Search] ✓ Cache hit (age: ${age}s)`);
    return { ...cached.data, cached: true };
  }

  console.log(`  [Wiki Search] Fetching from web...`);

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'MerlinMinecraftBot/1.0',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        console.log(`  [Wiki Search] ✗ Page not found (404)`);
        // Extract title from URL for failed searches
        const urlTitle = url.split('/').pop().replace(/_/g, ' ');

        // Provide helpful suggestions for retry
        const suggestions = [];
        if (urlTitle.includes('_')) {
          suggestions.push(`Try without underscores: "${urlTitle.replace(/_/g, ' ')}"`);
        }
        if (urlTitle !== urlTitle.toLowerCase()) {
          suggestions.push(`Try lowercase: "${urlTitle.toLowerCase()}"`);
        }
        // Suggest more general terms
        const words = urlTitle.split(/[_\s]+/);
        if (words.length > 1) {
          suggestions.push(`Try more general: "${words[0]}"`, `Or try: "${words[words.length - 1]}"`);
        }

        return {
          success: false,
          message: `Wiki page "${urlTitle}" not found (404). The page may not exist or may be spelled differently. Try searching again with a different term.`,
          url: url,
          title: urlTitle || 'Not Found',
          suggestions: suggestions.length > 0 ? suggestions : ['Try a more general search term', 'Check spelling', 'Try related topics'],
        };
      }
      console.log(`  [Wiki Search] ✗ HTTP error: ${response.status}`);
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Check if page is empty/doesn't exist
    if (html.includes('There is currently no text in this page')) {
      console.log(`  [Wiki Search] ✗ Empty page (no content)`);
      const urlTitle = url.split('/').pop().replace(/_/g, ' ');
      return {
        success: false,
        message: `Wiki page "${urlTitle}" exists but has no content. This page may not be created yet or may have been deleted. Try searching for a related topic or check the spelling.`,
        url: url,
        title: urlTitle,
        suggestions: ['Try a more general search term', 'Check for alternate spellings', 'Search for related topics'],
      };
    }

    // Extract page title
    const title = $('h1.firstHeading').text().trim();
    console.log(`  [Wiki Search] ✓ Page found: "${title}"`);

    // Extract first few paragraphs for context
    const paragraphs = [];
    $('#mw-content-text .mw-parser-output > p')
      .filter((i, el) => {
        const text = $(el).text().trim();
        return text.length > 50; // Skip short paragraphs
      })
      .slice(0, 3) // Get first 3 substantial paragraphs
      .each((i, el) => {
        paragraphs.push($(el).text().trim());
      });

    const contentText = paragraphs.join('\n\n');

    // Extract key sections
    const sections = [];
    $('#mw-content-text h2, #mw-content-text h3').each((i, el) => {
      if (i < 8) {
        // Limit to first 8 sections
        const sectionTitle = $(el).find('.mw-headline').text().trim();
        if (sectionTitle && !sectionTitle.includes('References') && !sectionTitle.includes('External links')) {
          sections.push(sectionTitle);
        }
      }
    });

    // Extract relevant internal links (from first few paragraphs)
    const links = [];
    $('#mw-content-text .mw-parser-output > p')
      .slice(0, 5)
      .find('a[href^="/w/"]')
      .each((i, el) => {
        if (links.length >= 10) return; // Limit to 10 links
        const linkText = $(el).text().trim();
        const href = $(el).attr('href');
        if (linkText && href && !href.includes(':') && linkText.length > 2) {
          const linkPath = href.replace('/w/', '');
          links.push({
            text: linkText,
            page: linkPath,
          });
        }
      });

    // Remove duplicates
    const uniqueLinks = Array.from(
      new Map(links.map(link => [link.page, link])).values()
    );

    const result = {
      success: true,
      url: url,
      title: title,
      content: contentText.substring(0, 2000), // First 2000 chars for agent to read
      sections: sections,
      relatedPages: uniqueLinks.slice(0, 8), // Top 8 related pages
      message: `Found information about "${title}" on the Minecraft Wiki. ${sections.length > 0 ? `Main sections: ${sections.slice(0, 3).join(', ')}.` : ''} ${uniqueLinks.length > 0 ? `Related pages available: ${uniqueLinks.slice(0, 5).map(l => l.text).join(', ')}.` : ''}`,
    };

    // Cache the result
    wikiCache.set(url, {
      data: result,
      timestamp: Date.now(),
    });
    console.log(`  [Wiki Search] ✓ Cached result`);

    return result;
  } catch (error) {
    console.error('  [Wiki Search] ✗ Fetch error:', error.message);
    // Extract title from URL for failed searches
    const urlTitle = url.split('/').pop().replace(/_/g, ' ');
    return {
      success: false,
      message: `Could not fetch wiki page: ${error.message}`,
      url: url,
      title: urlTitle || 'Error',
    };
  }
}

/**
 * Fetch help article from local markdown files
 * @param {string} searchKey - Article search key
 * @returns {Object} - Cached help article data
 */
async function fetchHelpArticle(searchKey) {
  console.log(`  [Help Article] Loading from local markdown files...`);

  // Check if we have this article cached locally
  const cachedArticle = helpArticlesCache[searchKey];

  if (!cachedArticle) {
    console.log(`  [Help Article] ✗ Not found in local cache`);
    return {
      success: false,
      message: `Help article "${searchKey}" not found in local cache`,
      title: searchKey,
    };
  }

  console.log(`  [Help Article] ✓ Loaded: "${cachedArticle.title}"`);

  const result = {
    success: true,
    title: cachedArticle.title,
    content: cachedArticle.content,
    sections: cachedArticle.sections,
    relatedPages: [], // Help articles don't have related pages
    message: `Found help article: "${cachedArticle.title}". ${cachedArticle.sections.length > 0 ? `Main sections: ${cachedArticle.sections.slice(0, 3).join(', ')}.` : ''}`,
    isHelpArticle: true,
    fromCache: true,
    cachedAt: cachedArticle.cachedAt,
  };

  return result;
}

/**
 * Clear the wiki cache (for testing/maintenance)
 */
export function clearWikiCache() {
  wikiCache.clear();
  console.log('Wiki cache cleared');
}
