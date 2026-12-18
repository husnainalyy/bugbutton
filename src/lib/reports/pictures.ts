import { createAdminClient } from "@/lib/supabase/admin";

export const BUCKET = "screenshots";
export const MAX_PICTURE_BYTES = 1_500_000;
const LINK_SECONDS = 60;

type Admin = ReturnType<typeof createAdminClient>;

/** Looks at the first bytes, because the name and type of an upload can say anything. */
function typeOf(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  const starts = (...head: number[]) => head.every((byte, i) => bytes[i] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "jpg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP") return "webp";
  return null;
}

/** Null when there is no picture, when it is too big or not a picture, or when saving fails. The report matters more. */
export async function savePicture(admin: Admin, folder: string, name: string, file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_PICTURE_BYTES) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = typeOf(bytes);
  if (!type) return null;
  const path = `${folder}/${name}.${type}`;
  const { error } = await admin.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: type === "jpg" ? "image/jpeg" : `image/${type}` });
  if (error) console.error("picture", error.message);
  return error ? null : path;
}

/** Links that work for a minute. Call this only after the owner's own session has read the report. */
export async function pictureLinks(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  const { data, error } = await createAdminClient().storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
  if (error) console.error("picture links", error.message);
  return (data ?? []).flatMap((item) => item.signedUrl ?? []);
}

/** Every picture of one report, or of all reports of a site. Locked ones too, which the owner's session cannot see. */
export async function removePictures(ownerId: string, where: { column: "id" | "site_id"; value: string }) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("reports")
    .select("screenshot_path, attachment_paths")
    .eq("owner_id", ownerId)
    .eq(where.column, where.value);
  const paths = (data ?? []).flatMap((row) => [...(row.screenshot_path ? [row.screenshot_path] : []), ...row.attachment_paths]);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await admin.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    if (error) console.error("picture removal", error.message);
  }
}
