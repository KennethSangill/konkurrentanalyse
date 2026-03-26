import { appConfig } from "@/lib/config";

export class HttpError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export const fetchHtml = async (url: string, timeoutMs = appConfig.httpTimeoutMs): Promise<string> => {
  const response = await fetch(url, {
    redirect: "follow",
    headers: {
      "user-agent": "konkurrentanalyse-bot/0.1 (+local-dev)",
      accept: "text/html,application/xhtml+xml"
    },
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new HttpError(`Failed to fetch ${url}`, response.status);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    throw new HttpError(`Unsupported content type for ${url}: ${contentType}`, 415);
  }

  return response.text();
};

