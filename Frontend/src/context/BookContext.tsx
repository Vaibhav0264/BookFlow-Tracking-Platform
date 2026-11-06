/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

import type { Book } from "../types/book";

import {
  createBook as createBookApi,
  fetchBooks,
  removeBook as removeBookApi,
  updateBook as updateBookApi,
} from "../api/bookApi";

interface BookContextProps {
  books: Book[];
  isLoading: boolean;
  error: string | null;

  refreshBooks: () => Promise<void>;
  clearError: () => void;

  addBook: (book: Book) => Promise<Book>;
  deleteBook: (id: string) => Promise<void>;
  updateBook: (id: string, updatedBook: Book) => Promise<Book>;
}

const BookContext = createContext<BookContextProps | undefined>(undefined);

interface BookProviderProps {
  children: ReactNode;
  initialBooks?: Book[];
  enabled?: boolean;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong while processing the book request.";
}

export function BookProvider({
  children,
  initialBooks,
  enabled = true,
}: BookProviderProps) {
  // Supplying initialBooks activates local mode for unit tests.
  const isLocalMode = initialBooks !== undefined;

  const [books, setBooks] = useState<Book[]>(initialBooks ?? []);
  const [isLoading, setIsLoading] = useState(!isLocalMode && enabled);
  const [error, setError] = useState<string | null>(null);

  // Load books from PostgreSQL.
  const refreshBooks = useCallback(async (): Promise<void> => {
    if (isLocalMode) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchBooks({
        page: 1,
        limit: 100,
      });

      setBooks(result.books);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isLocalMode]);

  // Fetch books when the authenticated application mounts.
  useEffect(() => {
    if (isLocalMode || !enabled) {
      return;
    }

    let cancelled = false;

    const loadInitialBooks = async () => {
      try {
        const result = await fetchBooks({
          page: 1,
          limit: 100,
        });

        if (!cancelled) {
          setBooks(result.books);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadInitialBooks();

    return () => {
      cancelled = true;
    };
  }, [isLocalMode, enabled]);

  // Add a book.
  const addBook = async (book: Book): Promise<Book> => {
    setError(null);

    if (isLocalMode) {
      setBooks((previous) => [...previous, book]);
      return book;
    }

    try {
      const createdBook = await createBookApi(book);

      setBooks((previous) => [...previous, createdBook]);

      return createdBook;
    } catch (err) {
      setError(getErrorMessage(err));
      throw err;
    }
  };

  // Update a book.
  const updateBook = async (id: string, updatedBook: Book): Promise<Book> => {
    setError(null);

    if (isLocalMode) {
      setBooks((previous) =>
        previous.map((book) => (book.id === id ? updatedBook : book)),
      );

      return updatedBook;
    }

    try {
      const savedBook = await updateBookApi(id, updatedBook);

      setBooks((previous) =>
        previous.map((book) => (book.id === id ? savedBook : book)),
      );

      return savedBook;
    } catch (err) {
      setError(getErrorMessage(err));
      throw err;
    }
  };

  // Delete a book.
  const deleteBook = async (id: string): Promise<void> => {
    setError(null);

    if (isLocalMode) {
      setBooks((previous) => previous.filter((book) => book.id !== id));

      return;
    }

    try {
      await removeBookApi(id);

      setBooks((previous) => previous.filter((book) => book.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
      throw err;
    }
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <BookContext.Provider
      value={{
        books,
        isLoading,
        error,
        refreshBooks,
        clearError,
        addBook,
        updateBook,
        deleteBook,
      }}
    >
      {children}
    </BookContext.Provider>
  );
}

export function useBookContext(): BookContextProps {
  const context = useContext(BookContext);

  if (!context) {
    throw new Error("useBookContext must be used inside BookProvider");
  }

  return context;
}
