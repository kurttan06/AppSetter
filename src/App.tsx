import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { Icon, type IconName } from "./icons"
import {
  loadDatabase,
  seed,
  type Appointment,
  type Customer,
  type Database,
  type Staff,
  type Status,
} from "./data"

const today = () => new Date().toISOString().slice(0, 10)
const niceDate = (
  d: string,
  opt: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", opt)
const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
const statusClass = (s: string) => `status status-${s.toLowerCase()}`
const emptyAppointment = (): Appointment => ({
  id: "",
  customer: "",
  email: "",
  phone: "",
  title: "",
  description: "",
  date: today(),
  start: "09:00",
  end: "09:30",
  staff: "",
  type: "Consultation",
  location: "",
  notes: "",
  status: "Pending",
})

type Toast = {
  id: number;
  type: "success" | "error";
  message: string;
};
type Page = "Dashboard" | "Appointments" | "Calendar" | "Customers" | "Staff" | "Availability" | "Notifications" | "Reports" | "Activity Logs" | "Settings"
const nav: { label: Page; icon: IconName; admin?: boolean }[] = [
  { label: "Dashboard", icon: "grid" },
  { label: "Appointments", icon: "calendar" },
  { label: "Calendar", icon: "calendar" },
  { label: "Customers", icon: "users" },
  { label: "Staff", icon: "staff", admin: true },
  { label: "Availability", icon: "clock" },
  { label: "Notifications", icon: "bell" },
  { label: "Reports", icon: "chart", admin: true },
  { label: "Activity Logs", icon: "activity", admin: true },
  { label: "Settings", icon: "settings" },
]

function App() {
  const [db, setDb] = useState<Database>(loadDatabase)
  const [authed, setAuthed] = useState(
    () => localStorage.getItem("appointment-auth") === "true",
  )
  const [role, setRole] =
    useState<"Administrator" | "Staff / Appointment Setter">(
      () => localStorage.getItem("appointment-role") as any || "Administrator",
    )
  const [page, setPage] = useState<Page>("Dashboard")
  const [sidebar, setSidebar] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [profileOpen, setProfileOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  useEffect(
    () => localStorage.setItem("appointment-setter-db-v1", JSON.stringify(db)),
    [db],
  )
  const notify = (message: string, type: "success" | "error" = "success") => {
    const id = Date.now()
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }
  const log = (action: string, description: string) =>
    setDb((d) => ({
      ...d,
      activities: [
        {
          id: `ACT-${Date.now()}`,
          date: new Date().toISOString(),
          user: "Alex Morgan",
          action,
          description,
        },
        ...d.activities,
      ],
    }))
  const logout = () => {
    localStorage.removeItem("appointment-auth")
    setAuthed(false)
    setProfileOpen(false)
    log("User Logout", "Signed out of the system")
  }
  if (!authed)
    return (
      <Auth
        onLogin={(r) => {
          setRole(r)
          localStorage.setItem("appointment-auth", "true")
          localStorage.setItem("appointment-role", r)
          setAuthed(true)
          log("User Login", "Signed in successfully")
        }}
      />
    )
  const unread = db.notifications.filter((n) => !n.read).length
  const changePage = (p: Page) => {
    setPage(p)
    setSidebar(false)
    setNoticeOpen(false)
  }
  const props = { db, setDb, notify, log, go: changePage, role }
  return (
    <div className="app">
      <aside className={`sidebar ${sidebar ? "open" : ""}`}>
        <button className="brand" onClick={() => changePage("Dashboard")}>
          <span className="brandmark">
            <Icon name="calendar" size={21} />
          </span>
          <span>
            Appoint<span>ly</span>
          </span>
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav
            .filter((n) => !n.admin || role === "Administrator")
            .map((n) => (
              <button
                key={n.label}
                className={page === n.label ? "active" : ""}
                onClick={() => changePage(n.label)}
              >
                <Icon name={n.icon} />
                <span>{n.label}</span>
                {n.label === "Notifications" && unread > 0 && <b>{unread}</b>}
              </button>
            ))}
        </nav>
        <div className="sidebar-help">
          <div className="help-icon">
            <Icon name="clock" />
          </div>
          <strong>Need help?</strong>
          <p>Visit our help center for guides and support.</p>
          <button onClick={() => notify("Help center will open in a new tab.")}>
            Visit help center <Icon name="arrow" size={14} />
          </button>
        </div>
        <button
          className="sidebar-user"
          onClick={() => setProfileOpen((v) => !v)}
        >
          <span className="avatar">AM</span>
          <span>
            <strong>Alex Morgan</strong>
            <small>{role}</small>
          </span>
          <Icon name="more" />
        </button>
      </aside>
      {sidebar && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setSidebar(false)}
        />
      )}
      <main>
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Open menu"
            onClick={() => setSidebar(true)}
          >
            <Icon name="menu" />
          </button>
          <div className="top-search">
            <Icon name="search" />
            <input
              aria-label="Global search"
              placeholder="Search appointments, customers..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  localStorage.setItem(
                    "appointment-global-search",
                    e.currentTarget.value,
                  )
                  changePage("Appointments")
                  notify(`Showing results for “${e.currentTarget.value}”`)
                }
              }}
            />
            <span>⌘ K</span>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn"
              title="Theme"
              onClick={() =>
                notify("Theme preference can be changed in Settings")
              }
            >
              <Icon name="sun" />
            </button>
            <div className="popover-wrap">
              <button
                className="icon-btn"
                aria-label="Notifications"
                onClick={() => setNoticeOpen((v) => !v)}
              >
                <Icon name="bell" />
                {unread > 0 && <i>{unread}</i>}
              </button>
              {noticeOpen && (
                <NotificationPopover db={db} setDb={setDb} go={changePage} />
              )}
            </div>
            <button
              className="top-profile"
              onClick={() => setProfileOpen((v) => !v)}
            >
              <span className="avatar">AM</span>
              <span>
                <strong>Alex Morgan</strong>
                <small>{role}</small>
              </span>
              <Icon name="chevron" size={14} />
            </button>
          </div>
          {profileOpen && (
            <div className="profile-menu">
              <button
                onClick={() => {
                  changePage("Settings")
                  setProfileOpen(false)
                }}
              >
                <Icon name="user" /> Profile settings
              </button>
              <button onClick={logout}>
                <Icon name="logout" /> Sign out
              </button>
            </div>
          )}
        </header>
        <div className="content">
          {page === "Dashboard" && <Dashboard {...props} />}
          {page === "Appointments" && <Appointments {...props} />}
          {page === "Calendar" && <CalendarPage {...props} />}
          {page === "Customers" && <Customers {...props} />}
          {page === "Staff" && <StaffPage {...props} />}
          {page === "Availability" && <AvailabilityPage {...props} />}
          {page === "Notifications" && <NotificationsPage {...props} />}
          {page === "Reports" && <Reports {...props} />}
          {page === "Activity Logs" && <ActivityPage {...props} />}
          {page === "Settings" && <SettingsPage {...props} logout={logout} />}
        </div>
      </main>
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>
              <Icon name={t.type === "success" ? "check" : "x"} />
            </span>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  )
}

type CommonProps = {
  db: Database
  setDb: React.Dispatch<React.SetStateAction<Database>>
  notify: (s: string, t?: "success" | "error") => void
  log: (a: string, d: string) => void
  go: (p: Page) => void
  role: string
}

