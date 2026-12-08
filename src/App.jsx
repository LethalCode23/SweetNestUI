
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { NavBarComponent } from "./components/layout/Navbar/NavBarComponent";
import { FooterComponent } from "./components/layout/Footer/FooterComponent";
import { ProtectedRoute } from "./guards/ProtectedRoute";
import HomePage from "./pages/HomePage";
import CountriesPage from "./pages/CountriesPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import HotelsPage from "./pages/HotelsPage";
import CitiesPage from "./pages/CitiesPage";
import LoginPage from "./pages/Auth/LoginPage";
import RegisterPage from "./pages/Auth/RegisterPage";
import Dashboard from "./components/layout/Dashboard/Dashboard";
import CategoryPage from "./pages/CategoryPage";
import HotelSearchPage from "./pages/HotelSearchPage";
import UserProfilePage from "./pages/UserProfilePage";
import HotelDetailPage from "./pages/HotelDetailPage";
import FavoritesPage from "./pages/FavoritesPage";
import UsersPage from "./pages/UsersPage";
import ProfilesPage from "../src/components/Profile/ProfilesPage";
import NotFoundPage from "./pages/NotFoundPage/NotFoundPage";
import PermissionsPage from "../src/components/PermissionsPage/PermissionsPage";
import FeaturesPage from "./pages/FeaturesPage";
import HotelTypePage from "./pages/HotelTypePage";
import MyReservationsPage from "./pages/MyReservationsPage";
import IncomingReservationsPage from "./pages/IncomingReservationsPage";
import ReservationConfirmationPage from "./pages/ReservationConfirmationPage";
import { MODULES } from "./constants/modules";

const Layout = () => (
  <>
    <NavBarComponent />
    <main>
      <Outlet />
    </main>
    <FooterComponent />
  </>
);

const router = createBrowserRouter(
  [
    // Rutas públicas con Navbar
    {
      path: "/",
      element: <Layout />,
      errorElement: <NotFoundPage />,
      children: [
        { index: true, element: <HomePage /> },
        { path: "hoteles", element: <HotelSearchPage /> },
        { path: "hoteles/:id", element: <HotelDetailPage /> },
        {
          // Confirmación tras reservar (solo exige sesión; el backend valida que la reserva sea del usuario)
          path: "reservas/:id/confirmacion",
          element: (
            <ProtectedRoute>
              <ReservationConfirmationPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "favoritos",
          element: (
            <ProtectedRoute requiredSubModule={MODULES.FAVORITES}>
              <FavoritesPage />
            </ProtectedRoute>
          ),
        },
      ],
    },

    // Autenticación
    { path: "/login", element: <LoginPage /> },
    { path: "/register", element: <RegisterPage /> },

    // Panel General Unificado
    {
      path: "/dashboard",
      element: (
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      ),
      errorElement: <NotFoundPage />,
      children: [
        {
          path: "hotels",
          element: (
            <ProtectedRoute requiredSubModule="Hoteles">
              <HotelsPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "type-hotels",
          element: (
            <ProtectedRoute requiredSubModule="Hoteles">
              <HotelTypePage />
            </ProtectedRoute>
          ),
        },
        {
          path: "countries",
          element: (
            <ProtectedRoute requiredSubModule="Países">
              <CountriesPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "departments",
          element: (
            <ProtectedRoute requiredSubModule="Departamentos">
              <DepartmentsPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "cities",
          element: (
            <ProtectedRoute requiredSubModule="Ciudades">
              <CitiesPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "categories",
          element: (
            <ProtectedRoute requiredSubModule="Categorías">
              <CategoryPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "features",
          element: (
            <ProtectedRoute requiredSubModule="Características">
              <FeaturesPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "users",
          element: (
            <ProtectedRoute requiredSubModule="Usuarios">
              <UsersPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "userProfile",
          element: (
            <ProtectedRoute>
              <UserProfilePage />
            </ProtectedRoute>
          ),
        },
        {
          path: "favorites",
          element: (
            <ProtectedRoute requiredSubModule={MODULES.FAVORITES}>
              <FavoritesPage inPanel />
            </ProtectedRoute>
          ),
        },
        {
          path: "my-reservations",
          element: (
            <ProtectedRoute requiredSubModule={MODULES.MY_RESERVATIONS}>
              <MyReservationsPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "incoming-reservations",
          element: (
            <ProtectedRoute requiredSubModule={MODULES.INCOMING_RESERVATIONS}>
              <IncomingReservationsPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "profiles",
          element: (
            <ProtectedRoute requiredSubModule="Perfiles">
              <ProfilesPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "profiles/:profileId/permissions",
          element: (
            <ProtectedRoute>
              <PermissionsPage />
            </ProtectedRoute>
          ),
        },
      ],
    },

    // Catch-all: cualquier ruta que no matchee nada de arriba
    { path: "*", element: <NotFoundPage /> }
  ],
  {
    future: { v7_startTransition: true },
  }
);

const App = () => {
  return <RouterProvider router={router} />;
};

export default App;