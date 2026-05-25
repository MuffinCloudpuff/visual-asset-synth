import { CharacterImage, LayoutType } from '../types';

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export const makeBackgroundTransparent = (base64: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(base64);
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i+1], b = data[i+2];
        if (r > 240 && g > 240 && b > 240) {
          data[i + 3] = 0;
        }
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
  });
};

export const createStitchedImage = (imgs: CharacterImage[], type: LayoutType): Promise<string> => {
  return new Promise((resolve) => {
    const imgElements: HTMLImageElement[] = [];
    let loadedCount = 0;
    imgs.forEach((imgData) => {
      const img = new Image();
      img.src = imgData.url;
      img.crossOrigin = "anonymous";
      img.onload = () => {
        imgElements.push(img);
        loadedCount++;
        if (loadedCount === imgs.length) {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve('');
          if (type === LayoutType.HORIZONTAL) {
            const targetHeight = Math.max(...imgElements.map(i => i.height));
            let totalWidth = 0;
            const drawInfos = imgElements.map(el => {
              const ratio = targetHeight / el.height;
              const w = el.width * ratio;
              const info = { el, x: totalWidth, y: 0, w, h: targetHeight };
              totalWidth += w;
              return info;
            });
            canvas.width = totalWidth;
            canvas.height = targetHeight;
            drawInfos.forEach(info => ctx.drawImage(info.el, info.x, info.y, info.w, info.h));
          } else {
            const cols = Math.ceil(Math.sqrt(imgs.length));
            const rows = Math.ceil(imgs.length / cols);
            const colWidths = new Array(cols).fill(0);
            const rowHeights = new Array(rows).fill(0);
            imgElements.forEach((el, i) => {
              const r = Math.floor(i / cols);
              const c = i % cols;
              colWidths[c] = Math.max(colWidths[c], el.width);
              rowHeights[r] = Math.max(rowHeights[r], el.height);
            });
            canvas.width = colWidths.reduce((a, b) => a + b, 0);
            canvas.height = rowHeights.reduce((a, b) => a + b, 0);
            imgElements.forEach((el, i) => {
              const r = Math.floor(i / cols);
              const c = i % cols;
              const x = colWidths.slice(0, c).reduce((a, b) => a + b, 0);
              const y = rowHeights.slice(0, r).reduce((a, b) => a + b, 0);
              ctx.drawImage(el, x, y, el.width, el.height);
            });
          }
          resolve(canvas.toDataURL('image/png', 1.0));
        }
      };
    });
  });
};
