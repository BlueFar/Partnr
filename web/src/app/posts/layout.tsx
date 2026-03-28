import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import AppLayout from '@/components/layouts/AppLayout';

export default function PostsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AppLayout title="Posts">
        {children}
      </AppLayout>
    </ProtectedRoute>
  );
}