import { pauseCapture } from "./capture";
import type { Shoot } from "./shot";

const GIVE_UP_MS = 12_000;
const MAX_SIDE = 1600;
const MAX_BYTES = 900_000;

let base = "";
export const picturesFrom = (address: string) => void (base = address);

let loading: Promise<Shoot> | null = null;

/** The screenshot code is bigger than everything else here, so it comes only when it is needed. */
function loadShoot(): Promise<Shoot> {
  loading ??= new Promise<Shoot>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${base}/widget-shot.js`;
    script.onload = () => {
      const shoot = (window as Window & { __bugbuttonShoot?: Shoot }).__bugbuttonShoot;
      if (shoot) resolve(shoot);
      else reject(new Error("No screenshot tool"));
    };
    script.onerror = () => reject(new Error("No screenshot tool"));
    document.head.append(script);
    script.remove();
  }).catch((error: unknown) => {
    loading = null; // try again next time
    throw error;
  });
  return loading;
}

/** What the visitor sees now, with a frame around the thing they pointed at. Null when it does not work. */
export async function pagePicture(target: Element | null, color: string): Promise<Blob | null> {
  try {
    const shoot = await loadShoot();
    const rect = target?.getBoundingClientRect();
    pauseCapture(true);
    return await Promise.race([
      shoot({ box: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null, color }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), GIVE_UP_MS)),
    ]);
  } catch {
    return null;
  } finally {
    pauseCapture(false);
  }
}

/** A picture from the visitor's own files, made smaller. Drawing it again also drops the place and camera in it. */
export async function addedPicture(file: File): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(file);
    for (let scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height)); scale > 0.05; scale *= 0.75) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const pen = canvas.getContext("2d");
      if (!pen) return null;
      pen.fillStyle = "#ffffff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
  } catch {
    // Not a picture the browser can read.
  }
  return null;
}
