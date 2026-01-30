import { useTheme } from '@/providers/ThemeProvider';
import { Doc, Id } from '@/types/convex';
import { getPlantImageSource } from '@/utils/plantImages';
import { Blur, Canvas, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  GestureResponderEvent,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// Type for plant instance with populated plant details from Convex query
type PlantInstanceWithDetails = {
  plantId: Id<'plants'>;
  level: number;
  placedAt: number;
  plant: Doc<'plants'>;
};

/**
 * @interface GridCell
 * @prop {'empty' | 'plant' | 'stone'} type - Type of content in the cell
 * @prop {PlantInstanceWithDetails | null} plant - Plant instance with details if type is 'plant'
 * @prop {number | null} stoneClearCost - Cost to clear stone if type is 'stone'
 */
export interface GridCell {
  type: 'empty' | 'plant' | 'stone';
  plant: PlantInstanceWithDetails | null;
  stoneClearCost: number | null;
}

/**
 * @interface IsometricGridProps
 * @prop {GridCell[][]} gardenGrid - 2D array representing the garden grid
 * @prop {(row: number, col: number) => void} onGridTap - Function to call when a grid cell is tapped
 * @prop {number} seedCount - Current seed count for affordability checks
 * @prop {boolean} [readOnly] - Whether the grid is in read-only mode (disables tap interactions)
 */
interface IsometricGridProps {
  gardenGrid: GridCell[][];
  onGridTap: (row: number, col: number) => void;
  seedCount: number;
  readOnly?: boolean;
}

/**
 * Converts grid coordinates to isometric screen coordinates
 * @param {number} row - Row index in the grid
 * @param {number} col - Column index in the grid
 * @param {number} tileWidth - Width of a single tile
 * @param {number} tileHeight - Height of a single tile
 * @param {number} offsetX - X offset for centering
 * @param {number} offsetY - Y offset for centering
 * @returns {{ x: number, y: number }} Screen coordinates
 */
const gridToIsometric = (
  row: number,
  col: number,
  tileWidth: number,
  tileHeight: number,
  offsetX: number,
  offsetY: number
): { x: number; y: number } => {
  const x = (col - row) * (tileWidth / 2) + offsetX;
  const y = (col + row) * (tileHeight / 2) + offsetY;
  return { x, y };
};

/**
 * Creates a path for an isometric tile
 * @param {number} x - X coordinate of tile center
 * @param {number} y - Y coordinate of tile center
 * @param {number} width - Width of the tile
 * @param {number} height - Height of the tile
 * @returns {SkiaPath} Path object for the tile
 */
const createTilePath = (x: number, y: number, width: number, height: number) => {
  const path = Skia.Path.Make();
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  path.moveTo(x, y - halfHeight); // Top
  path.lineTo(x + halfWidth, y); // Right
  path.lineTo(x, y + halfHeight); // Bottom
  path.lineTo(x - halfWidth, y); // Left
  path.close();

  return path;
};

/**
 * Isometric grid component for the garden view.
 * Displays a 4x4 grid with proper isometric perspective using React Native Skia.
 * @param {IsometricGridProps} props - The props for the component.
 * @returns {React.ReactElement} An isometric grid of garden cells.
 */
export const IsometricGrid: React.FC<IsometricGridProps> = ({
  gardenGrid,
  onGridTap,
  seedCount,
  readOnly = false,
}) => {
  const { theme } = useTheme();
  const [hoveredTile, setHoveredTile] = useState<{ row: number; col: number } | null>(null);

  // Canvas dimensions
  const { width: screenWidth } = Dimensions.get('window');
  const canvasWidth = screenWidth - 40; // Account for padding
  const canvasHeight = 320;

  // Tile dimensions
  const tileWidth = 80;
  const tileHeight = 40;

  // Grid offset for centering
  const gridSize = gardenGrid.length;
  const offsetX = canvasWidth / 2;
  const offsetY = canvasHeight / 2 - (gridSize * tileHeight) / 2;

  // Touch handler for detecting tile taps
  const handleTouch = useCallback(
    (event: GestureResponderEvent) => {
      // Skip touch handling in read-only mode
      if (readOnly) return;

      const { locationX: touchX, locationY: touchY } = event.nativeEvent;

      // Check each tile to see if it was touched
      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          const { x, y } = gridToIsometric(row, col, tileWidth, tileHeight, offsetX, offsetY);
          const tilePath = createTilePath(x, y, tileWidth, tileHeight);

          // Check if touch point is inside the tile path
          if (tilePath.contains(touchX, touchY)) {
            onGridTap(row, col);
            setHoveredTile({ row, col });
            // Reset hover after a short delay
            setTimeout(() => setHoveredTile(null), 150);
            break;
          }
        }
      }
    },
    [gridSize, tileWidth, tileHeight, offsetX, offsetY, onGridTap, readOnly]
  );

  // Memoize tile paths for performance
  const tilePaths = useMemo(() => {
    const paths: { row: number; col: number; path: any; x: number; y: number }[] = [];

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const { x, y } = gridToIsometric(row, col, tileWidth, tileHeight, offsetX, offsetY);
        const path = createTilePath(x, y, tileWidth, tileHeight);
        paths.push({ row, col, path, x, y });
      }
    }

    return paths;
  }, [gridSize, tileWidth, tileHeight, offsetX, offsetY]);

  // Create gradient for tile surfaces
  const tileGradient = useMemo(() => {
    return (
      <LinearGradient
        start={vec(0, 0)}
        end={vec(0, tileHeight)}
        colors={[theme.colors.surface, theme.colors.surfaceVariant]}
      />
    );
  }, [theme.colors.surface, theme.colors.surfaceVariant, tileHeight]);

  // Shadow color for tiles
  const shadowColor = theme.colors.shadow;

  return (
    <View style={[styles.container, readOnly && styles.readOnlyContainer]}>
      <TouchableOpacity style={styles.touchableContainer} activeOpacity={1} onPress={handleTouch}>
        <Canvas style={[styles.canvas, { width: canvasWidth, height: canvasHeight }]}>
          {/* Render tiles from back to front for proper layering */}
          {tilePaths
            .sort((a, b) => a.row + a.col - (b.row + b.col))
            .map(({ row, col, path, x, y }) => {
              const isHovered = hoveredTile?.row === row && hoveredTile?.col === col;
              const cell = gardenGrid[row][col];
              const isStone = cell.type === 'stone';
              const plantInstance = cell.plant;

              return (
                <Group key={`tile-${row}-${col}`}>
                  {/* Tile shadow */}
                  <Group transform={[{ translateY: 3 }, { translateX: 2 }]}>
                    <Path path={path} color={shadowColor}>
                      <Blur blur={4} />
                    </Path>
                  </Group>

                  {/* Tile surface */}
                  <Path path={path}>
                    {isHovered ? (
                      <LinearGradient
                        start={vec(0, 0)}
                        end={vec(0, tileHeight)}
                        colors={[theme.colors.primary, theme.colors.primaryVariant]}
                      />
                    ) : (
                      tileGradient
                    )}
                  </Path>

                  {/* Tile border */}
                  <Path path={path} style="stroke" strokeWidth={2} color={theme.colors.border} />

                  {/* Cell content indicators */}
                  {isStone && (
                    <Group transform={[{ translateX: x }, { translateY: y }]}>
                      {/* Stone shape */}
                      <Path path={createStonePath(0, 0, 30, 25)} color={theme.colors.textSecondary}>
                        <LinearGradient
                          start={vec(0, -10)}
                          end={vec(0, 10)}
                          colors={['#8B8680', '#696962']}
                        />
                      </Path>
                      {/* Stone highlight */}
                      <Path path={createStonePath(-5, -5, 20, 15)} color="#A0A09A" style="fill" />
                      {/* Cost indicator */}
                      {cell.stoneClearCost && (
                        <Group transform={[{ translateX: 0 }, { translateY: -30 }]}>
                          <Path
                            path={(() => {
                              const path = Skia.Path.Make();
                              const rect = Skia.RRectXY(Skia.XYWHRect(-20, -8, 40, 16), 4, 4);
                              path.addRRect(rect);
                              return path;
                            })()}
                            color={
                              seedCount >= cell.stoneClearCost
                                ? theme.colors.primary
                                : theme.colors.destructive
                            }
                            opacity={0.9}
                          />
                        </Group>
                      )}
                    </Group>
                  )}
                  {/* Plant level indicator */}
                  {plantInstance && (
                    <Group
                      transform={[
                        { translateX: x + 20 }, // Position in corner
                        { translateY: y - 15 },
                      ]}
                    >
                      {/* Level badge background */}
                      <Path
                        path={Skia.Path.Make().addCircle(0, 0, 8)}
                        color={theme.colors.accent}
                      />
                      {/* Level text would go here - simplified for now */}
                    </Group>
                  )}
                </Group>
              );
            })}
        </Canvas>

        {/* Render plant images and stone cost labels as overlays */}
        {tilePaths.map(({ row, col, x, y }) => {
          const cell = gardenGrid[row][col];

          // Render stone cost label
          if (cell.type === 'stone' && cell.stoneClearCost) {
            return (
              <View
                key={`stone-cost-${row}-${col}`}
                style={[
                  styles.stoneCostOverlay,
                  {
                    left: x - 20,
                    top: y - 35,
                  },
                ]}
                pointerEvents="none"
              >
                <Text
                  style={[
                    styles.stoneCostText,
                    { color: seedCount >= cell.stoneClearCost ? '#FFFFFF' : '#FFE4E1' },
                  ]}
                >
                  {cell.stoneClearCost} 🌱
                </Text>
              </View>
            );
          }

          const plantInstance = cell.plant;
          if (!plantInstance) return null;

          const imageSource = plantInstance.plant.spriteFile
            ? getPlantImageSource(plantInstance.plant.spriteFile)
            : null;

          if (!imageSource) {
            // Fallback to emoji if no image
            return (
              <View
                key={`plant-${row}-${col}`}
                style={[
                  styles.plantOverlay,
                  {
                    left: x - 20,
                    top: y - 40,
                  },
                ]}
                pointerEvents="none"
              >
                <Text style={styles.plantEmoji}>🌱</Text>
              </View>
            );
          }

          return (
            <View
              key={`plant-${row}-${col}`}
              style={[
                styles.plantOverlay,
                {
                  left: x - 20,
                  top: y - 40,
                },
              ]}
              pointerEvents="none"
            >
              <Image source={imageSource} style={styles.plantImage} resizeMode="contain" />
            </View>
          );
        })}
      </TouchableOpacity>
    </View>
  );
};

