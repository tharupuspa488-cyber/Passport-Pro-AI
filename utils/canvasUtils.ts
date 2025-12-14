
import { Area } from 'react-easy-crop';
import { PRINT_DPI } from '../constants';
import { StandardConfig, PaperSize, ImageAdjustments, SheetItem } from '../types';

export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous'); // needed to avoid cross-origin issues on CodeSandbox
    image.src = url;
  });

export function getRadianAngle(degreeValue: number) {
  return (degreeValue * Math.PI) / 180;
}

/**
 * Returns the new bounding area of a rotated rectangle.
 */
export function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);

  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

/**
 * This function was adapted from the one in the ReadMe of https://github.com/DominicTobias/react-image-crop
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  rotation = 0,
  flip = { horizontal: false, vertical: false },
  adjustments?: ImageAdjustments
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  // Enable high quality image scaling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rotRad = getRadianAngle(rotation);

  // calculate bounding box of the rotated image
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
    image.width,
    image.height,
    rotation
  );

  // set canvas size to match the bounding box
  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  // translate canvas context to a central location to allow rotating and flipping around the center
  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
  ctx.translate(-image.width / 2, -image.height / 2);

  // Apply Photoshop-style filters if provided
  if (adjustments) {
    ctx.filter = `brightness(${adjustments.brightness}) contrast(${adjustments.contrast}) saturate(${adjustments.saturation})`;
  }

  // draw rotated image
  ctx.drawImage(image, 0, 0);

  // croppedAreaPixels values are bounding box relative
  const data = ctx.getImageData(
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height
  );

  // set canvas width to final desired crop size - this will clear existing context
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // paste generated rotate image at the top left corner
  ctx.putImageData(data, 0, 0);

  // As Base64 string - PNG for lossless intermediate step
  return canvas.toDataURL('image/png');
}

export interface SheetOptions {
  forceCols?: number;
  maxCount?: number;
  rotatePaper?: boolean;
  tightFit?: boolean; // Minimize margins to fit more
  autoScale?: boolean; // Shrink photos to fit grid if necessary
}

// Helper to get Paper Dimensions in Pixels
export function getPaperDimensionsPx(paperSize: PaperSize, rotatePaper: boolean = false) {
  const paperWidthMm = rotatePaper ? paperSize.heightMm : paperSize.widthMm;
  const paperHeightMm = rotatePaper ? paperSize.widthMm : paperSize.heightMm;

  // Calculate paper size in pixels at 300 DPI (1 inch = 25.4 mm)
  // Math.ceil ensures we don't lose a fraction of a pixel at the edge
  return {
    width: Math.ceil((paperWidthMm / 25.4) * PRINT_DPI),
    height: Math.ceil((paperHeightMm / 25.4) * PRINT_DPI)
  };
}

/**
 * Calculates the layout of photos on the sheet without drawing them.
 * Returns a list of SheetItems with coordinates.
 */
