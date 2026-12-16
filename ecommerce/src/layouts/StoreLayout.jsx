import { Outlet } from 'react-router-dom';
import StoreHeader from '../components/StoreHeader';
import StoreFooter from '../components/StoreFooter';
import ToastNotifications from '../components/ToastNotifications';

export default function StoreLayout() {
  return (
    <>
      <StoreHeader />
      <Outlet />
      <StoreFooter />
      <ToastNotifications />
    </>
  );
}
