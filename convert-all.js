import sharp from "sharp";
import fs from "fs";
import path from "path";

const folder = "./uploads";

fs.readdirSync(folder).forEach(async (file) => {
  const lower = file.toLowerCase();

  // Match JPG, JPEG, PNG
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")) {
    const input = path.join(folder, file);
    const output = path.join(folder, file.replace(/\.(jpg|jpeg|png)$/i, ".webp"));

    try {
      await sharp(input)
        .resize(1280) // Resize to safe size for WebGL
        .webp({ quality: 75 }) // WebP output
        .toFile(output);

      console.log("Converted:", file, "→", path.basename(output));
    } catch (e) {
      console.error("Failed:", file, e.message);
    }
  }
});
