
import { NavLink } from 'react-router-dom'
import './AdminSidebar.css'

const menuItems = [
  { name: 'Overview', path: '/admin', icon: '◫' },
  { name: 'Products', path: '/admin/products', icon: '□' },
  { name: 'Categories', path: '/admin/categories', icon: '▦' },
  { name: 'Orders', path: '/admin/orders', icon: '▤' },
  { name: 'Inventory', path: '/admin/inventory', icon: '▧' },
]

export default function AdminSidebar({ onLogout, onNavigate }) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <h2>VAYRA</h2>
        <span>WEARS ADMIN</span>
      </div>

      <p className="sidebar-label">STORE MANAGEMENT</p>

      <nav>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <span>{item.icon}</span>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button
          onClick={() => {
            onNavigate?.()
            onLogout()
          }}
        >
          Sign Out
        </button>
      </div>
    </aside>
  )
}
