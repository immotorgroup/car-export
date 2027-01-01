import "server-only";
import { blogUrl } from "./site";

export interface BlogPost {
  title: string;
  url: string;
  excerpt: string;
  image?: string;
  date: string;
}

const strip = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&#8217;|&rsquo;/g, "’")
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** 워드프레스에 작은 사진을 달라고 한다 (원본은 장당 300KB가 넘는다) */
function small(url: string): string {
  const u = new URL(url);
  if (u.hostname.endsWith(".wordpress.com") || (blogUrl && u.hostname === new URL(blogUrl).hostname)) u.search = "?w=640";
  return u.href;
}

/**
 * 워드프레스(WordPress.com) 블로그 최신 글. 공개 REST API를 1시간 캐시로 읽는다.
 * 실패하면 빈 배열 → 홈의 블로그 섹션이 숨겨진다.
 */
export async function latestPosts(limit = 3): Promise<BlogPost[]> {
  if (!blogUrl) return [];
  let host: string;
  try {
    host = new URL(blogUrl).host;
  } catch {
    return [];
  }
  const api = `https://public-api.wordpress.com/rest/v1.1/sites/${host}/posts/?number=${limit}&fields=title,URL,excerpt,featured_image,date`;
  try {
    const res = await fetch(api, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];
    const data = (await res.json()) as { posts?: { title: string; URL: string; excerpt: string; featured_image?: string; date: string }[] };
    // 자체 도메인을 연결한 블로그는 API가 글 주소를 http로 준다. 실제 글은 https로 열리므로 바꿔서 쓴다.
    const https = (url?: string) => url?.replace(/^http:\/\//, "https://") ?? "";
    return (data.posts ?? [])
      .map((p) => ({ ...p, URL: https(p.URL), featured_image: https(p.featured_image) }))
      .filter((p) => p.URL.startsWith("https://"))
      .map((p) => ({
        title: strip(p.title),
        url: p.URL,
        excerpt: strip(p.excerpt).slice(0, 180),
        image: p.featured_image.startsWith("https://") ? small(p.featured_image) : undefined,
        date: p.date,
      }));
  } catch {
    return [];
  }
}
