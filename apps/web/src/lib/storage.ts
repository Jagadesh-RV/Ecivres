import { client } from "./axios";

/**
 * Resolves any `/api/v1/...` relative storage path against the configured backend origin.
 */
export function resolveMediaUrl(rawUrl: string): string {
  if (!rawUrl || !rawUrl.startsWith("/api/")) {
    return rawUrl;
  }
  const baseUrl = String(client.defaults.baseURL || "http://localhost:5000/api/v1");
  const origin = baseUrl.replace(/\/api\/v\d+\/?$/, "");
  return `${origin}${rawUrl}`;
}

async function compressFileToJpegDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => reject(new Error("Unsupported image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image file and uploads it via `/storage/upload` (S3 or local fallback),
 * gracefully falling back to a compressed data URL if upload is unavailable offline.
 */
export async function uploadMediaFile(
  file: File,
  category: "profile" | "service" | "verification" | "attachment" = "attachment",
): Promise<string> {
  const dataUrl = await compressFileToJpegDataUrl(file);
  try {
    const res = await client.post("/storage/upload", {
      filename: file.name || "photo.jpg",
      contentType: "image/jpeg",
      category,
      dataUrl,
    });
    if (res.data?.url) {
      return resolveMediaUrl(String(res.data.url));
    }
  } catch {
    // Graceful inline fallback if storage upload fails offline
  }
  return dataUrl;
}
