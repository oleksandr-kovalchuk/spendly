import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

type NextCache = typeof import("next/cache");
type NextServer = typeof import("next/server");

// These throw outside a Next request
vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<NextCache>()),
  cacheLife: vi.fn<NextCache["cacheLife"]>(),
  cacheTag: vi.fn<NextCache["cacheTag"]>(),
  updateTag: vi.fn<NextCache["updateTag"]>(),
  revalidateTag: vi.fn<NextCache["revalidateTag"]>(),
  revalidatePath: vi.fn<NextCache["revalidatePath"]>(),
  refresh: vi.fn<NextCache["refresh"]>(),
  navigation: vi.fn<NextCache["navigation"]>(() => Promise.resolve()),
  prefetch: vi.fn<NextCache["prefetch"]>(() => Promise.resolve()),
}));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<NextServer>()),
  after: vi.fn<NextServer["after"]>(),
  connection: vi.fn<NextServer["connection"]>(() => Promise.resolve()),
}));