export function calculateSheetLayout(
  croppedImageSrc: string,
  standard: StandardConfig,
  paperSize: PaperSize,
  options: SheetOptions = {}
): SheetItem[] {
  
  const { width: paperWidthPx, height: paperHeightPx } = getPaperDimensionsPx(paperSize, options.rotatePaper);
  
  // Determine Margins and Gaps
  // We use slightly larger margins to be safe for printing (40px ~ 3.5mm minimum at 300DPI)
  let margin = (options.tightFit || options.autoScale) ? 40 : 60; 
  let gap = (options.tightFit || options.autoScale) ? 15 : 30; 
  
  let availableWidth = paperWidthPx - margin * 2;
  let availableHeight = paperHeightPx - margin * 2;

  // Initial photo size in pixels at 300 DPI
  let photoWidthPx = Math.floor((standard.widthMm / 25.4) * PRINT_DPI);
  let photoHeightPx = Math.floor((standard.heightMm / 25.4) * PRINT_DPI);

  // --- AUTO SCALE LOGIC ---
  if (options.autoScale && options.forceCols && options.maxCount) {
    const targetCols = options.forceCols;
    const targetRows = Math.ceil(options.maxCount / targetCols);

    const maxCellWidth = (availableWidth - (targetCols - 1) * gap) / targetCols;
    const maxCellHeight = (availableHeight - (targetRows - 1) * gap) / targetRows;

    const widthScale = maxCellWidth / photoWidthPx;
    const heightScale = maxCellHeight / photoHeightPx;
    const scaleFactor = Math.min(widthScale, heightScale);

    if (scaleFactor < 1) {
      photoWidthPx = Math.floor(photoWidthPx * scaleFactor);
      photoHeightPx = Math.floor(photoHeightPx * scaleFactor);
    }
  }

  // Logic to determine Columns
  let cols = 1;
  if (options.forceCols) {
    const neededWidth = options.forceCols * photoWidthPx + (options.forceCols - 1) * gap;
    
    if (neededWidth > availableWidth) {
       // Try reducing gap/margin further if strictly necessary and auto-scaling wasn't enough/used
       if (!options.autoScale) { 
          gap = 10;
          margin = 20; // Tightest safe margin
          availableWidth = paperWidthPx - margin * 2;
       }
       
       const strictNeededWidth = options.forceCols * photoWidthPx;
       const overflowRatio = strictNeededWidth / paperWidthPx;
       
       if (overflowRatio < 1.05 || options.autoScale) {
           cols = options.forceCols;
           // If we are forcing columns and it barely fits, we might need 0 margin visually, but autoScale handles mostly.
       } else {
           cols = Math.floor(paperWidthPx / photoWidthPx);
       }
    } else {
       cols = options.forceCols;
    }
  } else {
    cols = Math.floor((availableWidth + gap) / (photoWidthPx + gap));
  }

  const safeCols = Math.max(1, cols);
  
  // Determine Rows
  availableHeight = paperHeightPx - margin * 2;
  const maxRows = Math.floor((availableHeight + gap) / (photoHeightPx + gap));
  
  let rows = maxRows;
  if (options.maxCount && options.maxCount > 0) {
    const neededRows = Math.ceil(options.maxCount / safeCols);
    rows = Math.min(neededRows, maxRows);
    if (options.autoScale) rows = neededRows;
  }
  const safeRows = Math.max(1, rows);

  // Center the grid
  const totalGridWidth = safeCols * photoWidthPx + (safeCols - 1) * gap;
  const totalGridHeight = safeRows * photoHeightPx + (safeRows - 1) * gap;
  
  const startX = Math.max(0, (paperWidthPx - totalGridWidth) / 2);
  const startY = Math.max(0, (paperHeightPx - totalGridHeight) / 2);

  const items: SheetItem[] = [];
  let count = 0;

  for (let r = 0; r < safeRows; r++) {
    for (let c = 0; c < safeCols; c++) {
      if (options.maxCount && count >= options.maxCount) break;

      const x = startX + c * (photoWidthPx + gap);
      const y = startY + r * (photoHeightPx + gap);

      items.push({
        id: `photo-${count}`,
        x,
        y,
        width: photoWidthPx,
        height: photoHeightPx,
        imageSrc: croppedImageSrc
      });

      count++;
    }
  }

  return items;
}

/**
 * Draws the sheet based on the provided list of items (positions).
 */
export async function drawSheetFromItems(
  items: SheetItem[],
  paperSize: PaperSize,
  rotatePaper: boolean = false
): Promise<string> {
  const { width: paperWidthPx, height: paperHeightPx } = getPaperDimensionsPx(paperSize, rotatePaper);
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  canvas.width = paperWidthPx;
  canvas.height = paperHeightPx;
  
  // Enable high quality image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Fill white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Pre-load unique images to avoid reloading same image 12 times
  const uniqueSrcs = Array.from(new Set(items.map(i => i.imageSrc)));
  const loadedImages: Record<string, HTMLImageElement> = {};
  
  await Promise.all(uniqueSrcs.map(async (src) => {
    loadedImages[src] = await createImage(src);
  }));

  // Draw loop
  items.forEach(item => {
    const img = loadedImages[item.imageSrc];
    if (img) {
      // Round coordinates to ensure pixel-perfect rendering (avoids blur)
      const x = Math.round(item.x);
      const y = Math.round(item.y);
      const w = Math.round(item.width);
      const h = Math.round(item.height);

      ctx.drawImage(img, x, y, w, h);
      
      // Draw Black Border (Inner Stroke to prevent clipping)
      ctx.setLineDash([]); 
      ctx.lineWidth = 4; // Increased to 4px for better visibility at 300 DPI (approx 0.3mm)
      ctx.strokeStyle = '#000000';
      // Offset by half line width (2px) to draw completely inside the bounds
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    }
  });

  // As Base64 string - MAX QUALITY (1.0)
  // We use JPEG for the final output as it's standard for photo labs, but at max quality.
  return canvas.toDataURL('image/jpeg', 1.0);
}

// Deprecated wrapper for backward compatibility if needed, 
// basically does both steps at once.
export async function generatePhotoSheet(
  croppedImageSrc: string,
  standard: StandardConfig,
  paperSize: PaperSize,
  options: SheetOptions = {}
): Promise<string> {
  const items = calculateSheetLayout(croppedImageSrc, standard, paperSize, options);
  return drawSheetFromItems(items, paperSize, options.rotatePaper);
}
