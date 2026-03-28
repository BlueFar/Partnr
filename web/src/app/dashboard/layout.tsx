import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import AppLayout from '@/components/layouts/AppLayout';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AppLayout title="Dashboard">
        {children}
      </AppLayout>
    </ProtectedRoute>
  );
}