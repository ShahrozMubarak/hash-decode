import '@/app/owner.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Octo workspace | Hash Decode',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-root-wrapper" style={{ background: '#eef1f3', minHeight: '100svh' }}>
      {children}
    </div>
  );
}
