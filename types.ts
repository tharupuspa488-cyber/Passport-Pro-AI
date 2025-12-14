
export enum PhotoStandard {
  US = 'US',
  EU = 'EU',
  UK = 'UK',
  JP = 'JP',
  GENERIC = 'GENERIC'
}

export interface StandardConfig {
  id: PhotoStandard;
  label: string;
  widthMm: number;
  heightMm: number;
  aspectRatio: number; // width / height
  description: string;
}

export interface PaperSize {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export interface ComplianceResult {
  isCompliant: boolean;
  score: number;
  issues: string[];
  suggestions: string[];
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageAdjustments {
  brightness: number; // 1 is default
  contrast: number;   // 1 is default
  saturation: number; // 1 is default
  sharpness: number;  // 0 is default (simulated)
}

export enum AIToolType {
  ENHANCE = 'ENHANCE',       // Remini "Enhance"
  REMOVE_BG = 'REMOVE_BG',   // Background Work
  REPAIR = 'REPAIR',         // Old Photo Restore
  COLORIZE = 'COLORIZE',     // B&W -> Color
  UNBLUR = 'UNBLUR',         // Fix motion blur
  RETOUCH = 'RETOUCH',       // Face Beauty/Glow
  OUTFIT = 'OUTFIT',         // Change Clothes
  MAKEUP = 'MAKEUP',         // Beauty Parlor
  HAIR = 'HAIR'              // Hair Style/Color
}

export interface SheetItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  imageSrc: string; // The specific cropped image (usually same for all, but good for future proofing)
}