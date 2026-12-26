export async function compressImageFile(
  file: File,
  maxWidth = 800,
  quality = 0.72
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: "Unsupported image format. Use JPEG, PNG, WebP, or GIF." };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { ok: false, error: "Image is too large (max 8 MB before compression)." };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve({ ok: false, error: "Failed to read image file." });
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve({ ok: false, error: "Invalid image data." });
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ ok: false, error: "Canvas is unavailable." });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({ ok: true, dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
