import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Materials from "./pages/Materials";
import Expenses from "./pages/Expenses";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import MaterialDetails from "./pages/MaterialDetails";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Пренасочваме началната страница към логин екрана */}
          <Route path="/" element={<Navigate to="/auth" replace />} />
          {/* Страница за вход/регистрация */}
          <Route path="/auth" element={<Auth />} />

          {/* Защитени страници – всички ползват общата рамка с навигация */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/materials" element={<Materials />} />
            <Route path="/materials/:id" element={<MaterialDetails />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/expenses" element={<Expenses />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
