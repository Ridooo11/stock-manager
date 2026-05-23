import Sidebar from './Sidebar'
import Topbar from './Topbar'
import MLBanner from './MLBanner'

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <Topbar />
        <MLBanner />
        <div className="content">{children}</div>
      </div>
    </div>
  )
}
