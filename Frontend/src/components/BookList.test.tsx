import { beforeEach, describe, expect, test, vi } from "vitest";

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { BookProvider } from "../context/BookContext";
import { useAuth } from "../context/AuthContext";
import BookList from "./BookList";
import type { Book } from "../types/book";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));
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
const sampleBook: Book = {
  id: "1",
  title: "Ramayana",
  author: "Valmiki",
  isbn: "1234567890",
  publicationDate: "2020-01-01",
  genre: "Religious",
  bookType: "printed",
  size: 500,
};

describe("BookList", () => {
  beforeEach(() => {
    mockAuthAs("ADMIN");
  });
  test("renders books when books are available", () => {
    render(
      <MemoryRouter>
        <BookProvider initialBooks={[sampleBook]}>
          <BookList />
        </BookProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Ramayana")).toBeInTheDocument();
    expect(screen.getByText("Valmiki")).toBeInTheDocument();
    expect(screen.getByText("Religious")).toBeInTheDocument();
    expect(screen.getByText("500 pages")).toBeInTheDocument();
  });

  test("shows empty state when there are no books", () => {
    render(
      <BookProvider>
        <BookList />
      </BookProvider>,
    );

    expect(screen.getByText("No books found")).toBeInTheDocument();

    expect(
      screen.getByText("Add your first book to get started!"),
    ).toBeInTheDocument();
  });

  test("renders filtered books when books prop is provided", () => {
    const filteredBook: Book = {
      ...sampleBook,
      id: "2",
      title: "Mahabharata",
      author: "Vyasa",
    };

    render(
      <MemoryRouter>
        <BookProvider initialBooks={[sampleBook]}>
          <BookList books={[filteredBook]} />
        </BookProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Mahabharata")).toBeInTheDocument();

    expect(screen.queryByText("Ramayana")).not.toBeInTheDocument();
  });
  test("shows read-only empty state for regular users", () => {
    mockAuthAs("USER");

    render(
      <BookProvider>
        <BookList />
      </BookProvider>,
    );

    expect(screen.getByText("No books found")).toBeInTheDocument();

    expect(screen.getByText("No books are available yet.")).toBeInTheDocument();

    expect(
      screen.queryByText("Add your first book to get started!"),
    ).not.toBeInTheDocument();
  });
});
