import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getSettings } from "@/server/settings";

async function ToStartPage() {
  await connection();
  return redirect(`/mushaf/${getSettings().startPage}`);
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <ToStartPage />
    </Suspense>
  );
}
