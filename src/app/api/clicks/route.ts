import { linkIds } from "@/data/profile";
import { getClicksCollection, isMongoConfigured } from "@/lib/mongodb";

// GET /api/clicks → { counts: { [linkId]: number } }
export async function GET() {
  if (!isMongoConfigured()) {
    return Response.json({ error: "MongoDB가 설정되지 않았습니다" }, { status: 503 });
  }
  const clicks = await getClicksCollection();
  const docs = await clicks.find({ _id: { $in: [...linkIds] } }).toArray();
  const counts = Object.fromEntries(docs.map((doc) => [doc._id, doc.count]));
  return Response.json({ counts });
}

// POST /api/clicks  body: { linkId: string } → 해당 링크 클릭 수 +1
export async function POST(request: Request) {
  let linkId: unknown;
  try {
    ({ linkId } = await request.json());
  } catch {
    return Response.json({ error: "잘못된 요청 본문" }, { status: 400 });
  }
  if (typeof linkId !== "string" || !linkIds.has(linkId)) {
    return Response.json({ error: "알 수 없는 링크" }, { status: 400 });
  }
  if (!isMongoConfigured()) {
    return Response.json({ error: "MongoDB가 설정되지 않았습니다" }, { status: 503 });
  }

  const clicks = await getClicksCollection();
  await clicks.updateOne({ _id: linkId }, { $inc: { count: 1 } }, { upsert: true });
  return new Response(null, { status: 204 });
}
