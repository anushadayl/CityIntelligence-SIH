import type { Camera } from "@/types";

/**
 * Camera configuration for the pilot deployment.
 *
 * `videoSrcs` is an array of image sources (copied from the dataset).
 * The CameraFeed component cycles through them automatically every 3s
 * so the live view visibly refreshes with different vehicles.
 *
 * Coordinates are illustrative for a mid-size Indian city grid and
 * should be replaced with the real deployment's lat/lng + map layout.
 */
const DATASET_IMAGES = [
  "/data/videos/video10_1080.jpg",
  "/data/videos/video10_660.jpg",
  "/data/videos/video10_720.jpg",
  "/data/videos/video11_1890.jpg",
  "/data/videos/video11_2750.jpg",
  "/data/videos/video11_3250.jpg",
  "/data/videos/video11_420.jpg",
  "/data/videos/video11_4420.jpg",
  "/data/videos/video12_70.jpg",
  "/data/videos/video2_2150.jpg",
  "/data/videos/video2_420.jpg",
  "/data/videos/video2_480.jpg",
  "/data/videos/video3_590.jpg",
  "/data/videos/video4_2500.jpg",
  "/data/videos/video4_330.jpg",
  "/data/videos/video5_370.jpg",
  "/data/videos/video8_1120.jpg",
  "/data/videos/video8_1610.jpg",
  "/data/videos/video8_2270.jpg",
  "/data/videos/video8_850.jpg",
];

function rotate<T>(arr: T[], offset: number): T[] {
  const i = offset % arr.length;
  return [...arr.slice(i), ...arr.slice(0, i)];
}

export const CAMERAS: Camera[] = [
  {
    id: "CAM-01",
    label: "Junction A — NH-44 South Gate",
    corridor: "NH-44 South Gate",
    latitude: 28.5895,
    longitude: 77.0912,
    mapX: 120,
    mapY: 300,
    status: "ONLINE",
    videoSrcs: ["/data/videos/cam-01-detected.jpg", "/data/videos/cam-01-junction-a.jpg"],
  },
  {
    id: "CAM-02",
    label: "Junction B — Outer Ring West",
    corridor: "Outer Ring West",
    latitude: 28.6021,
    longitude: 77.0705,
    mapX: 230,
    mapY: 175,
    status: "ONLINE",
    videoSrcs: ["/data/videos/cam-02-detected.jpg", "/data/videos/cam-02-junction-b.jpg"],
  },
  {
    id: "CAM-03",
    label: "Sector 18 Junction",
    corridor: "Sector 18 Junction",
    latitude: 28.6187,
    longitude: 77.0854,
    mapX: 340,
    mapY: 120,
    status: "ONLINE",
    videoSrcs: rotate(DATASET_IMAGES, 6),
  },
  {
    id: "CAM-04",
    label: "Ring Road North",
    corridor: "Ring Road North",
    latitude: 28.6104,
    longitude: 77.1023,
    mapX: 430,
    mapY: 230,
    status: "ONLINE",
    videoSrcs: rotate(DATASET_IMAGES, 6),
  },
  {
    id: "CAM-05",
    label: "Civil Lines Crossing",
    corridor: "Civil Lines Crossing",
    latitude: 28.5947,
    longitude: 77.1102,
    mapX: 350,
    mapY: 320,
    status: "ONLINE",
    videoSrcs: rotate(DATASET_IMAGES, 6),
  },
  {
    id: "CAM-06",
    label: "Airport Link Road",
    corridor: "Airport Link Road",
    latitude: 28.5762,
    longitude: 77.1188,
    mapX: 470,
    mapY: 380,
    status: "ONLINE",
    videoSrcs: rotate(DATASET_IMAGES, 6),
  },
];

export function getCameraById(id: string): Camera | undefined {
  return CAMERAS.find((c) => c.id === id);
}


