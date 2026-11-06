/* eslint-disable react-refresh/only-export-components */

import { createBrowserRouter } from "react-router-dom";
import { lazy } from "react";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Books = lazy(() => import("./pages/Books"));
const BookDetails = lazy(() => import("./pages/BookDetails"));
const AddBook = lazy(() => import("./pages/AddBook"));
const EditBook = lazy(() => import("./pages/EditBook"));
const NotFound = lazy(() => import("./pages/NotFound"));

const router = createBrowserRouter(
  [
    // Public routes
    {
      path: "/login",
      element: <Login />,
    },
    {
      path: "/register",
      element: <Register />,
    },
    {
      path: "/auth/callback",
      element: <AuthCallback />,
    },

    // Authenticated application routes
    {
      path: "/",
      element: (
        <ProtectedRoute>
          <MainLayout />
        </ProtectedRoute>
      ),

      children: [
        {
          index: true,
          element: <Dashboard />,
        },

        // USER and ADMIN can view books
        {
          path: "books",
          element: <Books />,
        },
        {
          path: "books/:id",
          element: <BookDetails />,
        },

        // ADMIN only
        {
          path: "books/add",
          element: (
            <AdminRoute>
              <AddBook />
            </AdminRoute>
          ),
        },
        {
          path: "books/edit/:id",
          element: (
            <AdminRoute>
              <EditBook />
            </AdminRoute>
          ),
        },
      ],
    },

    // Not found
    {
      path: "*",
      element: <NotFound />,
    },
  ],
  {
    basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
  },
);

export default router;
