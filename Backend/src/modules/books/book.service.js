import { BookRepository } from "../../repositories/book.repository.js";
import { HttpError } from "../../utils/http.js";

const repository = new BookRepository();

export class BookService {
  async list({ page, limit, search, genre }) {
    const where = {
      ...(genre ? { genre: { equals: genre, mode: "insensitive" } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { author: { contains: search, mode: "insensitive" } },
              { isbn: { contains: search } },
            ],
          }
        : {}),
    };

    const [data, total] = await repository.list(
      where,
      (page - 1) * limit,
      limit,
    );
    return {
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async stats() {
    const [totalBooks, authors, genres, types] = await repository.stats();

    const totalPrintedBooks =
      types.find((item) => item.type === "printed")?._count._all ?? 0;

    const totalEbooks =
      types.find((item) => item.type === "ebook")?._count._all ?? 0;

    return {
      totalBooks,
      totalAuthors: authors.length,
      totalGenres: genres.length,
      totalPrintedBooks,
      totalEbooks,
    };
  }

  async getById(id) {
    const book = await repository.findById(id);
    if (!book) throw new HttpError(404, "Book not found");
    return book;
  }

  create(data, actorId) {
    return repository.createWithAudit(data, actorId);
  }

  update(id, data, actorId) {
    return repository.updateWithAudit(id, data, actorId);
  }

  delete(id, actorId) {
    return repository.deleteWithAudit(id, actorId);
  }
}

export const bookService = new BookService();
