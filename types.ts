
export interface CharacterImage {
  id: string;
  url: string;
  label: string;
  file: File;
}

export interface GenerationResult {
  stitchedImageUrl: string;
  aiPrompt?: string;
  analysis?: string | null;
  analysisRisk?: "LOW" | "MEDIUM" | "HIGH" | null;
  analysisPoints?: string[];
  isReviewEnabled?: boolean;
}

export enum LayoutType {
  GRID = 'GRID',
  HORIZONTAL = 'HORIZONTAL',
  VERTICAL = 'VERTICAL'
}
