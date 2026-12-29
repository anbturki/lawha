import { NextResponse, type NextRequest } from "next/server";
import { REFUSED, isTrustedRequest } from "@/server/origin-guard";
import { getSettings } from "@/server/settings";

export function proxy(request: NextRequest) {
  if (isTrustedRequest(request, getSettings().port)) return NextResponse.next();
  return NextResponse.json({ error: REFUSED }, { status: 403 });
}
