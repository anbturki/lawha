import { HomeLayout } from "fumadocs-ui/layouts/home";
import Link from "next/link";
import { ReportMissingPage } from "~/components/report-missing-page";
import { baseOptions } from "~/lib/layout.shared";

export default function NotFound() {
  return (
    <HomeLayout {...baseOptions()} links={[{ text: "Docs", url: "/docs" }]}>
      <ReportMissingPage />
      <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-lg" data-place="not-found">
        <h1 className="text-3xl">There is no page here</h1>
        <p>
          Go to the <Link className="underline" href="/">home page</Link> or the <Link className="underline" href="/docs">docs</Link>.
        </p>
      </main>
    </HomeLayout>
  );
}
