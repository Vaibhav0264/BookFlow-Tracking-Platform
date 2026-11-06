-- Check current database
SELECT current_database();

-- Check all tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';

-- Check all users
SELECT * FROM users;

-- Check all books
SELECT * FROM books;

-- Count total books
SELECT COUNT(*) FROM books;

-- Find books by genre
SELECT *
FROM books
WHERE genre = 'Technology';
npm run db:migrate -- --name init