import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { getCached, invalidateCache, setCached } from "../../utils/cache";

export async function listSamples(filters: { category?: string; tag?: string }) {
  const cacheKey = `samples:${filters.category ?? "all"}:${filters.tag ?? "all"}`;
  const cached = getCached<unknown[]>(cacheKey);
  if (cached) return cached;

  const samples = await prisma.sample.findMany({
    where: {
      isActive: true,
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.tag ? { tags: { has: filters.tag } } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  setCached(cacheKey, samples, 60_000);
  return samples;
}

export async function getSampleById(id: string) {
  const sample = await prisma.sample.findUnique({ where: { id } });
  if (!sample || !sample.isActive) throw new HttpError(404, "Sample no encontrado.");
  return sample;
}

export async function createSample(input: {
  name: string;
  slug: string;
  category: string;
  audioUrl: string;
  durationMs?: number;
  bpm?: number;
  tags: string[];
}) {
  const created = await prisma.sample.create({ data: input });
  invalidateCache("samples:");
  return created;
}

export async function deleteSample(id: string) {
  await prisma.sample.update({
    where: { id },
    data: { isActive: false },
  });
  invalidateCache("samples:");
  return { deleted: true, id };
}
