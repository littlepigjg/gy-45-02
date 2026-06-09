export interface IconMeta {
  id: string;
  name: string;
  originalName: string;
  width: number;
  height: number;
  addedAt: number;
}

export interface IconItem extends IconMeta {
  dataUrl: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  iconIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SpriteConfig {
  columns: number;
  spacing: number;
  bgColor: string;
  classPrefix: string;
  retina: boolean;
}

export interface IconPosition {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpriteResult {
  imageDataUrl: string;
  cssCode: string;
  scssCode: string;
  iconPositions: IconPosition[];
  totalWidth: number;
  totalHeight: number;
  cellWidth: number;
  cellHeight: number;
}

export interface SplitConfig {
  rows: number;
  columns: number;
  iconWidth: number;
  iconHeight: number;
  spacing: number;
  padding: number;
}

export interface SplitIcon {
  index: number;
  dataUrl: string;
  width: number;
  height: number;
  name: string;
}

export type SimilarityAlgorithm = 'phash' | 'histogram' | 'ssim' | 'combined';

export type ViewMode = 'grid' | 'matrix' | 'list';

export interface IconFeatures {
  iconId: string;
  name: string;
  width: number;
  height: number;
  phash: string;
  histogram: number[];
  grayPixels: number[];
  dataUrl: string;
}

export interface SimilarityPair {
  iconAId: string;
  iconBId: string;
  similarity: number;
  algorithm: SimilarityAlgorithm;
}

export interface SimilarityMatrixData {
  icons: IconFeatures[];
  matrix: number[][];
  algorithm: SimilarityAlgorithm;
}

export interface SimilarityConfig {
  algorithm: SimilarityAlgorithm;
  threshold: number;
  viewMode: ViewMode;
}

export interface SimilarityReport {
  generatedAt: number;
  algorithm: SimilarityAlgorithm;
  threshold: number;
  totalIcons: number;
  similarPairs: Array<{
    iconAName: string;
    iconBName: string;
    similarity: number;
    iconADataUrl: string;
    iconBDataUrl: string;
  }>;
}
