export type Status = "Pending" | "Confirmed" | "Completed" | "Cancelled" | "Rescheduled"
export type Appointment = {
  id: string
  customer: string
  email: string
  phone: string
  title: string
  description: string
  date: string
  start: string
  end: string
  staff: string
  type: string
  location: string
  notes: string
  status: Status
}
export type Customer = {
  id: string
  name: string
  email: string
  phone: string
  address: string
  registered: string
}
export type Staff = {
  id: string
  name: string
  email: string
  phone: string
  role: string
  available: boolean
}
export type Notice = {
  id: string
  title: string
  text: string
  time: string
  read: boolean
  kind: string
}
export type Activity = {
  id: string
  date: string
  user: string
  action: string
  description: string
}
export type Availability = {
  days: string[]
  start: string
  end: string
  breakStart: string
  breakEnd: string
  duration: number
  blocked: string[]
}
export type Settings = {
  systemName: string
  company: string
  email: string
  phone: string
  address: string
  policies: string
  emailNotices: boolean
  browserNotices: boolean
  theme: string
}
export type Database = {
  appointments: Appointment[]
  customers: Customer[]
  staff: Staff[]
  notifications: Notice[]
  activities: Activity[]
  availability: Availability
  settings: Settings
}

const iso = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

const customers: Customer[] = [
  [
    "CUS-1001",
    "Olivia Martin",
    "olivia.martin@example.com",
    "+1 (415) 555-0142",
    "85 Market Street, San Francisco, CA",
  ],
  [
    "CUS-1002",
    "Ethan Walker",
    "ethan.walker@example.com",
    "+1 (212) 555-0188",
    "220 Lexington Ave, New York, NY",
  ],
  [
    "CUS-1003",
    "Sophia Nguyen",
    "sophia.nguyen@example.com",
    "+1 (206) 555-0171",
    "42 Pine Street, Seattle, WA",
  ],
  [
    "CUS-1004",
    "Liam Carter",
    "liam.carter@example.com",
    "+1 (312) 555-0109",
    "19 West Adams, Chicago, IL",
  ],
  [
    "CUS-1005",
    "Ava Thompson",
    "ava.thompson@example.com",
    "+1 (617) 555-0136",
    "71 Beacon Street, Boston, MA",
  ],
  [
    "CUS-1006",
    "Noah Williams",
    "noah.williams@example.com",
    "+1 (512) 555-0194",
    "308 Congress Ave, Austin, TX",
  ],
  [
    "CUS-1007",
    "Mia Rodriguez",
    "mia.rodriguez@example.com",
    "+1 (305) 555-0163",
    "144 Ocean Drive, Miami, FL",
  ],
  [
    "CUS-1008",
    "James Anderson",
    "james.anderson@example.com",
    "+1 (503) 555-0117",
    "63 Pearl District, Portland, OR",
  ],
].map(([id, name, email, phone, address], i) => ({
  id,
  name,
  email,
  phone,
  address,
  registered: iso(-80 + i * 8),
}))

const staff: Staff[] = [
  {
    id: "STF-101",
    name: "Maya Collins",
    email: "maya@appointly.co",
    phone: "+1 415 555 0101",
    role: "Senior Setter",
    available: true,
  },
  {
    id: "STF-102",
    name: "Daniel Kim",
    email: "daniel@appointly.co",
    phone: "+1 415 555 0102",
    role: "Appointment Setter",
    available: true,
  },
  {
    id: "STF-103",
    name: "Priya Shah",
    email: "priya@appointly.co",
    phone: "+1 415 555 0103",
    role: "Client Specialist",
    available: true,
  },
  {
    id: "STF-104",
    name: "Marcus Reed",
    email: "marcus@appointly.co",
    phone: "+1 415 555 0104",
    role: "Appointment Setter",
    available: false,
  },
]

