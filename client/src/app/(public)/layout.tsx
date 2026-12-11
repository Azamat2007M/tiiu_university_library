import Footer from '@/components/public/Footer';
import Navbar from '@/components/public/Navbar';
import HeartbeatTracker from '@/components/public/HeartbeatTracker';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col font-sans">
      <HeartbeatTracker />
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}