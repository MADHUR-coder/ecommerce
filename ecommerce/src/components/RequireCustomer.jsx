import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getApiErrorMessage, useGetMeQuery } from '../services/api';

export default function RequireCustomer() {
  const location = useLocation();
  const { data, isLoading, error, refetch } = useGetMeQuery();

  if (isLoading) return <main className="container empty-state">Checking your account…</main>;
  if (error && error.status !== 401) {
    return <main className="container error-state" role="alert"><p>{getApiErrorMessage(error)}</p><button className="btn btn-primary" type="button" onClick={refetch}>Try again</button></main>;
  }
  if (!data?.user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (data.user.role !== 'customer') {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
