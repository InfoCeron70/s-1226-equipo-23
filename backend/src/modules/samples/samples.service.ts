import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";

export async function listSamples(filters: { category?: string; tag?: string }) {
  return prisma.sample.findMany({
    where: {
      isActive: true,
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.tag ? { tags: { has: filters.tag } } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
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
  return prisma.sample.create({ data: input });
}

export async function deleteSample(id: string) {
  await prisma.sample.update({
    where: { id },
    data: { isActive: false },
  });
  return { deleted: true, id };
}
