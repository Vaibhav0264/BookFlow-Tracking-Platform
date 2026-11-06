import type { Book, BookType } from "../types/book";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

// Backend Prisma Book structure
interface BackendBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publicationDate: string | null;
  genre: string;
  type: string | null;
  size: number | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  data: T;
}

export interface BookPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BookListResult {
  books: Book[];
  pagination: BookPagination;
}

export interface BookStatistics {
  totalBooks: number;
  totalAuthors: number;
  totalGenres: number;
  totalPrintedBooks: number;
  totalEbooks: number;
}

export interface BookQuery {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
}

export class BookApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BookApiError";
    this.status = status;
  }
}

// Convert backend book data into the existing React Book model.
function mapBackendBook(book: BackendBook): Book {
  if (book.type !== "printed" && book.type !== "ebook") {
    throw new Error(`Unsupported book type received: ${book.type}`);
  }

  const bookType: BookType = book.type;

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    publicationDate: book.publicationDate
      ? book.publicationDate.slice(0, 10)
      : "",
    genre: book.genre,
    bookType,
    size: book.size ?? 0,
  };
}

// Convert the React Book model into the backend API format.
// The backend generates the ID, so the frontend ID is not sent.
function mapFrontendBook(book: Book) {
  return {
    title: book.title.trim(),
    author: book.author.trim(),
    isbn: book.isbn.trim(),
    publicationDate: book.publicationDate || null,
    genre: book.genre,
    type: book.bookType,
    size: Number(book.size),
  };
}

// Common HTTP request handler.
async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const payload: unknown =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const errorPayload = payload as {
      error?: { message?: string };
      message?: string;
    } | null;

    const message =
      errorPayload?.error?.message ||
      errorPayload?.message ||
      "Book request failed. Please try again.";

    throw new BookApiError(message, response.status);
  }

  return payload as T;
}

// Obtain a CSRF token before any write operation.
async function getCsrfToken(): Promise<string> {
  const response =
    await request<ApiResponse<{ csrfToken: string }>>("/auth/csrf");

  const token = response.data?.csrfToken;

  if (!token) {
    throw new Error("Unable to obtain CSRF token.");
  }

  return token;
}

// Common handler for POST, PATCH and DELETE.
async function protectedRequest<T>(
  endpoint: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: object,
): Promise<T> {
  const csrfToken = await getCsrfToken();

  const headers = new Headers({
    "X-CSRF-Token": csrfToken,
  });

  return request<T>(endpoint, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

// GET /books
export async function fetchBooks(
  query: BookQuery = {},
): Promise<BookListResult> {
  const params = new URLSearchParams();

  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 20));

  if (query.search?.trim()) {
    params.set("search", query.search.trim());
  }

  if (query.genre?.trim()) {
    params.set("genre", query.genre.trim());
  }

  const response = await request<{
    data: BackendBook[];
    pagination: BookPagination;
  }>(`/books?${params.toString()}`);

  return {
    books: response.data.map(mapBackendBook),
    pagination: response.pagination,
  };
}

// GET /books/:id
export async function fetchBookById(id: string): Promise<Book> {
  const response = await request<ApiResponse<BackendBook>>(
    `/books/${encodeURIComponent(id)}`,
  );

  return mapBackendBook(response.data);
}

// GET /books/stats
export async function fetchBookStatistics(): Promise<BookStatistics> {
  const response = await request<ApiResponse<BookStatistics>>("/books/stats");

  return response.data;
}

// POST /books
export async function createBook(book: Book): Promise<Book> {
  const response = await protectedRequest<ApiResponse<BackendBook>>(
    "/books",
    "POST",
    mapFrontendBook(book),
  );

  return mapBackendBook(response.data);
}

// PATCH /books/:id
export async function updateBook(id: string, book: Book): Promise<Book> {
  const response = await protectedRequest<ApiResponse<BackendBook>>(
    `/books/${encodeURIComponent(id)}`,
    "PATCH",
    mapFrontendBook(book),
  );

  return mapBackendBook(response.data);
}

// DELETE /books/:id
export async function removeBook(id: string): Promise<void> {
  await protectedRequest<void>(`/books/${encodeURIComponent(id)}`, "DELETE");
}
