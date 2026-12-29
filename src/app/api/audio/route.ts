import { isRangeAllowed } from "@/domain/range";
import { isReciterId } from "@/reciters/constants";
import { loadSurah } from "@/server/data";
import { failureResponse } from "@/server/failures";
import { parseRangeQuery } from "@/server/range-query";
import { loadRecitation } from "@/server/recitation";
import { getSettings } from "@/server/settings";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const range = parseRangeQuery(params);
  const reciterId = params.get("reciter");
  if (range === null || !isReciterId(reciterId)) return Response.json({ error: "The audio request is not valid." }, { status: 400 });
  try {
    const { versesCount } = await loadSurah(range.surah);
    if (!isRangeAllowed(range, versesCount, getSettings().maxVerses)) {
      return Response.json({ error: "These verses cannot be played together." }, { status: 400 });
    }
    const { audio } = await loadRecitation(reciterId, range);
    return Response.json({ files: audio.map(({ key, url, segments }) => ({ key, url, segments })) });
  } catch (error) {
    return failureResponse(error, "The recitation is not available.");
  }
}
