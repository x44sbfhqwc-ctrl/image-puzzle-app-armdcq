
import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Image,
  Alert,
  ScrollView,
  Platform,
} from "react-native";
import { useTheme } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { IconSymbol } from "@/components/IconSymbol";
import { LinearGradient } from "expo-linear-gradient";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PUZZLE_SIZE = SCREEN_WIDTH - 48;

type Tile = {
  id: number;
  position: number;
  isEmpty: boolean;
};

type Difficulty = 3 | 4 | 5;

export default function HomeScreen() {
  const theme = useTheme();
  const [gridSize, setGridSize] = useState<Difficulty>(3);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [moves, setMoves] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Initialize puzzle
  useEffect(() => {
    console.log("User initialized puzzle with grid size:", gridSize);
    initializePuzzle();
  }, [gridSize]);

  const initializePuzzle = () => {
    console.log("Initializing puzzle...");
    const totalTiles = gridSize * gridSize;
    const newTiles: Tile[] = [];

    for (let i = 0; i < totalTiles; i++) {
      newTiles.push({
        id: i,
        position: i,
        isEmpty: i === totalTiles - 1,
      });
    }

    // Shuffle tiles
    shuffleTiles(newTiles);
    setTiles(newTiles);
    setMoves(0);
    setIsComplete(false);
  };

  const shuffleTiles = (tilesToShuffle: Tile[]) => {
    // Perform random valid moves to ensure solvability
    const shuffleMoves = gridSize * gridSize * 10;
    let currentTiles = [...tilesToShuffle];

    for (let i = 0; i < shuffleMoves; i++) {
      const emptyTile = currentTiles.find((t) => t.isEmpty);
      if (!emptyTile) continue;

      const validMoves = getValidMoves(emptyTile.position, currentTiles);
      if (validMoves.length > 0) {
        const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        currentTiles = swapTiles(emptyTile.position, randomMove, currentTiles);
      }
    }

    return currentTiles;
  };

  const getValidMoves = (emptyPosition: number, currentTiles: Tile[]) => {
    const row = Math.floor(emptyPosition / gridSize);
    const col = emptyPosition % gridSize;
    const validMoves: number[] = [];

    // Up
    if (row > 0) validMoves.push(emptyPosition - gridSize);
    // Down
    if (row < gridSize - 1) validMoves.push(emptyPosition + gridSize);
    // Left
    if (col > 0) validMoves.push(emptyPosition - 1);
    // Right
    if (col < gridSize - 1) validMoves.push(emptyPosition + 1);

    return validMoves;
  };

  const swapTiles = (pos1: number, pos2: number, currentTiles: Tile[]) => {
    const newTiles = [...currentTiles];
    const tile1Index = newTiles.findIndex((t) => t.position === pos1);
    const tile2Index = newTiles.findIndex((t) => t.position === pos2);

    if (tile1Index !== -1 && tile2Index !== -1) {
      const temp = newTiles[tile1Index].position;
      newTiles[tile1Index].position = newTiles[tile2Index].position;
      newTiles[tile2Index].position = temp;
    }

    return newTiles;
  };

  const handleTilePress = (tile: Tile) => {
    if (tile.isEmpty || isComplete) return;

    console.log("User tapped tile at position:", tile.position);

    const emptyTile = tiles.find((t) => t.isEmpty);
    if (!emptyTile) return;

    const validMoves = getValidMoves(emptyTile.position, tiles);

    if (validMoves.includes(tile.position)) {
      const newTiles = swapTiles(emptyTile.position, tile.position, tiles);
      setTiles(newTiles);
      setMoves(moves + 1);

      // Check if puzzle is complete
      const complete = checkComplete(newTiles);
      if (complete) {
        console.log("Puzzle completed! Total moves:", moves + 1);
        setIsComplete(true);
        setTimeout(() => {
          Alert.alert(
            "🎉 Congratulations!",
            `You solved the puzzle in ${moves + 1} moves!`,
            [{ text: "Play Again", onPress: initializePuzzle }]
          );
        }, 300);
      }
    }
  };

  const checkComplete = (currentTiles: Tile[]) => {
    return currentTiles.every((tile) => tile.id === tile.position);
  };

  const pickImage = async () => {
    console.log("User tapped pick image button");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      console.log("Image selected:", result.assets[0].uri);
      setImageUri(result.assets[0].uri);
      initializePuzzle();
    }
  };

  const tileSize = PUZZLE_SIZE / gridSize;

  const renderTile = (tile: Tile) => {
    const row = Math.floor(tile.position / gridSize);
    const col = tile.position % gridSize;

    const sourceRow = Math.floor(tile.id / gridSize);
    const sourceCol = tile.id % gridSize;

    return (
      <TouchableOpacity
        key={tile.id}
        style={[
          styles.tile,
          {
            width: tileSize - 4,
            height: tileSize - 4,
            top: row * tileSize + 2,
            left: col * tileSize + 2,
            opacity: tile.isEmpty ? 0 : 1,
          },
        ]}
        onPress={() => handleTilePress(tile)}
        activeOpacity={0.7}
      >
        {!tile.isEmpty && (
          <>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={[
                  styles.tileImage,
                  {
                    width: PUZZLE_SIZE,
                    height: PUZZLE_SIZE,
                    transform: [
                      { translateX: -sourceCol * tileSize },
                      { translateY: -sourceRow * tileSize },
                    ],
                  },
                ]}
              />
            ) : (
              <LinearGradient
                colors={[
                  theme.dark ? "#6366f1" : "#818cf8",
                  theme.dark ? "#8b5cf6" : "#a78bfa",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tileGradient}
              >
                <Text style={styles.tileNumber}>{tile.id + 1}</Text>
              </LinearGradient>
            )}
          </>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Image Puzzle
        </Text>
        <Text style={[styles.subtitle, { color: theme.dark ? "#98989D" : "#666" }]}>
          Slide tiles to solve the puzzle
        </Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statBox, { backgroundColor: theme.dark ? "#27272a" : "#f4f4f5" }]}>
          <Text style={[styles.statLabel, { color: theme.dark ? "#98989D" : "#666" }]}>
            Moves
          </Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>{moves}</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.dark ? "#27272a" : "#f4f4f5" }]}>
          <Text style={[styles.statLabel, { color: theme.dark ? "#98989D" : "#666" }]}>
            Grid
          </Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {gridSize}×{gridSize}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.puzzleContainer,
          {
            width: PUZZLE_SIZE,
            height: PUZZLE_SIZE,
            backgroundColor: theme.dark ? "#18181b" : "#e4e4e7",
          },
        ]}
      >
        {tiles.map((tile) => renderTile(tile))}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.dark ? "#6366f1" : "#818cf8" }]}
          onPress={initializePuzzle}
        >
          <IconSymbol
            ios_icon_name="arrow.clockwise"
            android_material_icon_name="refresh"
            size={20}
            color="#fff"
          />
          <Text style={styles.buttonText}>New Game</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.dark ? "#8b5cf6" : "#a78bfa" }]}
          onPress={pickImage}
        >
          <IconSymbol
            ios_icon_name="photo"
            android_material_icon_name="image"
            size={20}
            color="#fff"
          />
          <Text style={styles.buttonText}>Pick Image</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.difficultyContainer}>
        <Text style={[styles.difficultyLabel, { color: theme.colors.text }]}>
          Difficulty
        </Text>
        <View style={styles.difficultyButtons}>
          {([3, 4, 5] as Difficulty[]).map((size) => (
            <TouchableOpacity
              key={size}
              style={[
                styles.difficultyButton,
                {
                  backgroundColor:
                    gridSize === size
                      ? theme.dark
                        ? "#6366f1"
                        : "#818cf8"
                      : theme.dark
                      ? "#27272a"
                      : "#f4f4f5",
                },
              ]}
              onPress={() => {
                console.log("User changed difficulty to:", size);
                setGridSize(size);
              }}
            >
              <Text
                style={[
                  styles.difficultyButtonText,
                  {
                    color: gridSize === size ? "#fff" : theme.colors.text,
                  },
                ]}
              >
                {size}×{size}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: Platform.OS === "android" ? 48 : 16,
    paddingHorizontal: 24,
    paddingBottom: 120,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statBox: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    minWidth: 100,
  },
  statLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
  },
  puzzleContainer: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
    position: "relative",
  },
  tile: {
    position: "absolute",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  tileGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  tileNumber: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  controls: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  difficultyContainer: {
    alignItems: "center",
    width: "100%",
  },
  difficultyLabel: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  difficultyButtons: {
    flexDirection: "row",
    gap: 12,
  },
  difficultyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    alignItems: "center",
  },
  difficultyButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
