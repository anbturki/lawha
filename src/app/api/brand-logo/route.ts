import { connection } from "next/server";
import { getBrandLogo } from "@/server/brand";

export async function GET() {
  await connection();
  const logo = await getBrandLogo();
  if (logo === null) return Response.json({ error: "Not found" }, { status: 404 });
  return new Response(Buffer.from(logo), { headers: { "content-type": "image/webp" } });
}
