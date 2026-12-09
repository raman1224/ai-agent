const BATCH_SIZE = 40;
const TIMEOUT_MS = 30_000;
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

type EmbeddingResponse = {
  success?: boolean;
  result?: { data?: number[][] };
  errors?: Array<{ message?: string }>;
};

const getModelName = (): string => process.env.EMBEDDING_MODEL?.trim() || "@cf/baai/bge-base-en-v1.5";

const getCredentials = (): { accountId: string; apiToken: string } | null => {
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim();
  const apiToken = (process.env.CLOUDFLARE_API_TOKEN ?? "").trim();

  if (!/^[a-f0-9]{32}$/i.test(accountId) || !apiToken) return null;

  return { accountId, apiToken };
};

export const isEmbeddingConfigured = (): boolean => getCredentials() !== null;

const embedBatch = async (texts: string[]): Promise<number[][]> => {
  const credentials = getCredentials();
  if (!credentials) throw new Error("Embedding credentials are not configured");

  const url = `https://api.cloudflare.com/client/v4/accounts/${credentials.accountId}/ai/run/${getModelName()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${credentials.apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: texts }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as EmbeddingResponse;

    if (!response.ok || data.success === false) {
      const detail = (data.errors?.map((error) => error.message ?? "").join(" ") ?? "").slice(0, 200);
      throw new Error(`Embedding request failed (${response.status}): ${detail}`);
    }

    const vectors = data.result?.data;

    if (
      !Array.isArray(vectors) ||
      vectors.length !== texts.length ||
      !vectors.every((vector) => Array.isArray(vector) && vector.length > 0)
    ) {
      throw new Error("Unexpected embedding response shape");
    }

    return vectors;
  } finally {
    clearTimeout(timer);
  }
};

export const embedTexts = async (texts: string[]): Promise<number[][]> => {
  const all: number[][] = [];

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const vectors = await embedBatch(texts.slice(start, start + BATCH_SIZE));
    all.push(...vectors);
  }

  return all;
};

export const embedQuery = async (question: string): Promise<number[]> => {
  const [vector] = await embedBatch([`${QUERY_PREFIX}${question.slice(0, 1000)}`]);
  return vector;
};