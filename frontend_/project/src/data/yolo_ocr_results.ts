import yoloOcrResultsJson from './yolo_ocr_results.json';

export interface YoloOcrCameraResult {
  plate_detected: boolean;
  yolo_confidence: number;
  bbox_normalized: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  bbox_pixels: number[];
  ocr_text: string | null;
  ocr_confidence: number | null;
  ocr_regions: number;
}

export interface YoloOcrResults {
  model: string;
  checkpoint: string;
  easyocr_version: string;
  cameras: Record<string, YoloOcrCameraResult>;
}

export const YOLO_OCR_RESULTS: YoloOcrResults = yoloOcrResultsJson as unknown as YoloOcrResults;


