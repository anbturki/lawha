import { isRangeAllowed } from "@/domain/range";
import { loadAyahs, loadSurah } from "@/server/data";
import { failureResponse } from "@/server/failures";
import { parseRangeQuery } from "@/server/range-query";

export async function GET(request: Request) {
  const range = parseRangeQuery(new URL(request.url).searchParams);
  if (range === null) return Response.json({ error: "The verse range is not valid." }, { status: 400 });
  try {
    const { versesCount } = await loadSurah(range.surah);
    if (!isRangeAllowed(range, versesCount, versesCount)) {
      return Response.json({ error: `Surah ${range.surah} has verses 1 to ${versesCount}.` }, { status: 400 });
    }
    return Response.json({ ayahs: await loadAyahs(range) });
  } catch (error) {
    return failureResponse(error, "The verses could not be read.");
  }
}
