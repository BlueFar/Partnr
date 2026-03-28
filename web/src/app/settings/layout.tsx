import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import AppLayout from '@/components/layouts/AppLayout';

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AppLayout title="Settings">
        {children}
      </AppLayout>
    </ProtectedRoute>
  );
}