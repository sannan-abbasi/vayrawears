
import './AdminDashboard.css'

const stats = [
  { title: 'Total Products', value: '0', note: 'Products in your store' },
  { title: 'Total Orders', value: '0', note: 'All customer orders' },
  { title: 'Revenue', value: 'Rs. 0', note: 'Total sales' },
  { title: 'Low Stock', value: '0', note: 'Products needing attention' },
]

export default function AdminDashboard() {
  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">STORE OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Welcome to your VAYRA WEARS store management.</p>
        </div>

        <span className="store-status">Store Management</span>
      </header>

      <section className="dashboard-stats">
        {stats.map((stat) => (
          <div className="stat-card" key={stat.title}>
            <span>{stat.title}</span>
            <h2>{stat.value}</h2>
            <p>{stat.note}</p>
          </div>
        ))}
      </section>

      <section className="dashboard-content">
        <div className="dashboard-panel">
          <h3>Recent Orders</h3>
          <p>Your recent customer orders will appear here.</p>
        </div>

        <div className="dashboard-panel">
          <h3>Store Activity</h3>
          <p>Your store activity will appear here.</p>
        </div>
      </section>
    </div>
  )
}
