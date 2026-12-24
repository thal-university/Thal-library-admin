'use client'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar, { NAVIGATION, isActive } from '@/components/Sidebar'
import Header from '@/components/Header'

export default function DashboardLayout({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [user, setUser] = useState({ name: 'Admin' })
  const current = NAVIGATION.find((item) => isActive(pathname, item.href))

  useEffect(() => {
    // Show the cached name instantly, then replace it with the live record from the database
    try {
      const saved = JSON.parse(localStorage.getItem('library_user') || 'null')
      if (saved) setUser({ name: saved.name || saved.username || 'Admin', username: saved.username })
    } catch {}

    let cancelled = false

    async function loadUser() {
      try {
        const response = await fetch('/api/account', { cache: 'no-store' })

        if (response.status === 401 || response.status === 404) {
          localStorage.removeItem('library_user')
          router.push('/')
          return
        }

        if (!response.ok) return

        const { user: dbUser } = await response.json()
        if (cancelled || !dbUser) return

        setUser({ name: dbUser.name || dbUser.username || 'Admin', username: dbUser.username })
        localStorage.setItem('library_user', JSON.stringify(dbUser))
      } catch (error) {
        console.error('Failed to load signed-in user:', error)
      }
    }

    loadUser()
    // Settings page fires this after changing the account, so the header/sidebar refresh
    window.addEventListener('library-user-updated', loadUser)
    return () => {
      cancelled = true
      window.removeEventListener('library-user-updated', loadUser)
    }
  }, [router])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (error) {
      console.error('Logout request failed:', error)
    }
    localStorage.removeItem('library_user')
    router.push('/')
  }

  return (
    <div className="flex h-screen gap-3 p-2.5 xl:p-3">
      <aside data-print-hide className="hidden h-full w-[216px] shrink-0 lg:block">
        <Sidebar pathname={pathname} user={user} onLogout={handleLogout} />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            className="absolute inset-0 bg-navy-900/30 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          />
          <div className="rise absolute inset-y-3 left-3 w-[260px] max-w-[calc(100vw-1.5rem)]">
            <Sidebar pathname={pathname} user={user} onLogout={handleLogout} onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={current?.name ?? 'Library'} user={user} onMenu={() => setDrawerOpen(true)} onLogout={handleLogout} />
        {/* Pages fill this column and manage their own inner scrolling */}
        <main className="flex min-h-0 flex-1 flex-col pt-3">{children}</main>
      </div>
    </div>
  )
}
