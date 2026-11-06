import { z } from "zod";
import { bookService } from "./book.service.js";
import { HttpError } from "../../utils/http.js";

const dateSchema = z.iso.date()
  .refine((value) => value <= new Date().toISOString().slice(0, 10), "Publication date cannot be in the future")
  .nullable()
  .optional();
const bookSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(150),
  isbn: z.string().trim().regex(/^[0-9Xx-]{10,20}$/, "ISBN must contain 10-20 digits, X or hyphens").max(20),
  publicationDate: dateSchema,
  genre: z.string().trim().min(1).max(50),
  type: z.string().trim().max(50).nullable().optional(),
  size: z.number().int().positive().nullable().optional(),
}).strict();

const updateSchema = bookSchema.partial().strict();
const idSchema = z.string().uuid();

function parseOrThrow(schema, input, message) {
  const result = schema.safeParse(input);
  if (!result.success) throw new HttpError(400, message, result.error.issues);
  return result.data;
}

function toDatabaseData(data) {
  const result = { ...data };
  if (Object.hasOwn(result, "publicationDate")) {
    result.publicationDate = result.publicationDate
      ? new Date(`${result.publicationDate}T00:00:00.000Z`)
      : null;
  }
  return result;
}

export const bookController = {
  stats: async (_req, res) => {
    res.json({ data: await bookService.stats() });
  },

  list: async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const search = String(req.query.search || "").trim().slice(0, 100);
    const genre = String(req.query.genre || "").trim().slice(0, 50);
    res.json(await bookService.list({ page, limit, search, genre }));
  },

  getById: async (req, res) => {
    const id = parseOrThrow(idSchema, req.params.id, "Invalid book ID");
    res.json({ data: await bookService.getById(id) });
  },

  create: async (req, res) => {
    const input = parseOrThrow(bookSchema, req.body, "Invalid book data");
    const book = await bookService.create(toDatabaseData(input), req.user.id);
    res.status(201).json({ data: book });
  },

  update: async (req, res) => {
    const id = parseOrThrow(idSchema, req.params.id, "Invalid book ID");
    const input = parseOrThrow(updateSchema, req.body, "Invalid book update");
    if (Object.keys(input).length === 0) throw new HttpError(400, "Provide at least one field to update");
    const book = await bookService.update(id, toDatabaseData(input), req.user.id);
    res.json({ data: book });
  },

  remove: async (req, res) => {
    const id = parseOrThrow(idSchema, req.params.id, "Invalid book ID");
    await bookService.delete(id, req.user.id);
    res.status(204).end();
  },
};
