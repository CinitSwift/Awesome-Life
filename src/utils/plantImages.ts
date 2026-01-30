/**
 * Utility function to get plant image source from sprite file name.
 * Centralizes the mapping from plant sprite file names to actual asset imports.
 */
export const getPlantImageSource = (spriteFile: string) => {
  if (!spriteFile) return null;

  // Map sprite file names to actual asset imports
  const imageMap: { [key: string]: any } = {
    'bamboo.png': require('@assets/plants/bamboo.png'),
    'butterfly.png': require('@assets/plants/butterfly.png'),
    'cactus.png': require('@assets/plants/cactus.png'),
    'cherry_tree.png': require('@assets/plants/cherry_tree.png'),
    'daisy.png': require('@assets/plants/daisy.png'),
    'golden_oak.png': require('@assets/plants/golden_oak.png'),
    'hummingbird.png': require('@assets/plants/hummingbird.png'),
    'phoenix.png': require('@assets/plants/phoenix.png'),
    'red_rose.png': require('@assets/plants/red_rose.png'),
    'sunflower.png': require('@assets/plants/sunflower.png'),
  };

  return imageMap[spriteFile] || null;
};
