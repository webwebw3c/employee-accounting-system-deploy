export async function generateFaceSignatureFromDataUrl(imageDataUrl: string): Promise<string> {
  const image = await loadImage(imageDataUrl);
  const { sx, sy, sw, sh } = await detectFaceRegion(image);

  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Не удалось подготовить canvas для извлечения face signature');
  }

  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, 8, 8);
  const imageData = ctx.getImageData(0, 0, 8, 8).data;

  const vector: string[] = [];
  for (let i = 0; i < imageData.length; i += 4) {
    const gray = (imageData[i] * 0.299 + imageData[i + 1] * 0.587 + imageData[i + 2] * 0.114) / 255;
    vector.push(gray.toFixed(2));
  }

  return vector.join(',');
}

export async function createImageFromVideo(video: HTMLVideoElement): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Не удалось получить контекст камеры');
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Не удалось загрузить снимок для анализа'));
    image.src = src;
  });
}

async function detectFaceRegion(image: HTMLImageElement) {
  const width = image.width;
  const height = image.height;

  try {
    const detectorClass = (window as any).FaceDetector;
    if (detectorClass) {
      const detector = new detectorClass({ fastMode: true, maxDetectedFaces: 1 });
      const bitmap = await createImageBitmap(image);
      const faces = await detector.detect(bitmap);
      bitmap.close();

      if (faces.length > 0 && faces[0].boundingBox) {
        const box = faces[0].boundingBox;
        const marginX = box.width * 0.2;
        const marginY = box.height * 0.25;
        const sx = Math.max(0, box.x - marginX);
        const sy = Math.max(0, box.y - marginY);
        const sw = Math.min(width - sx, box.width + marginX * 2);
        const sh = Math.min(height - sy, box.height + marginY * 2);
        return { sx, sy, sw, sh };
      }
    }
  } catch {
    // fallback below
  }

  const side = Math.min(width, height) * 0.72;
  const sx = (width - side) / 2;
  const sy = (height - side) / 2;
  return { sx, sy, sw: side, sh: side };
}
