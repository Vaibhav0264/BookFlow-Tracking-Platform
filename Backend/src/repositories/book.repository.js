import { prisma } from "../config/database.js";

export class BookRepository {
  list(where, skip, take) {
    return prisma.$transaction([
      prisma.book.findMany({
        where,
        skip,
        take,
        orderBy: [{ title: "asc" }, { createdAt: "desc" }],
      }),
      prisma.book.count({ where }),
    ]);
  }

  stats() {
    return prisma.$transaction([
      prisma.book.count(),

      prisma.book.groupBy({
        by: ["author"],
      }),

      prisma.book.groupBy({
        by: ["genre"],
      }),

      prisma.book.groupBy({
        by: ["type"],
        _count: {
          _all: true,
        },
      }),
    ]);
  }

  findById(id) {
    return prisma.book.findUnique({ where: { id } });
  }

  createWithAudit(data, actorId) {
    return prisma.$transaction(async (tx) => {
      const book = await tx.book.create({
        data: { ...data, createdById: actorId },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: "BOOK_CREATED",
          resourceType: "BOOK",
          resourceId: book.id,
          metadata: { title: book.title, isbn: book.isbn },
        },
      });
      return book;
    });
  }

  updateWithAudit(id, data, actorId) {
    return prisma.$transaction(async (tx) => {
      const book = await tx.book.update({ where: { id }, data });
      await tx.auditLog.create({
        data: {
          actorId,
          action: "BOOK_UPDATED",
          resourceType: "BOOK",
          resourceId: book.id,
          metadata: { changedFields: Object.keys(data) },
        },
      });
      return book;
    });
  }

  deleteWithAudit(id, actorId) {
    return prisma.$transaction(async (tx) => {
      const book = await tx.book.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          actorId,
          action: "BOOK_DELETED",
          resourceType: "BOOK",
          resourceId: id,
          metadata: { title: book.title, isbn: book.isbn },
        },
      });
      return book;
    });
  }
}
