import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell, { RequireRole } from './components/AppShell.jsx'
import MarketShell from './components/PublicShell.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import NotFound from './pages/NotFound.jsx'
import Marketplace from './pages/household/Marketplace.jsx'
import HarvestDetail from './pages/household/HarvestDetail.jsx'
import ReservationConfirmed from './pages/household/ReservationConfirmed.jsx'
import Orders from './pages/household/Orders.jsx'
import Planner from './pages/household/Planner.jsx'
import Profile from './pages/household/Profile.jsx'
import FarmerDashboard from './pages/farmer/Dashboard.jsx'
import FarmerReservations from './pages/farmer/Reservations.jsx'
import FarmerListings from './pages/farmer/Listings.jsx'
import ListingForm from './pages/farmer/ListingForm.jsx'
import FarmProfile from './pages/farmer/FarmProfile.jsx'
import AdminOverview from './pages/admin/Overview.jsx'
import AdminFarmers from './pages/admin/Farmers.jsx'
import AdminListings from './pages/admin/Listings.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<MarketShell />}>
        <Route path="/market" element={<Marketplace />} />
        <Route path="/market/:id" element={<HarvestDetail />} />
      </Route>

      <Route element={<RequireRole role="household" />}>
        <Route element={<AppShell />}>
          <Route path="/reserved/:orderId" element={<ReservationConfirmed />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="farmer" />}>
        <Route element={<AppShell />}>
          <Route path="/farmer" element={<FarmerDashboard />} />
          <Route path="/farmer/reservations" element={<FarmerReservations />} />
          <Route path="/farmer/listings" element={<FarmerListings />} />
          <Route path="/farmer/listings/new" element={<ListingForm />} />
          <Route path="/farmer/listings/:id/edit" element={<ListingForm />} />
          <Route path="/farmer/profile" element={<FarmProfile />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="admin" />}>
        <Route element={<AppShell />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/farmers" element={<AdminFarmers />} />
          <Route path="/admin/listings" element={<AdminListings />} />
        </Route>
      </Route>

      <Route path="/home" element={<Navigate to="/market" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
