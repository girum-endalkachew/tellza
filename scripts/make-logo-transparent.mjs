import sharp from "sharp";
import fs from "fs";

async function processLogo() {
  const inputPath = "public/logo.jpg";
  const outputPath = "public/logo.png";

  const image = sharp(inputPath);
  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  const channels = info.channels; // 4 (RGBA)

  console.log(`Original image: ${width}x${height}, channels: ${channels}`);

  // Visited array for flood fill
  const visited = new Uint8Array(width * height);
  const queue = [];

  // Helper to get index
  const getIdx = (x, y) => (y * width + x) * 4;

  // Check if pixel is "white/near-white background"
  // The background is pure white or very light off-white
  const isBackground = (x, y) => {
    const idx = getIdx(x, y);
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    // Cat is vivid red: r is high, g and b are low.
    // White background: r, g, b are all high (> 220).
    return r > 215 && g > 215 && b > 215;
  };

  // Seed flood fill from all 4 borders
  for (let x = 0; x < width; x++) {
    if (isBackground(x, 0)) {
      queue.push([x, 0]);
      visited[0 * width + x] = 1;
    }
    if (isBackground(x, height - 1)) {
      queue.push([x, height - 1]);
      visited[(height - 1) * width + x] = 1;
    }
  }
  for (let y = 0; y < height; y++) {
    if (isBackground(0, y) && !visited[y * width + 0]) {
      queue.push([0, y]);
      visited[y * width + 0] = 1;
    }
    if (isBackground(width - 1, y) && !visited[y * width + (width - 1)]) {
      queue.push([width - 1, y]);
      visited[y * width + (width - 1)] = 1;
    }
  }

  // BFS Flood Fill
  let head = 0;
  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    const neighbors = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];

    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const vIdx = ny * width + nx;
        if (!visited[vIdx] && isBackground(nx, ny)) {
          visited[vIdx] = 1;
          queue.push([nx, ny]);
        }
      }
    }
  }

  console.log(`Flood-filled ${head} background pixels out of ${width * height}`);

  // Now set alpha = 0 for all connected background pixels,
  // and handle anti-aliasing near the edge to prevent white fringe.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const vIdx = y * width + x;
      const idx = getIdx(x, y);

      if (visited[vIdx]) {
        // Pure background
        data[idx + 3] = 0; // Alpha = 0
      } else {
        // Check if it's near an edge of visited pixels
        // If a red pixel was slightly blended with white background, de-halo it
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // If it's a very light pixel adjacent to background that didn't pass isBackground threshold:
        // (e.g. edge transition)
        const isRedCat = (r - g > 30) && (r - b > 30);
        if (!isRedCat && (r > 200 && g > 200 && b > 200)) {
          // Check if any neighbor was visited
          let hasVisitedNeighbor = false;
          for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height && visited[ny * width + nx]) {
              hasVisitedNeighbor = true;
              break;
            }
          }
          if (hasVisitedNeighbor) {
            // Anti-alias edge: feather alpha
            const whiteness = Math.min(r, g, b);
            const alpha = Math.max(0, 255 - whiteness);
            data[idx + 3] = alpha;
          }
        }
      }
    }
  }

  // Create sharp image from modified buffer and trim transparent edges
  const trimmed = await sharp(data, {
    raw: {
      width,
      height,
      channels: 4,
    },
  })
    .trim() // Trims transparent borders so the logo fills the bounding box completely!
    .png({ quality: 100, compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(outputPath, trimmed);

  const trimmedInfo = await sharp(outputPath).metadata();
  console.log(`Saved transparent & trimmed logo to ${outputPath} (${trimmedInfo.width}x${trimmedInfo.height})`);
}

processLogo().catch(console.error);
