import { RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { SessionSync } from '@/components/layout/SessionSync';
import { ConfirmProvider } from '@/components/ui/confirm';
import { router } from '@/routes/router';
import { useTheme } from '@/store/theme';

export default function App() {
  const theme = useTheme((s) => s.theme);
  return (
    <ConfirmProvider>
      <SessionSync />
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors closeButton theme={theme} />
    </ConfirmProvider>
  );
}
