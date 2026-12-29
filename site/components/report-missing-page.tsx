"use client";
import { useEffect } from "react";
import { VISIT_EVENTS, track } from "~/lib/visits";

export function ReportMissingPage() {
  useEffect(() => track(VISIT_EVENTS.pageMissing, "not-found", {}), []);
  return null;
}
