import { useState, useEffect } from 'react';
import { useAtlas } from '../hooks/useAtlas';
import { ItemSlot } from '../components/ItemSlot';
import { isMaterialTag, getMaterialItems } from '../data/materialsMappings';

const Debug = () => {
  const { loading: atlasLoading, getSprite, getBlockFaces } = useAtlas();
  const [recipeItems, setRecipeItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRecipeItems = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/debug/recipe-items');
        const data = await response.json();

        if (data.success) {
          // Expand material tags into individual items
          const expandedItems = [];
          data.items.forEach(itemId => {
            if (isMaterialTag(itemId)) {
              // Add all items from the material group
              const materialItems = getMaterialItems(itemId);
              materialItems.forEach(materialItem => {
                expandedItems.push({
                  id: materialItem,
                  group: itemId.replace('#minecraft:', '').replace(/_/g, ' ')
                });
              });
            } else {
              // Add regular item
              expandedItems.push({ id: itemId, group: null });
            }
          });

          // Sort by item ID
          expandedItems.sort((a, b) => a.id.localeCompare(b.id));

          setRecipeItems(expandedItems);
        } else {
          setError(data.message);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchRecipeItems();
  }, []);

  if (loading || atlasLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-900">
        <div className="text-white text-xl font-mono">Loading recipe items...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-900">
        <div className="text-red-400 text-xl font-mono">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2 font-mono">Recipe Items Debug View</h1>
          <p className="text-stone-400 font-mono">
            Showing all items from recipes: {recipeItems.length} unique items
          </p>
          <p className="text-stone-500 font-mono text-sm mt-1">
            Items with red "?" are missing textures
          </p>
          <a href="/" className="text-blue-400 hover:text-blue-300 font-mono text-sm mt-2 inline-block">
            ← Back to Chat
          </a>
        </div>

        {/* Grid */}
        <div className="bg-stone-800 p-6 rounded-lg">
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(10, 100px)' }}>
            {recipeItems.map((item, index) => {
              const itemName = item.id.replace('minecraft:', '').replace(/_/g, ' ');
              return (
                <div key={index} className="flex flex-col items-center">
                  <ItemSlot
                    itemId={item.id}
                    getSprite={getSprite}
                    getBlockFaces={getBlockFaces}
                  />
                  <div className="text-white text-[9px] mt-1 text-center leading-tight w-full overflow-hidden font-mono" style={{ wordBreak: 'break-word' }}>
                    {itemName}
                    {item.group && (
                      <div className="text-green-400 text-[8px] mt-0.5">
                        ({item.group})
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Debug;
