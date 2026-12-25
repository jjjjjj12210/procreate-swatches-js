export declare const MAX_SWATCHES = 30;

export interface ProcreateSwatch {
  alpha: number;
  origin: number;
  colorSpace: number;
  colorModel: number;
  hue: number;
  saturation: number;
  brightness: number;
  components: [number, number, number];
  version: string;
  colorProfile: string;
}

export interface ProcreateSwatchesFile {
  name: string;
  swatches: Array<ProcreateSwatch | null>;
  colorProfiles: Array<{
    colorSpace: number;
    name: string;
    base64: string;
  }>;
}

export declare function normalizeHex(input: string): string | null;
export declare function hexToRgb(hex: string): [number, number, number];
export declare function rgbToHex(r: number, g: number, b: number): string;
export declare function rgbToHsb(r: number, g: number, b: number): [number, number, number];
export declare function parseColors(text: string): string[];
export declare function sortColorsByHue(slots: Array<string | null>): string[];
export declare function sortColorsByLightness(slots: Array<string | null>): string[];
export declare function buildSwatchesObject(name: string, slots: Array<string | null>): ProcreateSwatchesFile;
export declare function buildSwatchesZip(name: string, slots: Array<string | null>): Uint8Array;
export declare function slugifyFilename(name: string): string;
