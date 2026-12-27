import { issueFormToken } from "@/lib/form-token";

// 정적(캐시된) 페이지의 폼도 쓸 수 있도록 요청마다 새 토큰을 내준다.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ token: issueFormToken() }, { headers: { "Cache-Control": "no-store" } });
}
