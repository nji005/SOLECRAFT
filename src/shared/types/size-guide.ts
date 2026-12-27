export interface SizeGuideRow {
  us: string;
  uk: string;
  eu: string;
  cm: string;
}

export interface BrandSizeGuide {
  unitNote: string;
  fitNotes: string;
  rows: SizeGuideRow[];
}
