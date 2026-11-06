import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useBookContext } from "../context/BookContext";
import { useAuth } from "../context/AuthContext";
import { fetchBooks } from "../api/bookApi";
import type { Book } from "../types/book";
import BookList from "../components/BookList";
import SearchBar from "../components/SearchBar";
import GenreFilter from "../components/GenreFilter";

const PAGE_SIZE = 10;

const Books = () => {
  const { user } = useAuth();
  const { books: contextBooks } = useBookContext();
  const isAdmin = user?.role === "ADMIN";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;

    fetchBooks({
      page,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      genre: selectedGenre,
    })
      .then((result) => {
        if (!active) return;
        setBooks(result.books);
        setTotal(result.pagination.total);
        setTotalPages(result.pagination.totalPages);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load books.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, debouncedSearch, selectedGenre, contextBooks, refreshKey]);

  const handleSearchChange = (value: string) => {
    setLoading(true);
    setSearchQuery(value);
    setPage(1);
  };

  const handleGenreChange = (value: string) => {
    setLoading(true);
    setSelectedGenre(value);
    setPage(1);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Books</h1>
          <p className="text-slate-500 text-sm mt-1">{total} matching books</p>
        </div>

        {isAdmin && (
          <Link
            to="/books/add"
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-4 py-2 text-sm transition-colors text-center"
          >
            + Add Book
          </Link>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1">
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
          />
        </div>

        <GenreFilter
          selectedGenre={selectedGenre}
          onGenreChange={handleGenreChange}
        />
      </div>

      {loading ? (
        <p role="status" className="text-slate-500 py-8">
          Loading books...
        </p>
      ) : error ? (
        <div role="alert" className="text-red-600 py-8">
          {error}
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshKey((previous) => previous + 1);
            }}
            className="ml-3 underline font-medium"
          >
            Retry
          </button>
        </div>
      ) : (
        <BookList books={books} />
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 gap-4">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => {
              setLoading(true);
              setPage((current) => current - 1);
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm text-slate-600">
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage((current) => current + 1);
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Books;