/**
 * Creates a path for a stone shape
 * @param {number} x - X coordinate of stone center
 * @param {number} y - Y coordinate of stone center
 * @param {number} width - Width of the stone
 * @param {number} height - Height of the stone
 * @returns {SkiaPath} Path object for the stone
 */
const createStonePath = (x: number, y: number, width: number, height: number) => {
  const path = Skia.Path.Make();
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  // Create irregular stone shape
  path.moveTo(x - halfWidth * 0.8, y);
  path.quadTo(x - halfWidth, y - halfHeight * 0.7, x, y - halfHeight);
  path.quadTo(x + halfWidth * 0.9, y - halfHeight * 0.8, x + halfWidth, y);
  path.quadTo(x + halfWidth * 0.7, y + halfHeight * 0.9, x, y + halfHeight);
  path.quadTo(x - halfWidth * 0.6, y + halfHeight * 0.7, x - halfWidth * 0.8, y);
  path.close();

  return path;
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 320,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readOnlyContainer: {
    opacity: 0.9,
  },
  touchableContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    backgroundColor: 'transparent',
  },
  plantOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  plantEmoji: {
    fontSize: 28,
  },
  plantImage: {
    width: 40,
    height: 40,
  },
  stoneCostOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: 40,
    height: 20,
  },
  stoneCostText: {
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
