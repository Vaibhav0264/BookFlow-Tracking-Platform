import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useBookContext } from "../context/BookContext";
import { fetchBooks } from "../api/bookApi";
import Books from "./Books";
import type { Book } from "../types/book";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const emptyBooks: Book[] = [];

vi.mock("../context/BookContext", () => ({
  useBookContext: vi.fn(),
}));

vi.mock("../api/bookApi", () => ({
  fetchBooks: vi.fn(),
}));

const booksData: Book[] = [
  {
    id: "1",
    title: "Ramayana",
    author: "Valmiki",
    isbn: "1234567890",
    publicationDate: "2020-01-01",
    genre: "Religious",
    bookType: "printed",
    size: 500,
  },
  {
    id: "2",
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "0987654321",
    publicationDate: "2008-08-01",
    genre: "Other",
    bookType: "ebook",
    size: 15,
  },
];

function mockAuthAs(role: "ADMIN" | "USER" = "ADMIN") {
  const user = {
    id: "test-user-1",
    name: "Test User",
    email: "test@example.com",
    role,
  };

  vi.mocked(useAuth).mockReturnValue({
    user,
    isLoading: false,
    isAuthenticated: true,
    login: vi.fn(async () => user),
    register: vi.fn(async () => user),
    logout: vi.fn(async () => undefined),
    refreshUser: vi.fn(async () => user),
  });
}

function mockApiResponse(
  query: {
    page?: number;
    limit?: number;
    search?: string;
    genre?: string;
  } = {},
) {
  const search = query.search?.toLowerCase() ?? "";
  const genre = query.genre?.toLowerCase() ?? "";
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;

  const filteredBooks = booksData.filter((book) => {
    const matchesSearch =
      !search ||
      book.title.toLowerCase().includes(search) ||
      book.author.toLowerCase().includes(search);

    const matchesGenre = !genre || book.genre.toLowerCase() === genre;

    return matchesSearch && matchesGenre;
  });

  const start = (page - 1) * limit;

  return {
    books: filteredBooks.slice(start, start + limit),
    pagination: {
      page,
      limit,
      total: filteredBooks.length,
      totalPages: Math.ceil(filteredBooks.length / limit),
    },
  };
}

function renderBooksPage() {
  return render(
    <MemoryRouter>
      <Books />
    </MemoryRouter>,
  );
}

describe("Books Page Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockAuthAs("ADMIN");

    vi.mocked(useBookContext).mockReturnValue({
      books: emptyBooks,
    } as ReturnType<typeof useBookContext>);

    vi.mocked(fetchBooks).mockImplementation(async (query) => {
      return mockApiResponse(query);
    });
  });

  test("renders books initially and displays total count", async () => {
    renderBooksPage();

    expect(await screen.findByText("Ramayana")).toBeInTheDocument();
    expect(screen.getByText("Clean Code")).toBeInTheDocument();

    expect(screen.getByText("2 matching books")).toBeInTheDocument();

    expect(fetchBooks).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      search: "",
      genre: "",
    });
  });

  test("filters books by title or author using server-side search", async () => {
    const user = userEvent.setup();

    renderBooksPage();

    await screen.findByText("Ramayana");

    const searchInput = screen.getByPlaceholderText(
      "Search by title or author",
    );

    await user.type(searchInput, "Robert");

    await waitFor(
      () => {
        expect(fetchBooks).toHaveBeenLastCalledWith({
          page: 1,
          limit: 10,
          search: "Robert",
          genre: "",
        });
      },
      { timeout: 2000 },
    );

    expect(await screen.findByText("Clean Code")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText("Ramayana")).not.toBeInTheDocument();
      expect(screen.getByText("1 matching books")).toBeInTheDocument();
    });
  });

  test("filters books by selected genre using the backend API", async () => {
    const user = userEvent.setup();

    renderBooksPage();

    await screen.findByText("Ramayana");

    const genreSelect = screen.getByRole("combobox");

    await user.selectOptions(genreSelect, "Religious");

    await waitFor(() => {
      expect(fetchBooks).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        search: "",
        genre: "Religious",
      });
    });

    expect(await screen.findByText("Ramayana")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText("Clean Code")).not.toBeInTheDocument();
      expect(screen.getByText("1 matching books")).toBeInTheDocument();
    });
  });

  test("hides Add Book action for regular users", async () => {
    mockAuthAs("USER");

    renderBooksPage();

    expect(await screen.findByText("Ramayana")).toBeInTheDocument();

    expect(
      screen.queryByRole("link", { name: /add book/i }),
    ).not.toBeInTheDocument();

    expect(screen.getAllByRole("link", { name: "View" })).toHaveLength(2);
  });
});
