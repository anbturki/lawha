import { failureResponse } from "@/server/failures";
import { isTrustedRequest } from "@/server/origin-guard";
import { getBackgroundStore, maxUploadBytes } from "@/server/services";
import { getSettings } from "@/server/settings";

const FILE_FIELD = "file";
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

function reject(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

export async function GET() {
  try {
    return Response.json({ backgrounds: await getBackgroundStore().list() });
  } catch (error) {
    return failureResponse(error, "The backgrounds folder could not be read.");
  }
}

export async function POST(request: Request) {
  if (!isTrustedRequest(request, getSettings().port)) return reject("Forbidden", 403);
  const declaredLength = Number(request.headers.get("content-length") ?? Number.NaN);
  if (!Number.isFinite(declaredLength) || declaredLength > maxUploadBytes() + MULTIPART_OVERHEAD_BYTES) {
    return reject(`The image is larger than ${getSettings().maxUploadMb} MB.`, 413);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reject("Expected an image upload.", 400);
  }
  const file = form.get(FILE_FIELD);
  if (!(file instanceof File)) return reject("No image was sent.", 400);
  try {
    const background = await getBackgroundStore().save(new Uint8Array(await file.arrayBuffer()));
    return Response.json({ background }, { status: 201 });
  } catch (error) {
    return failureResponse(error, "The image could not be saved.");
  }
}
