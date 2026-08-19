// Shared validation helpers: pagination + repeated-query-param parsing
// (architecture.md §5.1 pagination, §5.3 `?industry=X&industry=Y` OR semantics).
import { z } from "zod";
import { ApiError } from "@/lib/api/response";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional().default(DEFAULT_PAGE_SIZE),
});

export interface Pagination {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export function parsePagination(searchParams: URLSearchParams): Pagination {
  const raw = {
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  };
  const result = paginationSchema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "Некорректные параметры пагинации.", {
      pagination: result.error.flatten().fieldErrors,
    });
  }
  const { page, pageSize } = result.data;
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

/** Reads a repeatable query param (`?industry=A&industry=B`) and validates each value. */
export function parseEnumListParam<T extends string>(
  searchParams: URLSearchParams,
  key: string,
  allowed: readonly T[]
): T[] | undefined {
  const values = searchParams.getAll(key);
  if (values.length === 0) return undefined;
  const invalid = values.filter((v) => !(allowed as readonly string[]).includes(v));
  if (invalid.length > 0) {
    throw new ApiError(400, "VALIDATION_ERROR", `Некорректное значение параметра "${key}".`, {
      [key]: invalid,
    });
  }
  return values as T[];
}

export function parseIntParam(searchParams: URLSearchParams, key: string): number | undefined {
  const raw = searchParams.get(key);
  if (raw === null || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    throw new ApiError(400, "VALIDATION_ERROR", `Параметр "${key}" должен быть целым числом.`, {
      [key]: raw,
    });
  }
  return n;
}

/** Parses a request body as JSON against a zod schema, throwing a uniform 400 on failure. */
export async function parseJsonBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "Тело запроса должно быть валидным JSON.");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "Некорректные данные запроса.", result.error.flatten().fieldErrors);
  }
  return result.data;
}