const specs: [number, string, string, string, string, string, Status, string][] =
  [
    [
      0,
      "Olivia Martin",
      "Discovery consultation",
      "09:00",
      "09:30",
      "Maya Collins",
      "Confirmed",
      "Video call",
    ],
    [
      0,
      "Ethan Walker",
      "Product onboarding",
      "10:30",
      "11:00",
      "Daniel Kim",
      "Pending",
      "Meeting room A",
    ],
    [
      1,
      "Sophia Nguyen",
      "Strategy review",
      "13:00",
      "14:00",
      "Priya Shah",
      "Confirmed",
      "Video call",
    ],
    [
      2,
      "Liam Carter",
      "Account consultation",
      "11:00",
      "11:30",
      "Maya Collins",
      "Rescheduled",
      "Phone call",
    ],
    [
      3,
      "Ava Thompson",
      "Quarterly check-in",
      "15:30",
      "16:00",
      "Daniel Kim",
      "Pending",
      "Video call",
    ],
    [
      5,
      "Noah Williams",
      "Implementation kickoff",
      "09:30",
      "10:30",
      "Priya Shah",
      "Confirmed",
      "Meeting room B",
    ],
    [
      7,
      "Mia Rodriguez",
      "Service consultation",
      "14:00",
      "14:30",
      "Maya Collins",
      "Pending",
      "Phone call",
    ],
    [
      -1,
      "James Anderson",
      "Follow-up meeting",
      "10:00",
      "10:30",
      "Daniel Kim",
      "Completed",
      "Video call",
    ],
    [
      -3,
      "Olivia Martin",
      "Requirements review",
      "16:00",
      "16:30",
      "Priya Shah",
      "Completed",
      "Meeting room A",
    ],
    [
      10,
      "Ethan Walker",
      "Success planning",
      "11:30",
      "12:00",
      "Maya Collins",
      "Cancelled",
      "Video call",
    ],
  ]

const appointments: Appointment[] = specs.map((s, i) => {
  const c = customers.find((x) => x.name === s[1])!
  return {
    id: `APT-${String(2401 + i).padStart(4, "0")}`,
    customer: s[1],
    email: c.email,
    phone: c.phone,
    title: s[2],
    description: "Customer appointment and consultation session.",
    date: iso(s[0]),
    start: s[3],
    end: s[4],
    staff: s[5],
    status: s[6],
    type:
      i % 3 === 0 ? "Consultation" : i % 3 === 1 ? "Follow-up" : "Onboarding",
    location: s[7],
    notes:
      i % 2
        ? "Send a reminder 30 minutes before."
        : "Prepare customer account notes.",
  }
})

export const seed: Database = {
  appointments,
  customers,
  staff,
  notifications: [
    {
      id: "NOT-1",
      title: "Appointment confirmed",
      text: "Olivia Martin confirmed today’s discovery consultation.",
      time: "8 minutes ago",
      read: false,
      kind: "confirmed",
    },
    {
      id: "NOT-2",
      title: "New appointment",
      text: "A strategy review was booked with Sophia Nguyen.",
      time: "42 minutes ago",
      read: false,
      kind: "new",
    },
    {
      id: "NOT-3",
      title: "Schedule updated",
      text: "Liam Carter’s appointment was rescheduled.",
      time: "2 hours ago",
      read: false,
      kind: "rescheduled",
    },
    {
      id: "NOT-4",
      title: "Appointment completed",
      text: "James Anderson’s follow-up was marked complete.",
      time: "Yesterday",
      read: true,
      kind: "completed",
    },
  ],
  activities: [
    {
      id: "ACT-1",
      date: new Date().toISOString(),
      user: "Alex Morgan",
      action: "User Login",
      description: "Signed in from a recognized device",
    },
    {
      id: "ACT-2",
      date: new Date(Date.now() - 28 * 60000).toISOString(),
      user: "Maya Collins",
      action: "Appointment Confirmed",
      description: "Confirmed Olivia Martin’s discovery consultation",
    },
    {
      id: "ACT-3",
      date: new Date(Date.now() - 95 * 60000).toISOString(),
      user: "Daniel Kim",
      action: "Appointment Updated",
      description: "Updated meeting details for Ethan Walker",
    },
    {
      id: "ACT-4",
      date: new Date(Date.now() - 86400000).toISOString(),
      user: "Priya Shah",
      action: "Customer Added",
      description: "Added Noah Williams to customer records",
    },
    {
      id: "ACT-5",
      date: new Date(Date.now() - 172800000).toISOString(),
      user: "Alex Morgan",
      action: "Staff Added",
      description: "Added Marcus Reed as Appointment Setter",
    },
  ],
  availability: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    start: "09:00",
    end: "17:00",
    breakStart: "12:00",
    breakEnd: "13:00",
    duration: 30,
    blocked: [iso(14)],
  },
  settings: {
    systemName: "Appointment Setter",
    company: "Northstar Client Services",
    email: "hello@northstar.co",
    phone: "+1 415 555 0199",
    address: "100 Mission Street, San Francisco, CA",
    policies:
      "Please provide at least 24 hours notice for cancellations or rescheduling.",
    emailNotices: true,
    browserNotices: true,
    theme: "Light",
  },
}

export const loadDatabase = (): Database => {
  try {
    const raw = localStorage.getItem("appointment-setter-db-v1")
    return raw ? JSON.parse(raw) : seed
  } catch {
    return seed
  }
}
