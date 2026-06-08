import { Router, type IRouter } from "express";
import { FetchNewsBody, FetchTopHeadlinesBody } from "../shared/api-zod";

const router: IRouter = Router();

const NEWS_API_BASE = "https://newsapi.org/v2";

const TOPIC_TO_CATEGORY: Record<string, string> = {
  tech: "technology",
  technology: "technology",
  ai: "technology",
  science: "science",
  health: "health",
  sports: "sports",
  cricket: "sports",
  entertainment: "entertainment",
  finance: "business",
  business: "business",
  politics: "politics",
  startups: "business",
};

async function fetchArticlesForTopic(
  topic: string,
  pageSize: number,
  apiKey: string
): Promise<Array<{
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  source: string;
  author: string | null;
  content: string | null;
  topic: string;
}>> {
  const url = new URL(`${NEWS_API_BASE}/everything`);
  url.searchParams.set("q", topic);
  url.searchParams.set("language", "en");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.set("apiKey", apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) {
    if (res.status === 429) {
      throw Object.assign(new Error("Rate limit hit"), { statusCode: 429 });
    }
    throw new Error(`NewsAPI error: ${res.status}`);
  }

  const data = (await res.json()) as {
    status: string;
    articles: Array<{
      title: string;
      description?: string;
      url: string;
      urlToImage?: string;
      publishedAt: string;
      source: { name: string };
      author?: string;
      content?: string;
    }>;
    message?: string;
  };

  if (data.status !== "ok") {
    throw new Error(data.message ?? "NewsAPI returned non-ok status");
  }

  return (data.articles ?? [])
    .filter((a) => a.title && a.title !== "[Removed]")
    .map((a) => ({
      title: a.title,
      description: a.description ?? null,
      url: a.url,
      urlToImage: a.urlToImage ?? null,
      publishedAt: a.publishedAt,
      source: a.source?.name ?? "Unknown",
      author: a.author ?? null,
      content: a.content ?? null,
      topic,
    }));
}

router.post("/news", async (req, res): Promise<void> => {
  const NEWS_API_KEY = process.env.NEWS_API_KEY;
  if (!NEWS_API_KEY) {
    res.status(500).json({ error: "NEWS_API_KEY not configured" });
    return;
  }

  const parsed = FetchNewsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { topics, pageSize = 10 } = parsed.data;

  if (!topics || topics.length === 0) {
    res.status(400).json({ error: "At least one topic is required" });
    return;
  }

  const articlesPerTopic = Math.max(3, Math.floor((pageSize ?? 10) / topics.length));

  try {
    const results = await Promise.allSettled(
      topics.map((topic) => fetchArticlesForTopic(topic, articlesPerTopic, NEWS_API_KEY))
    );

    const articles: ReturnType<typeof fetchArticlesForTopic> extends Promise<infer T> ? T : never =
      [];
    let hasRateLimit = false;

    for (const result of results) {
      if (result.status === "fulfilled") {
        articles.push(...result.value);
      } else {
        const err = result.reason as { statusCode?: number };
        if (err?.statusCode === 429) {
          hasRateLimit = true;
        }
        req.log.warn({ err: result.reason }, "Failed to fetch topic");
      }
    }

    if (articles.length === 0 && hasRateLimit) {
      res.status(429).json({ error: "Rate limit hit", retryAfter: 3600 });
      return;
    }

    // Sort by publishedAt descending
    articles.sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    res.json({
      articles,
      fetchedAt: new Date().toISOString(),
      totalResults: articles.length,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch news");
    res.status(500).json({ error: "Failed to fetch news" });
  }
});

router.post("/news/top-headlines", async (req, res): Promise<void> => {
  const NEWS_API_KEY = process.env.NEWS_API_KEY;
  if (!NEWS_API_KEY) {
    res.status(500).json({ error: "NEWS_API_KEY not configured" });
    return;
  }

  const parsed = FetchTopHeadlinesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, pageSize = 20 } = parsed.data;

  try {
    const url = new URL(`${NEWS_API_BASE}/top-headlines`);
    url.searchParams.set("language", "en");
    url.searchParams.set("country", "us");
    url.searchParams.set("pageSize", String(pageSize ?? 20));
    url.searchParams.set("apiKey", NEWS_API_KEY);
    if (category) {
      const mappedCategory = TOPIC_TO_CATEGORY[category.toLowerCase()] ?? "general";
      url.searchParams.set("category", mappedCategory);
    }

    const apiRes = await fetch(url.toString());
    if (!apiRes.ok) {
      if (apiRes.status === 429) {
        res.status(429).json({ error: "Rate limit hit", retryAfter: 3600 });
        return;
      }
      throw new Error(`NewsAPI error: ${apiRes.status}`);
    }

    const data = (await apiRes.json()) as {
      status: string;
      articles: Array<{
        title: string;
        description?: string;
        url: string;
        urlToImage?: string;
        publishedAt: string;
        source: { name: string };
        author?: string;
        content?: string;
      }>;
      message?: string;
    };

    if (data.status !== "ok") {
      throw new Error(data.message ?? "NewsAPI returned non-ok status");
    }

    const articles = (data.articles ?? [])
      .filter((a) => a.title && a.title !== "[Removed]")
      .map((a) => ({
        title: a.title,
        description: a.description ?? null,
        url: a.url,
        urlToImage: a.urlToImage ?? null,
        publishedAt: a.publishedAt,
        source: a.source?.name ?? "Unknown",
        author: a.author ?? null,
        content: a.content ?? null,
        topic: category ?? "general",
      }));

    res.json({
      articles,
      fetchedAt: new Date().toISOString(),
      totalResults: articles.length,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch top headlines");
    res.status(500).json({ error: "Failed to fetch top headlines" });
  }
});

export default router;
