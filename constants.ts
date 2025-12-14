import { PhotoStandard, StandardConfig, PaperSize } from './types';

export const PHOTO_STANDARDS: Record<PhotoStandard, StandardConfig> = {
  [PhotoStandard.GENERIC]: {
    id: PhotoStandard.GENERIC,
    label: 'Standard Passport (35x45mm)',
    widthMm: 35,
    heightMm: 45,
    aspectRatio: 35 / 45,
    description: '3.5x4.5 cm | 1.37x1.77 inch | 35x45 mm'
  },
  [PhotoStandard.US]: {
    id: PhotoStandard.US,
    label: 'United States (2x2")',
    widthMm: 51,
    heightMm: 51,
    aspectRatio: 1,
    description: '2x2 inches | 51x51 mm. White background.'
  },
  [PhotoStandard.UK]: {
    id: PhotoStandard.UK,
    label: 'United Kingdom (35x45mm)',
    widthMm: 35,
    heightMm: 45,
    aspectRatio: 35 / 45,
    description: '35x45mm. Cream/Light Grey background.'
  },
  [PhotoStandard.EU]: {
    id: PhotoStandard.EU,
    label: 'European Union (35x45mm)',
    widthMm: 35,
    heightMm: 45,
    aspectRatio: 35 / 45,
    description: '35x45mm. Standard Schengen format.'
  },
  [PhotoStandard.JP]: {
    id: PhotoStandard.JP,
    label: 'Japan (35x45mm)',
    widthMm: 35,
    heightMm: 45,
    aspectRatio: 35 / 45,
    description: '35x45mm. For Passport / My Number Card.'
  }
};

export const PRINT_DPI = 300;

export const PAPER_SIZES: PaperSize[] = [
  { 
    id: '4x6_inch', 
    label: '4x6 Inch (Standard Photo Paper)', 
    widthMm: 101.6, // 4 inches
    heightMm: 152.4 // 6 inches
  },
  { 
    id: '4x6_cm', 
    label: '4x6 cm (Card Size)', 
    widthMm: 40, 
    heightMm: 60 
  },
  { 
    id: 'A4', 
    label: 'A4 Document', 
    widthMm: 210, 
    heightMm: 297 
  }
];

// Default dimensions for backwards compatibility if needed
export const PAPER_WIDTH_INCH = 4;
export const PAPER_HEIGHT_INCH = 6;
export const PAPER_WIDTH_PX = PAPER_WIDTH_INCH * PRINT_DPI;
export const PAPER_HEIGHT_PX = PAPER_HEIGHT_INCH * PRINT_DPI;