function Header({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

function Dashboard({ db, go }: CommonProps) {
  const a = db.appointments,
    t = today()
  const stats = [
    ["Total appointments", a.length, "calendar", "blue"],
    [
      "Today's appointments",
      a.filter((x) => x.date === t).length,
      "clock",
      "violet",
    ],
    [
      "Upcoming",
      a.filter(
        (x) => x.date > t && !["Cancelled", "Completed"].includes(x.status),
      ).length,
      "arrow",
      "cyan",
    ],
    [
      "Completed",
      a.filter((x) => x.status === "Completed").length,
      "check",
      "green",
    ],
    [
      "Pending",
      a.filter((x) => x.status === "Pending").length,
      "clock",
      "amber",
    ],
    ["Cancelled", a.filter((x) => x.status === "Cancelled").length, "x", "red"],
    ["Total customers", db.customers.length, "users", "indigo"],
    ["Total staff", db.staff.length, "staff", "navy"],
  ] as const
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return d
  })
  const max = Math.max(
    1,
    ...days.map(
      (d) => a.filter((x) => x.date === d.toISOString().slice(0, 10)).length,
    ),
  )
  const upcoming = [...a]
    .filter((x) => x.date >= t && x.status !== "Cancelled")
    .sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start))
    .slice(0, 4)
  const dist = (s: Status) => a.filter((x) => x.status === s).length
  return (
    <>
      <Header
        title="Good morning, Alex"
        description={`Here’s what’s happening with your appointments today, ${niceDate(t, { weekday: "long", month: "long", day: "numeric" })}.`}
        action={
          <button className="btn primary" onClick={() => go("Appointments")}>
            <Icon name="plus" /> New appointment
          </button>
        }
      />
      <div className="stat-grid">
        {stats.map(([label, value, icon, color]) => (
          <button
            className="stat-card"
            key={label}
            onClick={() =>
              go(
                label.includes("customer")
                  ? "Customers"
                  : label.includes("staff")
                    ? "Staff"
                    : "Appointments",
              )
            }
          >
            <span className={`stat-icon ${color}`}>
              <Icon name={icon as IconName} />
            </span>
            <span>
              <small>{label}</small>
              <strong>{value}</strong>
            </span>
            <span className="trend">Live</span>
          </button>
        ))}
      </div>
      <div className="dash-grid">
        <section className="card chart-card">
          <CardTitle
            title="Appointment overview"
            subtitle="Appointments during the last 7 days"
            action={
              <select aria-label="Chart period">
                <option>This week</option>
                <option>This month</option>
              </select>
            }
          />
          <div className="bar-chart">
            {days.map((d) => {
              const count = a.filter(
                (x) => x.date === d.toISOString().slice(0, 10),
              ).length
              return (
                <div className="bar-col" key={d.toString()}>
                  <span className="bar-value">{count}</span>
                  <div
                    style={{ height: `${Math.max(8, (count / max) * 150)}px` }}
                  ></div>
                  <small>
                    {d.toLocaleDateString("en", { weekday: "short" })}
                  </small>
                </div>
              )
            })}
          </div>
        </section>
        <section className="card">
          <CardTitle
            title="Status distribution"
            subtitle={`${a.length} total appointments`}
          />
          <div className="donut-wrap">
            <div
              className="donut"
              style={{
                background: `conic-gradient(#2d6cdf 0 ${(dist("Confirmed") / a.length) * 100}%,#35b27f 0 ${((dist("Confirmed") + dist("Completed")) / a.length) * 100}%,#f2aa3c 0 ${((dist("Confirmed") + dist("Completed") + dist("Pending")) / a.length) * 100}%,#e35d6a 0 100%)`,
              }}
            >
              <span>
                <strong>{a.length}</strong>
                <small>Total</small>
              </span>
            </div>
            <div className="legend">
              {([
                "Confirmed",
                "Completed",
                "Pending",
                "Cancelled",
              ] as Status[]).map((s) => (
                <div key={s}>
                  <i className={`dot ${s.toLowerCase()}`} />
                  <span>{s}</span>
                  <b>{dist(s)}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <div className="dash-grid lower">
        <section className="card">
          <CardTitle
            title="Recent appointments"
            subtitle="Latest appointment activity"
            action={
              <button className="text-btn" onClick={() => go("Appointments")}>
                View all <Icon name="arrow" size={14} />
              </button>
            }
          />
          <AppointmentTable
            appointments={[...a]
              .sort((x, y) => y.id.localeCompare(x.id))
              .slice(0, 5)}
            compact
            onView={() => go("Appointments")}
          />
        </section>
        <section className="card upcoming">
          <CardTitle
            title="Coming up"
            subtitle="Your next appointments"
            action={
              <button className="icon-btn" onClick={() => go("Calendar")}>
                <Icon name="calendar" />
              </button>
            }
          />
          {upcoming.map((x) => (
            <button
              className="upcoming-item"
              key={x.id}
              onClick={() => go("Calendar")}
            >
              <div className="date-block">
                <strong>{new Date(x.date + "T12:00").getDate()}</strong>
                <small>
                  {new Date(x.date + "T12:00").toLocaleDateString("en", {
                    month: "short",
                  })}
                </small>
              </div>
              <div>
                <strong>{x.title}</strong>
                <span>
                  {x.start} · {x.customer}
                </span>
                <small>{x.staff}</small>
              </div>
              <span className={statusClass(x.status)}>{x.status}</span>
            </button>
          ))}
        </section>
      </div>
    </>
  )
}

function CardTitle({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="card-title">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

function Appointments(p: CommonProps) {
  const { db, setDb, notify, log } = p
  const [query, setQuery] = useState(() => {
      const q = localStorage.getItem("appointment-global-search") || ""
      localStorage.removeItem("appointment-global-search")
      return q
    }),
    [status, setStatus] = useState("All"),
    [sort, setSort] = useState("date")
  const [editing, setEditing] = useState<Appointment | null>(null),
    [view, setView] = useState<Appointment | null>(null)
  const filtered = useMemo(
    () =>
      db.appointments
        .filter(
          (x) =>
            (status === "All" || x.status === status) &&
            Object.values(x)
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          sort === "customer"
            ? a.customer.localeCompare(b.customer)
            : sort === "status"
              ? a.status.localeCompare(b.status)
              : (a.date + a.start).localeCompare(b.date + b.start),
        ),
    [db.appointments, query, status, sort],
  )
  const remove = (x: Appointment) => {
    if (confirm(`Delete ${x.id}? This action cannot be undone.`)) {
      setDb((d) => ({
        ...d,
        appointments: d.appointments.filter((a) => a.id !== x.id),
      }))
      log("Appointment Deleted", `${x.id} for ${x.customer}`)
      notify("Appointment deleted")
    }
  }
  return (
    <>
      <Header
        title="Appointments"
        description="Create, manage and track every customer appointment."
        action={
          <button
            className="btn primary"
            onClick={() => setEditing(emptyAppointment())}
          >
            <Icon name="plus" /> New appointment
          </button>
        }
      />
      <div className="toolbar card">
        <label className="searchbox">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer, ID or title..."
          />
        </label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>All</option>
          {[
            "Pending",
            "Confirmed",
            "Completed",
            "Cancelled",
            "Rescheduled",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date">Sort: Date</option>
          <option value="customer">Sort: Customer</option>
          <option value="status">Sort: Status</option>
        </select>
        <button
          className="btn secondary"
          onClick={() => {
            setQuery("")
            setStatus("All")
          }}
        >
          <Icon name="refresh" /> Reset
        </button>
      </div>
      <section className="card table-card">
        <div className="table-summary">
          <strong>{filtered.length} appointments</strong>
          <span>Showing synchronized appointment records</span>
        </div>
        <AppointmentTable
          appointments={filtered}
          onView={setView}
          onEdit={setEditing}
          onDelete={remove}
        />
      </section>
      {editing && (
        <AppointmentModal
          value={editing}
          {...p}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
      {view && (
        <DetailModal
          appointment={view}
          onClose={() => setView(null)}
          onEdit={() => {
            setEditing(view)
            setView(null)
          }}
        />
      )}
    </>
  )
}

function AppointmentTable({
  appointments,
  onView,
  onEdit,
  onDelete,
  compact = false,
}: {
  appointments: Appointment[]
  onView: (x: Appointment) => void
  onEdit?: (x: Appointment) => void
  onDelete?: (x: Appointment) => void
  compact?: boolean
}) {
  if (!appointments.length)
    return (
      <Empty
        icon="calendar"
        title="No appointments found"
        text="Try changing your search or filters."
      />
    )
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Appointment</th>
            <th>Customer</th>
            <th>Date & time</th>
            {!compact && <th>Assigned staff</th>}
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((x) => (
            <tr key={x.id}>
              <td>
                <strong>{x.title}</strong>
                <small>
                  {x.id} · {x.type}
                </small>
              </td>
              <td>
                <div className="person">
                  <span className="mini-avatar">{initials(x.customer)}</span>
                  <div>
                    <strong>{x.customer}</strong>
                    <small>{x.email}</small>
                  </div>
                </div>
              </td>
              <td>
                <strong>
                  {niceDate(x.date, { month: "short", day: "numeric" })}
                </strong>
                <small>
                  {x.start}–{x.end}
                </small>
              </td>
              {!compact && (
                <td>
                  <span>{x.staff}</span>
                </td>
              )}
              <td>
                <span className={statusClass(x.status)}>{x.status}</span>
              </td>
              <td>
                <div className="row-actions">
                  <button title="View" onClick={() => onView(x)}>
                    <Icon name="eye" />
                  </button>
                  {onEdit && (
                    <button title="Edit" onClick={() => onEdit(x)}>
                      <Icon name="edit" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      title="Delete"
                      className="danger"
                      onClick={() => onDelete(x)}
                    >
                      <Icon name="trash" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AppointmentModal({
  value,
  db,
  setDb,
  notify,
  log,
  onClose,
  onSaved,
}: CommonProps & {
  value: Appointment
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState(value),
    [error, setError] = useState("")
  const set = (k: keyof Appointment, v: string) =>
    setForm((f) => ({ ...f, [k]: v }))
  const slots = useMemo(() => {
    const out: string[] = []
    let [h, m] = db.availability.start.split(":").map(Number)
    const [eh, em] = db.availability.end.split(":").map(Number)
    while (h * 60 + m + db.availability.duration <= eh * 60 + em) {
      const s = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
      if (!(s >= db.availability.breakStart && s < db.availability.breakEnd))
        out.push(s)
      m += db.availability.duration
      h += Math.floor(m / 60)
      m %= 60
    }
    return out
  }, [db.availability])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (
      !form.customer ||
      !form.email ||
      !form.title ||
      !form.date ||
      !form.start ||
      !form.end ||
      !form.staff
    ) {
      setError("Please complete all required fields.")
      return
    }
    if (form.date < today()) {
      setError("Appointments cannot be scheduled in the past.")
      return
    }
    if (db.availability.blocked.includes(form.date)) {
      setError("This date is blocked and unavailable for appointments.")
      return
    }
    const weekday = new Date(`${form.date}T12:00:00`).toLocaleDateString(
      "en-US",
      { weekday: "long" },
    )
    if (!db.availability.days.includes(weekday)) {
      setError(`${weekday} is not configured as an available day.`)
      return
    }
    if (form.end <= form.start) {
      setError("End time must be after start time.")
      return
    }
    const clash = db.appointments.some(
      (x) =>
        x.id !== form.id &&
        x.staff === form.staff &&
        x.date === form.date &&
        x.status !== "Cancelled" &&
        form.start < x.end &&
        form.end > x.start,
    )
    if (clash) {
      setError("This staff member already has an appointment during that time.")
      return
    }
    const isNew = !form.id,
      id = form.id || `APT-${Date.now().toString().slice(-6)}`,
      saved = { ...form, id }
    setDb((d) => ({
      ...d,
      appointments: isNew
        ? [saved, ...d.appointments]
        : d.appointments.map((x) => (x.id === id ? saved : x)),
      notifications: [
        {
          id: `NOT-${Date.now()}`,
          title: isNew ? "New appointment" : "Appointment updated",
          text: `${saved.title} with ${saved.customer}`,
          time: "Just now",
          read: false,
          kind: isNew ? "new" : "updated",
        },
        ...d.notifications,
      ],
    }))
    log(
      isNew ? "Appointment Created" : "Appointment Updated",
      `${id} for ${saved.customer}`,
    )
    notify(
      isNew
        ? "Appointment created successfully"
        : "Appointment updated successfully",
    )
    onSaved()
  }
  return (
    <Modal
      title={form.id ? "Edit appointment" : "New appointment"}
      subtitle={form.id || "Schedule a customer appointment"}
      onClose={onClose}
      wide
    >
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Customer name" required>
            <input
              value={form.customer}
              onChange={(e) => {
                set("customer", e.target.value)
                const c = db.customers.find((c) => c.name === e.target.value)
                if (c)
                  setForm((f) => ({ ...f, email: c.email, phone: c.phone }))
              }}
              list="customers"
            />
            <datalist id="customers">
              {db.customers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Email address" required>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>
          <Field label="Contact number">
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </Field>
          <Field label="Appointment title" required>
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </Field>
          <Field label="Date" required>
            <input
              type="date"
              min={today()}
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </Field>
          <Field label="Assigned staff" required>
            <select
              value={form.staff}
              onChange={(e) => set("staff", e.target.value)}
            >
              <option value="">Select staff</option>
              {db.staff
                .filter((s) => s.available || s.name === form.staff)
                .map((s) => (
                  <option key={s.id}>{s.name}</option>
                ))}
            </select>
          </Field>
          <Field label="Start time" required>
            <select
              value={form.start}
              onChange={(e) => {
                set("start", e.target.value)
                const [h, m] = e.target.value.split(":").map(Number)
                const z = h * 60 + m + db.availability.duration
                set(
                  "end",
                  `${String(Math.floor(z / 60)).padStart(2, "0")}:${String(z % 60).padStart(2, "0")}`,
                )
              }}
            >
              {slots.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="End time" required>
            <input
              type="time"
              value={form.end}
              onChange={(e) => set("end", e.target.value)}
            />
          </Field>
          <Field label="Appointment type">
            <select
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
            >
              {[
                "Consultation",
                "Follow-up",
                "Onboarding",
                "Review",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              {[
                "Pending",
                "Confirmed",
                "Completed",
                "Cancelled",
                "Rescheduled",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Location or meeting link" full>
            <input
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Office, phone, or video link"
            />
          </Field>
          <Field label="Description" full>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Additional notes" full>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={2}
            />
          </Field>
        </div>
        {error && (
          <div className="form-error">
            <Icon name="x" />
            {error}
          </div>
        )}
        <ModalActions
          onClose={onClose}
          label={form.id ? "Save changes" : "Create appointment"}
        />
      </form>
    </Modal>
  )
}

function DetailModal({
  appointment: x,
  onClose,
  onEdit,
}: {
  appointment: Appointment
  onClose: () => void
  onEdit: () => void
}) {
  return (
    <Modal title={x.title} subtitle={x.id} onClose={onClose}>
      <div className="detail-hero">
        <span className="big-avatar">{initials(x.customer)}</span>
        <div>
          <h3>{x.customer}</h3>
          <p>
            {x.email} · {x.phone}
          </p>
        </div>
        <span className={statusClass(x.status)}>{x.status}</span>
      </div>
      <div className="detail-grid">
        <Info
          icon="calendar"
          label="Date"
          value={niceDate(x.date, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        />
        <Info icon="clock" label="Time" value={`${x.start}–${x.end}`} />
        <Info icon="staff" label="Assigned to" value={x.staff} />
        <Info
          icon="pin"
          label="Location"
          value={x.location || "Not provided"}
        />
      </div>
      <div className="detail-copy">
        <h4>Description</h4>
        <p>{x.description || "No description provided."}</p>
        <h4>Additional notes</h4>
        <p>{x.notes || "No notes added."}</p>
      </div>
      <div className="modal-actions">
        <button className="btn secondary" onClick={onClose}>
          Close
        </button>
        <button className="btn primary" onClick={onEdit}>
          <Icon name="edit" /> Edit appointment
        </button>
      </div>
    </Modal>
  )
}

function CalendarPage(p: CommonProps) {
  const [cursor, setCursor] = useState(new Date()),
    [view, setView] = useState<"Month" | "Week" | "Day">("Month"),
    [selected, setSelected] = useState<Appointment | null>(null),
    [editing, setEditing] = useState<Appointment | null>(null)
  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1),
    gridStart = new Date(monthStart)
  gridStart.setDate(gridStart.getDate() - gridStart.getDay())
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart)
    d.setDate(d.getDate() + i)
    return d
  })
  const move = (n: number) => {
    const d = new Date(cursor)
    view === "Month"
      ? d.setMonth(d.getMonth() + n)
      : d.setDate(d.getDate() + n * (view === "Week" ? 7 : 1))
    setCursor(d)
  }
  const addOn = (date: string) => setEditing({ ...emptyAppointment(), date })
  const weekStart = new Date(cursor)
  weekStart.setDate(cursor.getDate() - cursor.getDay())
  const shown =
    view === "Day"
      ? [cursor]
      : Array.from({ length: 7 }, (_, i) => {
          const d = new Date(weekStart)
          d.setDate(d.getDate() + i)
          return d
        })
  return (
    <>
      <Header
        title="Calendar"
        description="View and manage your team’s schedule."
        action={
          <button
            className="btn primary"
            onClick={() => setEditing(emptyAppointment())}
          >
            <Icon name="plus" /> New appointment
          </button>
        }
      />
      <section className="card calendar-card">
        <div className="calendar-toolbar">
          <div>
            <button
              className="btn secondary"
              onClick={() => setCursor(new Date())}
            >
              Today
            </button>
            <button className="icon-btn" onClick={() => move(-1)}>
              <Icon name="chevron" className="flip" />
            </button>
            <button className="icon-btn" onClick={() => move(1)}>
              <Icon name="chevron" />
            </button>
            <h2>
              {cursor.toLocaleDateString("en", {
                month: "long",
                year: "numeric",
              })}
            </h2>
          </div>
          <div className="segmented">
            {(["Month", "Week", "Day"] as const).map((x) => (
              <button
                className={view === x ? "active" : ""}
                onClick={() => setView(x)}
                key={x}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        {view === "Month" ? (
          <div className="month-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => (
              <div className="weekday" key={x}>
                {x}
              </div>
            ))}
            {cells.map((d) => {
              const key = d.toISOString().slice(0, 10),
                items = p.db.appointments.filter((x) => x.date === key)
              return (
                <button
                  className={`day-cell ${
                    d.getMonth() !== cursor.getMonth() ? "muted" : ""
                  } ${key === today() ? "today" : ""}`}
                  key={key}
                  onClick={() => addOn(key)}
                >
                  <span>{d.getDate()}</span>
                  {items.slice(0, 3).map((x) => (
                    <div
                      key={x.id}
                      className={`cal-event ${x.status.toLowerCase()}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelected(x)
                      }}
                    >
                      <i />
                      {x.start} {x.customer.split(" ")[0]}
                    </div>
                  ))}
                  {items.length > 3 && <small>+{items.length - 3} more</small>}
                </button>
              )
            })}
          </div>
        ) : (
          <div
            className="schedule-grid"
            style={{ gridTemplateColumns: `80px repeat(${shown.length}, 1fr)` }}
          >
            <div></div>
            {shown.map((d) => (
              <div className="schedule-head" key={d.toString()}>
                <small>
                  {d.toLocaleDateString("en", { weekday: "short" })}
                </small>
                <strong>{d.getDate()}</strong>
              </div>
            ))}
            {Array.from({ length: 9 }, (_, i) => i + 9).map((h) => (
              <div
                className="schedule-row"
                key={h}
                style={{ display: "contents" }}
              >
                <div className="time-label">
                  {String(h).padStart(2, "0")}:00
                </div>
                {shown.map((d) => {
                  const date = d.toISOString().slice(0, 10),
                    items = p.db.appointments.filter(
                      (x) => x.date === date && +x.start.slice(0, 2) === h,
                    )
                  return (
                    <button
                      className="schedule-cell"
                      key={date + h}
                      onClick={() => addOn(date)}
                    >
                      {items.map((x) => (
                        <span
                          className={`schedule-event ${x.status.toLowerCase()}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelected(x)
                          }}
                          key={x.id}
                        >
                          {x.start} {x.title}
                        </span>
                      ))}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </section>
      {selected && (
        <DetailModal
          appointment={selected}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditing(selected)
            setSelected(null)
          }}
        />
      )}
      {editing && (
        <AppointmentModal
          value={editing}
          {...p}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
    </>
  )
}

function Customers(p: CommonProps) {
  const [query, setQuery] = useState(""),
    [edit, setEdit] = useState<Customer | null>(null),
    [view, setView] = useState<Customer | null>(null)
  const list = p.db.customers.filter((x) =>
    Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase()),
  )
  const remove = (x: Customer) => {
    if (confirm(`Delete ${x.name}?`)) {
      p.setDb((d) => ({
        ...d,
        customers: d.customers.filter((c) => c.id !== x.id),
      }))
      p.log("Customer Deleted", x.name)
      p.notify("Customer deleted")
    }
  }
  return (
    <>
      <Header
        title="Customers"
        description="Manage customer information and appointment history."
        action={
          <button
            className="btn primary"
            onClick={() =>
              setEdit({
                id: "",
                name: "",
                email: "",
                phone: "",
                address: "",
                registered: today(),
              })
            }
          >
            <Icon name="plus" /> Add customer
          </button>
        }
      />
      <div className="toolbar card">
        <label className="searchbox">
          <Icon name="search" />
          <input
            placeholder="Search customers..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <span className="toolbar-count">{list.length} customers</span>
      </div>
      <div className="customer-grid">
        {list.map((c) => {
          const aps = p.db.appointments.filter((a) => a.customer === c.name)
          return (
            <article className="card customer-card" key={c.id}>
              <div className="customer-top">
                <span className="big-avatar">{initials(c.name)}</span>
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.id}</p>
                </div>
                <button className="icon-btn" onClick={() => setView(c)}>
                  <Icon name="eye" />
                </button>
              </div>
              <div className="contact-line">
                <Icon name="mail" />
                {c.email}
              </div>
              <div className="contact-line">
                <Icon name="phone" />
                {c.phone}
              </div>
              <div className="customer-metrics">
                <span>
                  <strong>{aps.length}</strong>
                  <small>Appointments</small>
                </span>
                <span>
                  <strong>
                    {aps.filter((a) => a.status === "Completed").length}
                  </strong>
                  <small>Completed</small>
                </span>
              </div>
              <div className="card-actions">
                <button onClick={() => setView(c)}>View history</button>
                <button onClick={() => setEdit(c)}>
                  <Icon name="edit" /> Edit
                </button>
                <button className="danger" onClick={() => remove(c)}>
                  <Icon name="trash" />
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {!list.length && (
        <Empty
          icon="users"
          title="No customers found"
          text="Add a customer or change your search."
        />
      )}
      {edit && (
        <CustomerModal value={edit} {...p} close={() => setEdit(null)} />
      )}
      {view && (
        <Modal
          title={view.name}
          subtitle={`${view.id} · Customer since ${niceDate(view.registered)}`}
          onClose={() => setView(null)}
        >
          <Info icon="mail" label="Email" value={view.email} />
          <Info icon="phone" label="Phone" value={view.phone} />
          <Info icon="pin" label="Address" value={view.address} />
          <h3 className="section-heading">Appointment history</h3>
          <AppointmentTable
            appointments={p.db.appointments.filter(
              (a) => a.customer === view.name,
            )}
            compact
            onView={() => {}}
          />
        </Modal>
      )}
    </>
  )
}

function CustomerModal({
  value,
  db,
  setDb,
  notify,
  log,
  close,
}: CommonProps & { value: Customer; close: () => void }) {
  const [f, setF] = useState(value),
    [error, setError] = useState("")
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!f.name || !f.email || !f.phone) {
      setError("Name, email and phone are required.")
      return
    }
    const isNew = !f.id
    const c = { ...f, id: f.id || `CUS-${Date.now().toString().slice(-5)}` }
    setDb((d) => ({
      ...d,
      customers: isNew
        ? [c, ...d.customers]
        : d.customers.map((x) => (x.id === c.id ? c : x)),
      appointments: isNew
        ? d.appointments
        : d.appointments.map((a) =>
            a.customer === value.name
              ? { ...a, customer: c.name, email: c.email, phone: c.phone }
              : a,
          ),
    }))
    log(isNew ? "Customer Added" : "Customer Updated", c.name)
    notify(isNew ? "Customer added" : "Customer updated")
    close()
  }
  return (
    <Modal title={f.id ? "Edit customer" : "Add customer"} onClose={close}>
      <form onSubmit={save}>
        <div className="form-grid">
          <Field label="Full name" full required>
            <input
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </Field>
          <Field label="Email" required>
            <input
              type="email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
          </Field>
          <Field label="Phone" required>
            <input
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
          </Field>
          <Field label="Address" full>
            <textarea
              value={f.address}
              onChange={(e) => setF({ ...f, address: e.target.value })}
            />
          </Field>
        </div>
        {error && <div className="form-error">{error}</div>}
        <ModalActions onClose={close} label="Save customer" />
      </form>
    </Modal>
  )
}

function StaffPage(p: CommonProps) {
  const [edit, setEdit] = useState<Staff | null>(null)
  const remove = (s: Staff) => {
    if (confirm(`Delete staff member ${s.name}?`)) {
      p.setDb((d) => ({ ...d, staff: d.staff.filter((x) => x.id !== s.id) }))
      p.log("Staff Deleted", s.name)
      p.notify("Staff member deleted")
    }
  }
  return (
    <>
      <Header
        title="Staff"
        description="Manage your team, schedules and performance."
        action={
          <button
            className="btn primary"
            onClick={() =>
              setEdit({
                id: "",
                name: "",
                email: "",
                phone: "",
                role: "Appointment Setter",
                available: true,
              })
            }
          >
            <Icon name="plus" /> Add staff
          </button>
        }
      />
      <div className="staff-grid">
        {p.db.staff.map((s) => {
          const aps = p.db.appointments.filter((a) => a.staff === s.name)
          const completed = aps.filter((a) => a.status === "Completed").length
          return (
            <article className="card staff-card" key={s.id}>
              <div className="staff-banner" />
              <span className="staff-avatar">{initials(s.name)}</span>
              <span
                className={`availability ${s.available ? "available" : "away"}`}
              >
                {s.available ? "Available" : "Unavailable"}
              </span>
              <h3>{s.name}</h3>
              <p>{s.role}</p>
              <div className="staff-contact">
                {s.email}
                <br />
                {s.phone}
              </div>
              <div className="staff-stats">
                <span>
                  <b>{aps.length}</b>
                  <small>Assigned</small>
                </span>
                <span>
                  <b>{completed}</b>
                  <small>Completed</small>
                </span>
                <span>
                  <b>{aps.filter((a) => a.status === "Pending").length}</b>
                  <small>Pending</small>
                </span>
              </div>
              <div className="progress">
                <i
                  style={{
                    width: `${
                      aps.length ? (completed / aps.length) * 100 : 0
                    }%`,
                  }}
                />
              </div>
              <div className="card-actions">
                <button onClick={() => p.go("Calendar")}>
                  <Icon name="calendar" /> Schedule
                </button>
                <button onClick={() => setEdit(s)}>
                  <Icon name="edit" /> Edit
                </button>
                <button className="danger" onClick={() => remove(s)}>
                  <Icon name="trash" />
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {edit && <StaffModal value={edit} {...p} close={() => setEdit(null)} />}
    </>
  )
}

function StaffModal({
  value,
  setDb,
  notify,
  log,
  close,
}: CommonProps & { value: Staff; close: () => void }) {
  const [f, setF] = useState(value),
    [error, setError] = useState("")
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!f.name || !f.email) {
      setError("Name and email are required.")
      return
    }
    const isNew = !f.id,
      s = { ...f, id: f.id || `STF-${Date.now().toString().slice(-4)}` }
    setDb((d) => ({
      ...d,
      staff: isNew
        ? [...d.staff, s]
        : d.staff.map((x) => (x.id === s.id ? s : x)),
      appointments: isNew
        ? d.appointments
        : d.appointments.map((a) =>
            a.staff === value.name ? { ...a, staff: s.name } : a,
          ),
    }))
    log(isNew ? "Staff Added" : "Staff Updated", s.name)
    notify(isNew ? "Staff member added" : "Staff profile updated")
    close()
  }
  return (
    <Modal
      title={f.id ? "Edit staff member" : "Add staff member"}
      onClose={close}
    >
      <form onSubmit={save}>
        <div className="form-grid">
          <Field label="Full name" required>
            <input
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </Field>
          <Field label="Role">
            <select
              value={f.role}
              onChange={(e) => setF({ ...f, role: e.target.value })}
            >
              <option>Appointment Setter</option>
              <option>Senior Setter</option>
              <option>Client Specialist</option>
            </select>
          </Field>
          <Field label="Email" required>
            <input
              type="email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
          </Field>
          <Field label="Phone">
            <input
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
          </Field>
          <Field label="Availability" full>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={f.available}
                onChange={(e) => setF({ ...f, available: e.target.checked })}
              />
              <span /> Available for appointments
            </label>
          </Field>
        </div>
        {error && <div className="form-error">{error}</div>}
        <ModalActions onClose={close} label="Save staff" />
      </form>
    </Modal>
  )
}

function AvailabilityPage({ db, setDb, notify, log }: CommonProps) {
  const [a, setA] = useState(db.availability),
    [block, setBlock] = useState("")
  const save = () => {
    setDb((d) => ({ ...d, availability: a }))
    log("Availability Updated", "Working hours and scheduling rules changed")
    notify("Availability settings saved")
  }
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]
  return (
    <>
      <Header
        title="Availability"
        description="Configure working hours, time slots and unavailable dates."
        action={
          <button className="btn primary" onClick={save}>
            <Icon name="check" /> Save changes
          </button>
        }
      />
      <div className="settings-grid">
        <section className="card settings-section">
          <CardTitle
            title="Available days"
            subtitle="Select the days your team accepts appointments"
          />
          <div className="day-list">
            {days.map((day) => (
              <label key={day}>
                <input
                  type="checkbox"
                  checked={a.days.includes(day)}
                  onChange={(e) =>
                    setA({
                      ...a,
                      days: e.target.checked
                        ? [...a.days, day]
                        : a.days.filter((x) => x !== day),
                    })
                  }
                />
                <span>
                  <Icon name="check" />
                </span>
                {day}
              </label>
            ))}
          </div>
        </section>
        <section className="card settings-section">
          <CardTitle
            title="Working hours"
            subtitle="Set standard operating and break hours"
          />
          <div className="form-grid">
            <Field label="Start time">
              <input
                type="time"
                value={a.start}
                onChange={(e) => setA({ ...a, start: e.target.value })}
              />
            </Field>
            <Field label="End time">
              <input
                type="time"
                value={a.end}
                onChange={(e) => setA({ ...a, end: e.target.value })}
              />
            </Field>
            <Field label="Break starts">
              <input
                type="time"
                value={a.breakStart}
                onChange={(e) => setA({ ...a, breakStart: e.target.value })}
              />
            </Field>
            <Field label="Break ends">
              <input
                type="time"
                value={a.breakEnd}
                onChange={(e) => setA({ ...a, breakEnd: e.target.value })}
              />
            </Field>
            <Field label="Appointment duration" full>
              <select
                value={a.duration}
                onChange={(e) => setA({ ...a, duration: +e.target.value })}
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </Field>
          </div>
        </section>
        <section className="card settings-section full-span">
          <CardTitle
            title="Blocked dates & holidays"
            subtitle="Appointments cannot be created on these dates"
          />
          <div className="block-date">
            <input
              type="date"
              min={today()}
              value={block}
              onChange={(e) => setBlock(e.target.value)}
            />
            <button
              className="btn secondary"
              onClick={() => {
                if (block && !a.blocked.includes(block)) {
                  setA({ ...a, blocked: [...a.blocked, block] })
                  setBlock("")
                }
              }}
            >
              <Icon name="plus" /> Block date
            </button>
          </div>
          <div className="chips">
            {a.blocked.map((d) => (
              <span key={d}>
                {niceDate(d)}
                <button
                  onClick={() =>
                    setA({ ...a, blocked: a.blocked.filter((x) => x !== d) })
                  }
                >
                  <Icon name="x" size={14} />
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

function NotificationsPage({ db, setDb, notify }: CommonProps) {
  const readAll = () => {
    setDb((d) => ({
      ...d,
      notifications: d.notifications.map((n) => ({ ...n, read: true })),
    }))
    notify("All notifications marked as read")
  }
  return (
    <>
      <Header
        title="Notifications"
        description="Stay up to date with appointment activity."
        action={
          <button className="btn secondary" onClick={readAll}>
            <Icon name="check" /> Mark all as read
          </button>
        }
      />
      <section className="card notification-list">
        {db.notifications.length ? (
          db.notifications.map((n) => (
            <div
              className={`notification-row ${!n.read ? "unread" : ""}`}
              key={n.id}
            >
              <span className={`notice-icon ${n.kind}`}>
                <Icon
                  name={
                    n.kind === "completed"
                      ? "check"
                      : n.kind === "rescheduled"
                        ? "refresh"
                        : "bell"
                  }
                />
              </span>
              <div>
                <h3>{n.title}</h3>
                <p>{n.text}</p>
                <small>{n.time}</small>
              </div>
              <div className="notice-actions">
                {!n.read && (
                  <button
                    title="Mark read"
                    onClick={() =>
                      setDb((d) => ({
                        ...d,
                        notifications: d.notifications.map((x) =>
                          x.id === n.id ? { ...x, read: true } : x,
                        ),
                      }))
                    }
                  >
                    <Icon name="check" />
                  </button>
                )}
                <button
                  title="Delete"
                  onClick={() =>
                    setDb((d) => ({
                      ...d,
                      notifications: d.notifications.filter(
                        (x) => x.id !== n.id,
                      ),
                    }))
                  }
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <Empty
            icon="bell"
            title="You’re all caught up"
            text="New activity will appear here."
          />
        )}
      </section>
    </>
  )
}

function Reports({ db, notify }: CommonProps) {
  const [period, setPeriod] = useState("All time"),
    [type, setType] = useState("All statuses")
  const list = db.appointments.filter(
    (x) => type === "All statuses" || x.status === type,
  )
  const exportCsv = () => {
    const rows = [
      ["ID", "Customer", "Title", "Date", "Time", "Staff", "Status"],
      ...list.map((x) => [
        x.id,
        x.customer,
        x.title,
        x.date,
        `${x.start}-${x.end}`,
        x.staff,
        x.status,
      ]),
    ]
    const blob = new Blob(
      [rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n")],
      { type: "text/csv" },
    )
    const u = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = u
    a.download = "appointment-report.csv"
    a.click()
    URL.revokeObjectURL(u)
    notify("CSV report downloaded")
  }
  const counts = ["Completed", "Confirmed", "Pending", "Cancelled"].map(
    (s) => ({ s, n: list.filter((x) => x.status === s).length }),
  )
  const max = Math.max(1, ...counts.map((x) => x.n))
  return (
    <>
      <Header
        title="Reports & analytics"
        description="Monitor appointment trends and team performance."
        action={
          <div className="head-actions">
            <button className="btn secondary" onClick={() => window.print()}>
              <Icon name="download" /> Print / PDF
            </button>
            <button className="btn primary" onClick={exportCsv}>
              <Icon name="download" /> Export CSV
            </button>
          </div>
        }
      />
      <div className="toolbar card">
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option>All time</option>
          <option>Daily</option>
          <option>Weekly</option>
          <option>Monthly</option>
          <option>Yearly</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option>All statuses</option>
          <option>Completed</option>
          <option>Confirmed</option>
          <option>Pending</option>
          <option>Cancelled</option>
        </select>
        <span className="toolbar-count">Report: {period}</span>
      </div>
      <div className="report-stats">
        <div className="card">
          <small>Total appointments</small>
          <strong>{list.length}</strong>
          <span>Selected period</span>
        </div>
        <div className="card">
          <small>Completion rate</small>
          <strong>
            {list.length
              ? Math.round(
                  (list.filter((x) => x.status === "Completed").length /
                    list.length) *
                    100,
                )
              : 0}
            %
          </strong>
          <span>Across all staff</span>
        </div>
        <div className="card">
          <small>Active customers</small>
          <strong>{new Set(list.map((x) => x.customer)).size}</strong>
          <span>Unique customers</span>
        </div>
        <div className="card">
          <small>Cancellation rate</small>
          <strong>
            {list.length
              ? Math.round(
                  (list.filter((x) => x.status === "Cancelled").length /
                    list.length) *
                    100,
                )
              : 0}
            %
          </strong>
          <span>Selected period</span>
        </div>
      </div>
      <div className="dash-grid">
        <section className="card">
          <CardTitle
            title="Appointments by status"
            subtitle="Live from appointment records"
          />
          <div className="horizontal-chart">
            {counts.map((x) => (
              <div key={x.s}>
                <span>{x.s}</span>
                <i>
                  <b style={{ width: `${(x.n / max) * 100}%` }} />
                </i>
                <strong>{x.n}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <CardTitle
            title="Staff performance"
            subtitle="Completed appointment rate"
          />
          <div className="performance-list">
            {db.staff.map((s) => {
              const all = list.filter((x) => x.staff === s.name),
                done = all.filter((x) => x.status === "Completed").length,
                pct = all.length ? Math.round((done / all.length) * 100) : 0
              return (
                <div key={s.id}>
                  <span className="mini-avatar">{initials(s.name)}</span>
                  <div>
                    <strong>{s.name}</strong>
                    <i>
                      <b style={{ width: `${pct}%` }} />
                    </i>
                  </div>
                  <span>
                    {done}/{all.length}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>
      <section className="card table-card">
        <CardTitle title="Report details" subtitle={`${list.length} records`} />
        <AppointmentTable appointments={list} compact onView={() => {}} />
      </section>
    </>
  )
}

function ActivityPage({ db }: CommonProps) {
  const [q, setQ] = useState(""),
    list = db.activities.filter((a) =>
      Object.values(a).join(" ").toLowerCase().includes(q.toLowerCase()),
    )
  return (
    <>
      <Header
        title="Activity logs"
        description="A complete audit trail of system activity."
      />
      <div className="toolbar card">
        <label className="searchbox">
          <Icon name="search" />
          <input
            placeholder="Search activity..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <span className="toolbar-count">{list.length} activities</span>
      </div>
      <section className="card activity-list">
        {list.map((a) => (
          <div className="activity-row" key={a.id}>
            <span className="activity-icon">
              <Icon
                name={
                  a.action.includes("Deleted")
                    ? "trash"
                    : a.action.includes("Login")
                      ? "lock"
                      : a.action.includes("Added")
                        ? "plus"
                        : "edit"
                }
              />
            </span>
            <div>
              <strong>{a.action}</strong>
              <p>{a.description}</p>
              <small>{new Date(a.date).toLocaleString()}</small>
            </div>
            <span className="activity-user">
              <span className="mini-avatar">{initials(a.user)}</span>
              {a.user}
            </span>
          </div>
        ))}
      </section>
    </>
  )
}

function SettingsPage({
  db,
  setDb,
  notify,
  log,
  logout,
}: CommonProps & { logout: () => void }) {
  const [s, setS] = useState(db.settings),
    [name, setName] = useState("Alex Morgan"),
    [pass, setPass] = useState({ old: "", next: "", confirm: "" })
  const save = () => {
    setDb((d) => ({ ...d, settings: s }))
    log("Settings Updated", "System and company preferences changed")
    notify("Settings saved successfully")
  }
  return (
    <>
      <Header
        title="Settings"
        description="Manage company, profile and system preferences."
        action={
          <button className="btn primary" onClick={save}>
            <Icon name="check" /> Save settings
          </button>
        }
      />
      <div className="settings-grid">
        <section className="card settings-section">
          <CardTitle
            title="System & company"
            subtitle="General details shown across the platform"
          />
          <div className="form-grid">
            <Field label="System name" full>
              <input
                value={s.systemName}
                onChange={(e) => setS({ ...s, systemName: e.target.value })}
              />
            </Field>
            <Field label="Company name" full>
              <input
                value={s.company}
                onChange={(e) => setS({ ...s, company: e.target.value })}
              />
            </Field>
            <Field label="Contact email">
              <input
                type="email"
                value={s.email}
                onChange={(e) => setS({ ...s, email: e.target.value })}
              />
            </Field>
            <Field label="Contact phone">
              <input
                value={s.phone}
                onChange={(e) => setS({ ...s, phone: e.target.value })}
              />
            </Field>
            <Field label="Address" full>
              <textarea
                value={s.address}
                onChange={(e) => setS({ ...s, address: e.target.value })}
              />
            </Field>
          </div>
        </section>
        <section className="card settings-section">
          <CardTitle
            title="Profile settings"
            subtitle="Update your personal information"
          />
          <div className="profile-editor">
            <span className="staff-avatar">AM</span>
            <button
              className="btn secondary"
              onClick={() =>
                notify("Profile photo upload is ready for file selection")
              }
            >
              Change photo
            </button>
          </div>
          <Field label="Display name">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Role">
            <input value="Administrator" disabled />
          </Field>
          <button
            className="btn secondary save-inline"
            onClick={() => notify(`Profile updated for ${name}`)}
          >
            Update profile
          </button>
        </section>
        <section className="card settings-section">
          <CardTitle
            title="Notifications & appearance"
            subtitle="Choose how the system keeps you informed"
          />
          <label className="preference">
            <span>
              <strong>Email notifications</strong>
              <small>Appointment updates and reminders</small>
            </span>
            <input
              type="checkbox"
              checked={s.emailNotices}
              onChange={(e) => setS({ ...s, emailNotices: e.target.checked })}
            />
          </label>
          <label className="preference">
            <span>
              <strong>Browser notifications</strong>
              <small>Show real-time activity alerts</small>
            </span>
            <input
              type="checkbox"
              checked={s.browserNotices}
              onChange={(e) => setS({ ...s, browserNotices: e.target.checked })}
            />
          </label>
          <Field label="Theme">
            <select
              value={s.theme}
              onChange={(e) => setS({ ...s, theme: e.target.value })}
            >
              <option>Light</option>
              <option>System</option>
              <option>Dark</option>
            </select>
          </Field>
          <Field label="Appointment policies">
            <textarea
              value={s.policies}
              onChange={(e) => setS({ ...s, policies: e.target.value })}
            />
          </Field>
        </section>
        <section className="card settings-section">
          <CardTitle
            title="Security"
            subtitle="Change your password or end the current session"
          />
          <Field label="Current password">
            <input
              type="password"
              value={pass.old}
              onChange={(e) => setPass({ ...pass, old: e.target.value })}
            />
          </Field>
          <Field label="New password">
            <input
              type="password"
              value={pass.next}
              onChange={(e) => setPass({ ...pass, next: e.target.value })}
            />
          </Field>
          <Field label="Confirm password">
            <input
              type="password"
              value={pass.confirm}
              onChange={(e) => setPass({ ...pass, confirm: e.target.value })}
            />
          </Field>
          <div className="security-actions">
            <button
              className="btn secondary"
              onClick={() => {
                if (pass.next.length < 8 || pass.next !== pass.confirm)
                  return notify(
                    "Passwords must match and contain at least 8 characters",
                    "error",
                  )
                setPass({ old: "", next: "", confirm: "" })
                notify("Password changed successfully")
              }}
            >
              Change password
            </button>
            <button className="btn danger-btn" onClick={logout}>
              <Icon name="logout" /> Sign out
            </button>
          </div>
        </section>
        <section className="card settings-section full-span danger-zone">
          <div>
            <h3>Reset sample data</h3>
            <p>
              Restore all records and preferences to their original sample
              values.
            </p>
          </div>
          <button
            className="btn danger-btn"
            onClick={() => {
              if (confirm("Reset all application data?")) {
                setDb(seed)
                notify("Sample data restored")
              }
            }}
          >
            Reset data
          </button>
        </section>
      </div>
    </>
  )
}

function Auth({
  onLogin,
}: {
  onLogin: (r: "Administrator" | "Staff / Appointment Setter") => void
}) {
  const [screen, setScreen] = useState<"login" | "register" | "forgot">(
      "login",
    ),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget as HTMLFormElement),
      email = String(fd.get("email") || ""),
      password = String(fd.get("password") || "")
    setError("")
    if (!email.includes("@")) return setError("Enter a valid email address.")
    if (screen === "forgot") {
      setSent(true)
      return
    }
    if (password.length < 6)
      return setError("Password must contain at least 6 characters.")
    if (screen === "register") {
      setScreen("login")
      setSent(true)
      return
    }
    onLogin(
      String(fd.get("role")) === "staff"
        ? "Staff / Appointment Setter"
        : "Administrator",
    )
  }
  return (
    <div className="auth">
      <section className="auth-art">
        <div className="auth-brand">
          <span className="brandmark">
            <Icon name="calendar" />
          </span>{" "}
          Appoint<span>ly</span>
        </div>
        <div className="art-content">
          <span className="eyebrow">SMARTER SCHEDULING</span>
          <h1>
            Make every appointment <em>count.</em>
          </h1>
          <p>
            A calm, connected workspace for teams that value every customer
            conversation.
          </p>
          <div className="auth-proof">
            <div className="avatar-stack">
              <span>MC</span>
              <span>DK</span>
              <span>PS</span>
            </div>
            <span>
              <b>2,400+</b> appointments managed this month
            </span>
          </div>
        </div>
        <div className="art-orbit one" />
        <div className="art-orbit two" />
      </section>
      <section className="auth-panel">
        <div className="auth-box">
          <span className="mobile-brand">Appointly</span>
          <h2>
            {screen === "login"
              ? "Welcome back"
              : screen === "register"
                ? "Create your account"
                : "Reset your password"}
          </h2>
          <p>
            {screen === "login"
              ? "Sign in to manage your appointments and team."
              : screen === "register"
                ? "Start organizing customer appointments today."
                : "We’ll send a secure reset link to your email."}
          </p>
          {sent && (
            <div className="auth-success">
              <Icon name="check" />{" "}
              {screen === "forgot"
                ? "Reset link sent. Check your inbox."
                : "Account created. You can now sign in."}
            </div>
          )}
          <form onSubmit={submit}>
            {screen === "register" && (
              <Field label="Full name">
                <input name="name" required placeholder="Alex Morgan" />
              </Field>
            )}
            <Field label="Email address">
              <div className="input-icon">
                <Icon name="mail" />
                <input
                  name="email"
                  type="email"
                  defaultValue="admin@appointly.co"
                  placeholder="you@company.com"
                />
              </div>
            </Field>
            {screen !== "forgot" && (
              <>
                <Field label="Password">
                  <div className="input-icon">
                    <Icon name="lock" />
                    <input
                      name="password"
                      type={show ? "text" : "password"}
                      defaultValue="password"
                    />
                    <button
                      type="button"
                      title="Toggle password visibility"
                      onClick={() => setShow(!show)}
                    >
                      <Icon name="eye" />
                    </button>
                  </div>
                </Field>
                {screen === "login" && (
                  <div className="login-options">
                    <label>
                      <input type="checkbox" /> Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setScreen("forgot")
                        setSent(false)
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
                {screen === "login" && (
                  <Field label="Sign in as">
                    <select name="role">
                      <option value="admin">Administrator</option>
                      <option value="staff">Staff / Appointment Setter</option>
                    </select>
                  </Field>
                )}
              </>
            )}
            {error && (
              <div className="form-error">
                <Icon name="x" />
                {error}
              </div>
            )}
            <button className="btn primary auth-submit">
              {screen === "login"
                ? "Sign in"
                : screen === "register"
                  ? "Create account"
                  : "Send reset link"}{" "}
              <Icon name="arrow" />
            </button>
          </form>
          <div className="auth-switch">
            {screen === "login" ? (
              <>
                New to Appointly?{" "}
                <button
                  onClick={() => {
                    setScreen("register")
                    setSent(false)
                  }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Remembered your password?{" "}
                <button
                  onClick={() => {
                    setScreen("login")
                    setSent(false)
                  }}
                >
                  Back to sign in
                </button>
              </>
            )}
          </div>
          <small className="demo-note">
            Demo access is pre-filled. No real credentials are required.
          </small>
        </div>
      </section>
    </div>
  )
}

function NotificationPopover({
  db,
  setDb,
  go,
}: {
  db: Database
  setDb: CommonProps["setDb"]
  go: (p: Page) => void
}) {
  return (
    <div className="notification-pop">
      <div>
        <strong>Notifications</strong>
        <button
          onClick={() =>
            setDb((d) => ({
              ...d,
              notifications: d.notifications.map((n) => ({ ...n, read: true })),
            }))
          }
        >
          Mark all read
        </button>
      </div>
      {db.notifications.slice(0, 3).map((n) => (
        <button
          key={n.id}
          className={!n.read ? "unread" : ""}
          onClick={() =>
            setDb((d) => ({
              ...d,
              notifications: d.notifications.map((x) =>
                x.id === n.id ? { ...x, read: true } : x,
              ),
            }))
          }
        >
          <span className="notice-icon">
            <Icon name="bell" />
          </span>
          <span>
            <b>{n.title}</b>
            <small>{n.text}</small>
            <em>{n.time}</em>
          </span>
        </button>
      ))}
      <button className="view-all" onClick={() => go("Notifications")}>
        View all notifications
      </button>
    </div>
  )
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`modal ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
function ModalActions({
  onClose,
  label,
}: {
  onClose: () => void
  label: string
}) {
  return (
    <div className="modal-actions">
      <button type="button" className="btn secondary" onClick={onClose}>
        Cancel
      </button>
      <button className="btn primary" type="submit">
        <Icon name="check" />
        {label}
      </button>
    </div>
  )
}
function Field({
  label,
  children,
  required,
  full = false,
}: {
  label: string
  children: ReactNode
  required?: boolean
  full?: boolean
}) {
  return (
    <label className={`field ${full ? "full" : ""}`}>
      <span>
        {label}
        {required && <b>*</b>}
      </span>
      {children}
    </label>
  )
}
function Info({
  icon,
  label,
  value,
}: {
  icon: IconName
  label: string
  value: string
}) {
  return (
    <div className="info">
      <span>
        <Icon name={icon} />
      </span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  )
}
function Empty({
  icon,
  title,
  text,
}: {
  icon: IconName
  title: string
  text: string
}) {
  return (
    <div className="empty">
      <span>
        <Icon name={icon} size={28} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

export default App
