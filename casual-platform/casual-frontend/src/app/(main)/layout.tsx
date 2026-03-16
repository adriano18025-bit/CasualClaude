import Navbar from '@/components/layout/Navbar'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {/* Desktop: top padding for fixed navbar | Mobile: bottom padding for bottom nav */}
      <main className="md:pt-16 pb-20 md:pb-6 min-h-dvh">
        {children}
      </main>
    </>
  )
}
