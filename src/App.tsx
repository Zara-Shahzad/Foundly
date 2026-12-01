import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  loginUser,
  registerUser,
  getCurrentUser,
  getMyReports,
  createReport,
  deleteReport,
  updateProfile,
  scanItemImage,
  rescanLostReport,
} from "./api";
type Page = "dashboard" | "lost" | "found" | "matches" | "reports" | "notifications" | "profile";
type ItemType = "lost" | "found";
type ReportStatus =
  | "Submitted"
  | "Searching"
  | "Potential Match"
  | "Under Verification"
  | "Recovered"
  | "Closed";

type Report = {
  id: string;
  type: ItemType;
  name: string;
  category: string;
  color: string;
  brand: string;
  date: string;
  location: string;
  description: string;
  contact: string;
  status: ReportStatus;
  image?: string;
};

type Notification = {
  id: number;
  title: string;
  text: string;
  time: string;
  read: boolean;
  kind: "match" | "verify" | "system";
};

const iconPaths: Record<string, ReactNode> = {
  logo: (
    <>
      <path d="M12 3 4.5 6v5.2c0 4.7 3.2 8.8 7.5 9.8 4.3-1 7.5-5.1 7.5-9.8V6L12 3Z" />
      <path d="m8.7 12.1 2.1 2.1 4.5-4.6" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v11h14V9" />
      <path d="M9 20v-7h6v7" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
      <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h6" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.7-4.2 3.4-6 8-6s7.3 1.8 8 6" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H4v16h6" />
      <path d="M14 8l4 4-4 4M7 12h11" />
    </>
  ),
  arrow: (
    <>
      <path d="m9 18 6-6-6-6" />
    </>
  ),
  back: (
    <>
      <path d="m15 18-6-6 6-6" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  chevron: <path d="m7 10 5 5 5-5" />,
  phone: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2" />
      <path d="M10 5h4M11 18.5h2" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9h4M7 13h7M17 9h.01" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H18v16H6a2 2 0 0 1-2-2V6.5Z" />
      <path d="M4 8h14M14 12h7v5h-7a2.5 2.5 0 0 1 0-5Z" />
    </>
  ),
  book: (
    <>
      <path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Z" />
      <path d="M7 16h12M8 8h7" />
    </>
  ),
  earbuds: (
    <>
      <path d="M8 13V7a3 3 0 0 0-6 0v2a3 3 0 0 0 6 0" />
      <path d="M16 13V7a3 3 0 0 1 6 0v2a3 3 0 0 1-6 0" />
      <path d="M5 12v8M19 12v8" />
    </>
  ),
  bottle: (
    <>
      <path d="M9 3h6v4l2 3v10H7V10l2-3V3Z" />
      <path d="M9 7h6M7 12h10" />
    </>
  ),
  charger: (
    <>
      <path d="M8 3v5M16 3v5M6 8h12v3a6 6 0 0 1-6 6v4" />
      <path d="M9 21h6" />
    </>
  ),
  bag: (
    <>
      <path d="M4 8h16l-1 13H5L4 8Z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18" />
    </>
  ),
  edit: (
    <>
      <path d="m14 5 5 5L9 20H4v-5L14 5Z" />
      <path d="m12 7 5 5" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 3h6l1 4H8l1-4ZM7 7l1 14h8l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7h4l2-3h4l2 3h4v13H4V7Z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6l-7-3Z" />
      <path d="m9 12 2 2 4-5" />
    </>
  ),
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6l4 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
};

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name] || iconPaths.info}
    </svg>
  );
}

const samples: Report[] = [
  {
    id: "LF-2401",
    type: "lost",
    name: "Samsung Galaxy S24",
    category: "Electronics",
    color: "Black",
    brand: "Samsung",
    date: "2025-05-19",
    location: "North Library, 2nd floor",
    description: "Black phone with a clear case and a small blue sticker near the camera.",
    contact: "maya.chen@university.edu",
    status: "Potential Match",
  },
  {
    id: "LF-2396",
    type: "lost",
    name: "Student ID Card",
    category: "Cards & IDs",
    color: "Blue",
    brand: "University",
    date: "2025-05-17",
    location: "Student Center",
    description: "Student ID for Maya Chen in a transparent card sleeve.",
    contact: "maya.chen@university.edu",
    status: "Searching",
  },
  {
    id: "LF-2382",
    type: "lost",
    name: "Leather Wallet",
    category: "Accessories",
    color: "Brown",
    brand: "Fossil",
    date: "2025-05-12",
    location: "Cedar Dining Hall",
    description: "Slim brown leather wallet with a gold snap and initials M.C.",
    contact: "maya.chen@university.edu",
    status: "Under Verification",
  },
  {
    id: "LF-2351",
    type: "lost",
    name: "Chemistry Notebook",
    category: "Books & Notes",
    color: "Green",
    brand: "Moleskine",
    date: "2025-04-28",
    location: "Science Hall 104",
    description: "Green ruled notebook labelled CHEM 212.",
    contact: "maya.chen@university.edu",
    status: "Recovered",
  },
  {
    id: "FF-1889",
    type: "found",
    name: "Wireless Earbuds",
    category: "Electronics",
    color: "White",
    brand: "Apple",
    date: "2025-05-18",
    location: "Recreation Center",
    description: "White earbuds in a charging case, found by the treadmills.",
    contact: "maya.chen@university.edu",
    status: "Searching",
  },
  {
    id: "FF-1874",
    type: "found",
    name: "Insulated Water Bottle",
    category: "Other",
    color: "Teal",
    brand: "Hydro Flask",
    date: "2025-05-16",
    location: "Science Hall",
    description: "Teal metal bottle with a dent near the base and two hiking stickers.",
    contact: "maya.chen@university.edu",
    status: "Searching",
  },
  {
    id: "FF-1861",
    type: "found",
    name: "USB-C Laptop Charger",
    category: "Electronics",
    color: "White",
    brand: "Apple",
    date: "2025-05-14",
    location: "Student Center",
    description: "White USB-C charger with a short braided cable and a blue tape label.",
    contact: "maya.chen@university.edu",
    status: "Potential Match",
  },
  {
    id: "FF-1848",
    type: "found",
    name: "Canvas Handbag",
    category: "Bags",
    color: "Tan",
    brand: "Unknown",
    date: "2025-05-10",
    location: "Arts Quad",
    description: "Tan canvas handbag with brown handles and a small enamel flower pin.",
    contact: "maya.chen@university.edu",
    status: "Under Verification",
  },
];

const initialNotifications: Notification[] = [
  {
    id: 1,
    title: "Excellent match found",
    text: "A Samsung phone found at North Library is a 96% match for your report.",
    time: "8 min ago",
    read: false,
    kind: "match",
  },
  {
    id: 2,
    title: "Verification requested",
    text: "A finder has responded to your wallet claim. Answer the identifying question.",
    time: "2 hours ago",
    read: false,
    kind: "verify",
  },
  {
    id: 3,
    title: "Report published",
    text: "Your lost Student ID Card report is now visible to the campus community.",
    time: "Yesterday",
    read: true,
    kind: "system",
  },
  {
    id: 4,
    title: "Item returned safely",
    text: "Your Chemistry Notebook recovery was confirmed. Case LF-2351 is closed.",
    time: "May 2",
    read: true,
    kind: "system",
  },
];

const matchData = [
  {
    id: 1,
    score: 96,
    confidence: "Excellent match",
    name: "Samsung Galaxy S24",
    foundName: "Samsung smartphone",
    color: "Black",
    brand: "Samsung",
    location: "North Library - Help Desk",
    date: "May 19, 2025",
    itemIcon: "phone",
    scores: { name: 30, color: 20, brand: 20, description: 26 },
    explanation:
      "The model found an exact brand and color match. The clear case, blue camera sticker, and North Library location strongly align with your lost report.",
  },
  {
    id: 2,
    score: 84,
    confidence: "Strong match",
    name: "Leather Wallet",
    foundName: "Brown card wallet",
    color: "Dark brown",
    brand: "Unknown",
    location: "Cedar Dining Hall - Cashier",
    date: "May 13, 2025",
    itemIcon: "wallet",
    scores: { name: 27, color: 18, brand: 12, description: 27 },
    explanation:
      "Shape, material, and the gold snap align closely. Brand is unconfirmed, but the location is within 40 meters of your report.",
  },
  {
    id: 3,
    score: 63,
    confidence: "Possible match",
    name: "Student ID Card",
    foundName: "Campus access card",
    color: "Blue",
    brand: "University",
    location: "Arts Quad - Main Lawn",
    date: "May 18, 2025",
    itemIcon: "card",
    scores: { name: 18, color: 17, brand: 18, description: 10 },
    explanation:
      "Card type and university branding are similar. The photo is partially obscured, so identifying details require manual verification.",
  },
];

const categories = [
  "Electronics",
  "Cards & IDs",
  "Accessories",
  "Books & Notes",
  "Clothing",
  "Keys",
  "Bags",
  "Other",
];
const locations = [
  "North Library",
  "Student Center",
  "Cedar Dining Hall",
  "Science Hall",
  "Recreation Center",
  "Arts Quad",
  "Residence Hall",
  "Other",
];
function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}
function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: number; full_name: string; email: string; phone?: string | null; student_id?: string | null; program?: string | null; residence?: string | null } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [reports, setReports] = useState<Report[]>([]);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [toast, setToast] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  
useEffect(() => {
  const token = localStorage.getItem("access_token");

  if (!token) return;

  const loadUserData = async () => {
    try {
      const result = await getCurrentUser(token);
      setCurrentUser(result.user);
      setLoggedIn(true);

      try {
        const reportResult = await getMyReports(token);

        setReports(
          reportResult.reports.map((saved) => ({
            id: String(saved.id),
            type: saved.report_type,
            name: saved.item_name,
            category: saved.category,
            color: saved.color,
            brand: saved.brand || "Not specified",
            date: saved.item_date,
            location: saved.location,
            description: saved.description,
            contact: "",
            status: saved.status === "active"
              ? "Submitted"
              : (saved.status as ReportStatus),
          }))
        );
      } catch (error) {
        console.error("Could not load reports:", error);
      }
    } catch {
      localStorage.removeItem("access_token");
      setCurrentUser(null);
      setLoggedIn(false);
    }
  };

  loadUserData();
}, []);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const navigate = (next: Page) => {
    setPage(next);
    setProfileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const logout = () => {
    setLoggedIn(false);
    setPage("dashboard");
    setProfileOpen(false);
    notify("You have been signed out securely.");
  };

  if (!loggedIn)
    return (
      <Landing
        onAuth={(mode) => setAuthMode(mode)}
        authMode={authMode}
        setAuthMode={setAuthMode}
        onSuccess={(user) => {
          setCurrentUser(user);
          setLoggedIn(true);
          setAuthMode(null);
        }}
      />
    );

  const unread = notifications.filter((n) => !n.read).length;
  const searchResults = globalSearch.trim()
    ? reports.filter((r) =>
        `${r.name} ${r.id} ${r.category} ${r.color} ${r.brand} ${r.location}`
          .toLowerCase()
          .includes(globalSearch.toLowerCase()),
      )
    : [];

  return (
    <div className="app-shell">
      <Sidebar page={page} navigate={navigate} unread={unread} logout={logout} />
      <div className="main-area">
        <header className="topbar">
          <button className="mobile-brand" onClick={() => navigate("dashboard")}>
            <span className="logo-mark">
              <Icon name="logo" size={20} />
            </span>
            <b>Foundly</b>
          </button>
          <div className="global-search">
            <Icon name="search" size={19} />
            <input
              value={globalSearch}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search name, category, color, brand, location..."
            />
            <kbd>Ctrl + K</kbd>
            {searchOpen && globalSearch && (
              <div className="search-results">
                <div className="search-caption">
                  {searchResults.length} result{searchResults.length !== 1 ? "s" : ""}
                </div>
                {searchResults.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      navigate("reports");
                      setSearchOpen(false);
                      setGlobalSearch("");
                    }}
                  >
                    <ItemVisual
                      icon={itemIcon(r.name)}
                      tone={r.type === "lost" ? "blue" : "teal"}
                      small
                    />
                    <span>
                      <b>{r.name}</b>
                      <small>
                        {r.id} - {r.location}
                      </small>
                    </span>
                    <Icon name="arrow" size={16} />
                  </button>
                ))}
                {!searchResults.length && (
                  <div className="empty-search">No matching reports found.</div>
                )}
              </div>
            )}
          </div>
          <div className="top-actions">
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => navigate("notifications")}
            >
              <Icon name="bell" />
              {unread > 0 && <span>{unread}</span>}
            </button>
            <div className="profile-wrap">
              <button className="profile-button" onClick={() => setProfileOpen(!profileOpen)}>
                <Avatar initials={currentUser ? getInitials(currentUser.full_name) : "?"} />
                <span>
                  <b>{currentUser?.full_name || "Student"}</b>
                  <small>Student</small>
                </span>
                <Icon name="chevron" size={16} />
              </button>
              {profileOpen && (
                <div className="profile-menu">
                  <button onClick={() => navigate("profile")}>
                    <Icon name="user" size={18} /> View profile
                  </button>
                  <button onClick={() => navigate("notifications")}>
                    <Icon name="bell" size={18} /> Notifications <em>{unread}</em>
                  </button>
                  <div />
                  <button onClick={logout}>
                    <Icon name="logout" size={18} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main>
          {page === "dashboard" && (
            <Dashboard navigate={navigate} reports={reports} currentUser={currentUser} />
          )}
          {(page === "lost" || page === "found") && (
            <ReportForm
              type={page}
              onBack={() => navigate("dashboard")}
              currentUser={currentUser}
              onSubmit={(report) => {
                setReports([report, ...reports]);
                setNotifications([
                  {
                    id: Date.now(),
                    title: "AI scan started",
                    text: `We're comparing ${report.name} with campus reports.`,
                    time: "Just now",
                    read: false,
                    kind: "match",
                  },
                  ...notifications,
                ]);
                notify("Report created and AI matching started.");
              }}
              navigate={navigate}
            />
          )}
          {page === "matches" && (
            <Matches
              reports={reports}
              notify={notify}
              onBack={() => navigate("dashboard")}
              onVerificationRequested={(itemName) => {
                setReports(
                  reports.map((r) =>
                    itemName.toLowerCase().includes(r.name.split(" ")[0].toLowerCase())
                      ? { ...r, status: "Under Verification" }
                      : r,
                  ),
                );
                setNotifications([
                  {
                    id: Date.now(),
                    title: "Verification requested",
                    text: `${itemName} is now awaiting secure admin review.`,
                    time: "Just now",
                    read: false,
                    kind: "verify",
                  },
                  ...notifications,
                ]);
              }}
              onRecovered={(itemName) => {
                setReports(
                  reports.map((r) =>
                    itemName.toLowerCase().includes(r.name.split(" ")[0].toLowerCase())
                      ? { ...r, status: "Recovered" }
                      : r,
                  ),
                );
                setNotifications([
                  {
                    id: Date.now(),
                    title: "Recovery confirmed",
                    text: `${itemName} has been marked as safely recovered.`,
                    time: "Just now",
                    read: false,
                    kind: "system",
                  },
                  ...notifications,
                ]);
              }}
            />
          )}
          {page === "reports" && (
            <MyReports
              reports={reports}
              setReports={setReports}
              notify={notify}
              navigate={navigate}
            />
          )}
          {page === "notifications" && (
            <Notifications
              notifications={notifications}
              setNotifications={setNotifications}
              navigate={navigate}
            />
          )}{page === "profile" && (
              <Profile notify={notify} currentUser={currentUser} setCurrentUser={setCurrentUser} />
            )}
          
        </main>
      </div>
      {toast && (
        <div className="toast">
          <span>
            <Icon name="check" size={16} />
          </span>
          {toast}
        </div>
      )}
    </div>
  );
}

function Landing({
  onAuth,
  authMode,
  setAuthMode,
  onSuccess,
}: {
  onAuth: (m: "login" | "signup") => void;
  authMode: "login" | "signup" | null;
  setAuthMode: (m: "login" | "signup" | null) => void;
  onSuccess: (user: { id: number; full_name: string; email: string }) => void;
}) {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <button className="brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span className="logo-mark">
            <Icon name="logo" />
          </span>
          <span>Foundly</span>
        </button>
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#impact">Impact</a>
        </div>
        <div className="nav-auth">
          <button className="text-button" onClick={() => onAuth("login")}>
            Log in
          </button>
          <button className="primary-button small" onClick={() => onAuth("signup")}>
            Get started
          </button>
        </div>
      </nav>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Icon name="spark" size={15} /> AI-powered campus recovery
          </div>
          <h1>
            Lost Something?
            <br />
            <span>Let&apos;s Find It?</span>
          </h1>
          <p>
            Foundly connects lost items with their owners using intelligent visual matching.
            every campus a little more caring.
          </p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => onAuth("signup")}>
              Report an item <Icon name="arrow" size={17} />
            </button>
            <button
              className="secondary-button"
              onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}
            >
              <span className="play">▶</span> See how it works
            </button>
          </div>
          <div className="hero-trust">
            <div className="avatar-stack">
              <Avatar initials="JL" />
              <Avatar initials="AK" />
              <Avatar initials="SR" />
              <Avatar initials="MP" />
            </div>
            <span>
              <b>2,400+ students</b>
              <br />
              reunited with their belongings
            </span>
          </div>
        </div>
        <HeroDemo />
      </section>
      <section id="impact" className="stats-row">
        <div>
          <b>94%</b>
          <span>Average match accuracy</span>
        </div>
        <div>
          <b>3.2 hrs</b>
          <span>Average recovery time</span>
        </div>
        <div>
          <b>8,600+</b>
          <span>Items returned</span>
        </div>
        <div>
          <b>42</b>
          <span>Campus locations</span>
        </div>
      </section>
      <section id="how" className="how-section">
        <div className="section-heading">
          <span>Simple by design</span>
          <h2>From missing to matched in minutes</h2>
          <p>
            Three simple steps. One intelligent system. A campus community that looks out for each
            other.
          </p>
        </div>
        <div className="steps">
          <FeatureCard
            n="01"
            icon="file"
            title="Create a report"
            text="Tell us what you lost or found. Add details and a photo in under two minutes."
          />
          <FeatureCard
            n="02"
            icon="spark"
            title="AI finds the match"
            text="Our model compares names, colors, brands and descriptions across campus reports."
          />
          <FeatureCard
            n="03"
            icon="shield"
            title="Verify & recover"
            text="Confirm ownership securely, coordinate a handoff and close the loop."
          />
        </div>
      </section>
      <section id="features" className="feature-band">
        <div>
          <span className="eyebrow">Built for trust</span>
          <h2>
            Smart enough to match.
            <br />
            Careful enough to verify.
          </h2>
          <p>
            Foundly never automatically confirms ownership. Every recovery includes human
            verification and privacy-first contact.
          </p>
          <button className="secondary-button light" onClick={() => onAuth("signup")}>
            Join your campus <Icon name="arrow" size={17} />
          </button>
        </div>
        <div className="mini-features">
          <div>
            <Icon name="spark" />
            <b>Explainable matching</b>
            <span>See exactly why two reports align.</span>
          </div>
          <div>
            <Icon name="shield" />
            <b>Protected identity</b>
            <span>Contact details stay private until verified.</span>
          </div>
          <div>
            <Icon name="bell" />
            <b>Real-time updates</b>
            <span>Know the moment a possible match appears.</span>
          </div>
          <div>
            <Icon name="user" />
            <b>Human approval</b>
            <span>Admins review disputed or high-value claims.</span>
          </div>
        </div>
      </section>
      <footer>
        <div className="brand">
          <span className="logo-mark">
            <Icon name="logo" />
          </span>
          <span>Foundly</span>
        </div>
        <span>Helping campus communities return what matters.</span>
        <small>© 2025 Foundly · Privacy · Safety</small>
      </footer>
      {authMode && (
        <AuthModal
          mode={authMode}
          close={() => setAuthMode(null)}
          onSuccess={onSuccess}
          switchMode={() => setAuthMode(authMode === "login" ? "signup" : "login")}
        />
      )}
    </div>
  );
}

function HeroDemo() {
  return (
    <div className="hero-visual">
      <div className="float-pill top">
        <span>
          <Icon name="spark" size={16} />
        </span>
        <div>
          <b>New match found</b>
          <small>Just now</small>
        </div>
      </div>
      <div className="match-demo">
        <div className="demo-head">
          <span>AI match analysis</span>
          <span className="live-dot">Live</span>
        </div>
        <div className="demo-items">
          <div>
            <ItemVisual icon="phone" tone="blue" />
            <small>Your lost item</small>
            <b>Galaxy S24</b>
          </div>
          <div className="match-link">
            <Icon name="spark" />
            <span>96%</span>
            <small>match</small>
          </div>
          <div>
            <ItemVisual icon="phone" tone="teal" />
            <small>Found nearby</small>
            <b>Samsung phone</b>
          </div>
        </div>
        <div className="demo-score">
          <div>
            <span>Overall similarity</span>
            <b>Excellent match</b>
          </div>
          <strong>96%</strong>
        </div>
        <div className="progress">
          <i style={{ width: "96%" }} />
        </div>
        <div className="score-tags">
          <span>
            <i /> Name 100%
          </span>
          <span>
            <i /> Color 100%
          </span>
          <span>
            <i /> Brand 100%
          </span>
          <span>
            <i /> Details 87%
          </span>
        </div>
      </div>
      <div className="float-pill bottom">
        <span>
          <Icon name="check" size={16} />
        </span>
        <div>
          <b>8,642 items returned</b>
          <small>Across campus</small>
        </div>
      </div>
    </div>
  );
}

function AuthModal({
  mode,
  close,
  onSuccess,
  switchMode,
}: {
  mode: "login" | "signup";
  close: () => void;
  onSuccess: (user: { id: number; full_name: string; email: string }) => void;
  switchMode: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  const data = new FormData(e.currentTarget);
  const email = String(data.get("email")).trim();
  const password = String(data.get("password"));
  const fullName = String(data.get("name") || "").trim();

  if (!email.includes("@")) {
    setError("Please enter a valid university email.");
    return;
  }

  if (password.length < 6) {
    setError("Password must be at least 6 characters.");
    return;
  }

  if (mode === "signup" && !fullName) {
    setError("Please enter your full name.");
    return;
  }

  setError("");
  setLoading(true);

  try {
    if (mode === "signup") {
      await registerUser(fullName, email, password);
    }

    const result = await loginUser(email, password);

    localStorage.setItem("access_token", result.access_token);

    onSuccess(result.user);
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Authentication failed."
    );
  } finally {
    setLoading(false);
  }
};
  return (
    <Modal close={close}>
      <div className="auth-modal">
        <div className="auth-logo">
          <span className="logo-mark">
            <Icon name="logo" />
          </span>
        </div>
        <h2>{mode === "login" ? "Welcome back" : "Join your campus"}</h2>
        <p>
          {mode === "login"
            ? "Sign in to manage reports and matches."
            : "Create your secure student account."}
        </p>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Full name
              <input name="name" required placeholder="Maya Chen" />
            </label>
          )}
          <label>
            University email
            <input name="email" type="email" required />
          </label>
          <label>
            Password
            <input name="password" type="password" required />
          </label>
          {error && (
            <div className="form-error">
              <Icon name="info" size={16} />
              {error}
            </div>
          )}
          <button className="primary-button wide" disabled={loading}>
            {loading ? (
              <>
                <Spinner /> Signing in...
              </>
            ) : mode === "login" ? (
              "Log in securely"
            ) : (
              "Create account"
            )}
          </button>
        </form>
        <div className="auth-switch">
          {mode === "login" ? "New to Foundly?" : "Already have an account?"}{" "}
          <button onClick={switchMode}>{mode === "login" ? "Create account" : "Log in"}</button>
        </div>
        <small className="secure-note">
          <Icon name="shield" size={14} /> Protected by university single sign-on standards
        </small>
      </div>
    </Modal>
  );
}

function Sidebar({
  page,
  navigate,
  unread,
  logout,
}: {
  page: Page;
  navigate: (p: Page) => void;
  unread: number;
  logout: () => void;
}) {
  const links: { page: Page; label: string; icon: string }[] = [
    { page: "dashboard", label: "Dashboard", icon: "home" },
    { page: "lost", label: "Report Lost", icon: "search" },
    { page: "found", label: "Report Found", icon: "plus" },
    { page: "matches", label: "Possible Matches", icon: "spark" },
    { page: "reports", label: "My Reports", icon: "file" },
    { page: "notifications", label: "Notifications", icon: "bell" },
    { page: "profile", label: "Profile", icon: "user" },
  ];
  return (
    <aside className="sidebar">
      <button className="brand side-brand" onClick={() => navigate("dashboard")}>
        <span className="logo-mark">
          <Icon name="logo" />
        </span>
        <span>Foundly</span>
      </button>
      <nav>
        {links.map((l) => (
          <button
            key={l.page}
            className={page === l.page ? "active" : ""}
            onClick={() => navigate(l.page)}
          >
            <Icon name={l.icon} size={19} />
            <span>{l.label}</span>
            {l.page === "matches" && <em>3</em>}
            {l.page === "notifications" && unread > 0 && <em>{unread}</em>}
          </button>
        ))}
      </nav>
      <div className="sidebar-help">
        <span>
          <Icon name="shield" size={19} />
        </span>
        <b>Need help?</b>
        <p>Campus Safety is available 24/7.</p>
        <button onClick={() => (window.location.href = "mailto:safety@university.edu")}>
          Contact support
        </button>
      </div>
      <button className="logout-link" onClick={logout}>
        <Icon name="logout" size={19} />
        Log out
      </button>
    </aside>
  );
}

function Dashboard({ navigate, reports, currentUser }: {
  navigate: (p: Page) => void;
  reports: Report[];
  currentUser: { id: number; full_name: string; email: string } | null;
}) {
  return (
    <div className="page">
      <div className="welcome-row">
        <div>
          <span className="page-kicker">Tuesday, May 20</span>
          <h1>Good morning, {currentUser?.full_name?.split(" ")[0] || "Student"}</h1>
          <p>Here's what's happening with your items today.</p>
        </div>
        <div className="welcome-actions">
          <button className="secondary-button" onClick={() => navigate("found")}>
            <Icon name="plus" size={17} /> Report found item
          </button>
          <button className="primary-button" onClick={() => navigate("lost")}>
            <Icon name="search" size={17} /> Report lost item
          </button>
        </div>
      </div>
      <div className="stat-grid">
        <StatCard
          icon="file"
          tone="blue"
          label="Active reports"
          value={String(
            reports.filter((r) => r.status !== "Recovered" && r.status !== "Closed").length,
          )}
          note="+1 this week"
        />
        <StatCard
          icon="spark"
          tone="teal"
          label="Possible matches"
          value="3"
          note="1 excellent match"
        />
        <StatCard
          icon="clock"
          tone="amber"
          label="In verification"
          value="1"
          note="Response needed"
        />
        <StatCard
          icon="check"
          tone="green"
          label="Items recovered"
          value={String(reports.filter((r) => r.status === "Recovered").length)}
          note="Great work!"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel match-highlight">
          <div className="panel-head">
            <div>
              <span className="badge teal">
                <Icon name="spark" size={14} /> Best match
              </span>
              <h2>We may have found your phone</h2>
            </div>
            <button className="text-link" onClick={() => navigate("matches")}>
              View all matches <Icon name="arrow" size={15} />
            </button>
          </div>
          <div className="highlight-body">
            <div className="highlight-items">
              <div>
                <ItemVisual icon="phone" tone="blue" />
                <small>LOST - LF-2401</small>
                <b>Samsung Galaxy S24</b>
                <span>North Library - May 19</span>
              </div>
              <div className="match-orbit">
                <div>
                  <Icon name="spark" />
                  <b>96%</b>
                </div>
                <span>Excellent</span>
              </div>
              <div>
                <ItemVisual icon="phone" tone="teal" />
                <small>FOUND - FF-1902</small>
                <b>Samsung smartphone</b>
                <span>North Library - May 19</span>
              </div>
            </div>
            <div className="highlight-bottom">
              <div>
                <div className="progress-label">
                  <span>AI similarity score</span>
                  <b>96%</b>
                </div>
                <div className="progress">
                  <i style={{ width: "96%" }} />
                </div>
              </div>
              <button className="primary-button" onClick={() => navigate("matches")}>
                Review match
              </button>
            </div>
          </div>
        </section>
        <section className="panel activity-panel">
          <div className="panel-head">
            <h2>Recent activity</h2>
            <button className="text-link" onClick={() => navigate("notifications")}>
              View all
            </button>
          </div>
          <Activity
            icon="spark"
            tone="teal"
            title="Excellent match found"
            text="Samsung Galaxy S24 - 96%"
            time="8 min"
          />
          <Activity
            icon="shield"
            tone="amber"
            title="Verification requested"
            text="Leather Wallet - LF-2382"
            time="2 hr"
          />
          <Activity
            icon="file"
            tone="blue"
            title="Report is now active"
            text="Student ID Card - LF-2396"
            time="1 day"
          />
          <Activity
            icon="check"
            tone="green"
            title="Item recovered"
            text="Chemistry Notebook · LF-2351"
            time="May 2"
          />
        </section>
      </div>
      <section className="panel reports-preview">
        <div className="panel-head">
          <div>
            <h2>Your active reports</h2>
            <p>Track progress and manage recent items.</p>
          </div>
          <button className="text-link" onClick={() => navigate("reports")}>
            View all reports <Icon name="arrow" size={15} />
          </button>
        </div>
        <div className="report-table">
          <div className="table-row table-head">
            <span>Item</span>
            <span>Report ID</span>
            <span>Date</span>
            <span>Status</span>
            <span></span>
          </div>
          {reports.slice(0, 3).map((r) => (
            <div className="table-row" key={r.id}>
              <span className="item-cell">
                <ItemVisual
                  icon={itemIcon(r.name)}
                  tone={r.type === "lost" ? "blue" : "teal"}
                  small
                />
                <span>
                  <b>{r.name}</b>
                  <small>
                    {r.type === "lost" ? "Lost" : "Found"} · {r.location}
                  </small>
                </span>
              </span>
              <span>{r.id}</span>
              <span>{prettyDate(r.date)}</span>
              <span>
                <Status status={r.status} />
              </span>
              <button onClick={() => navigate("reports")} className="row-arrow">
                <Icon name="arrow" size={17} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ReportForm({
  type,
  onBack,
  onSubmit,
  navigate,
  currentUser,
}: {
  type: ItemType;
  onBack: () => void;
  onSubmit: (r: Report) => void;
  navigate: (p: Page) => void;
  currentUser: { id: number; full_name: string; email: string } | null;
}) {
  const step = 3;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [scanMatches, setScanMatches] = useState<Array<{
    id: number;
    item_name: string;
    match_score: number;
    location: string;
    report_type: ItemType;
  }>>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const title = type === "lost" ? "Report a lost item" : "Report a found item";
  const handleScan = async (selectedFile?: File) => {
    const imageToScan = selectedFile || photoFile;

    if (!imageToScan) {
      window.alert("Please upload an item photo first.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      window.alert("Please login first.");
      return;
    }

    setScanning(true);

    try {
      const result = await scanItemImage(type, imageToScan, token);
      const form = formRef.current;

      if (!form) return;

      // Only update fields that AI successfully identifies.
      // User-entered values remain unchanged when AI returns empty data.
      if (result.extracted.item_name) {
        (form.elements.namedItem("name") as HTMLInputElement).value =
          result.extracted.item_name;
      }

      if (categories.includes(result.extracted.category)) {
        (form.elements.namedItem("category") as HTMLSelectElement).value =
          result.extracted.category;
      }

      if (result.extracted.color) {
        (form.elements.namedItem("color") as HTMLInputElement).value =
          result.extracted.color;
      }

      if (result.extracted.brand) {
        (form.elements.namedItem("brand") as HTMLInputElement).value =
          result.extracted.brand;
      }

      if (result.extracted.description) {
        (form.elements.namedItem("description") as HTMLTextAreaElement).value =
          result.extracted.description;
      }

      setErrors((previous) => ({
        ...previous,
        name: "",
        category: "",
        color: "",
        description: "",
      }));

      if (type === "lost") {
        setScanMatches(result.matches);
        setScanCompleted(true);
        window.alert("AI scan complete! Please review the extracted details.");
      }
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "AI scan failed."
      );
    } finally {
      setScanning(false);
    }
  };

  const validate = () => {
    const form = formRef.current;
    if (!form) return false;
    const data = new FormData(form);
    const next: Record<string, string> = {};
    ["name", "category", "color", "date", "location", "description", "contact"].forEach((k) => {
      if (!String(data.get(k) || "").trim()) next[k] = "This field is required.";
    });
    if (String(data.get("description") || "").trim().length < 12)
      next.description = "Add at least 12 characters to improve matching.";
    setErrors(next);
    return !Object.keys(next).length;
  };
  
const submit = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  if (!validate()) return;

  const token = localStorage.getItem("access_token");

  if (!token) {
    window.alert("Please login first.");
    return;
  }

  setSubmitting(true);

  const data = new FormData(e.currentTarget);

  try {
    const result = await createReport(
      type,
      {
        item_name: String(data.get("name")),
        category: String(data.get("category")),
        color: String(data.get("color")),
        brand: String(data.get("brand") || ""),
        description: String(data.get("description")),
        location: String(data.get("location")),
        item_date: String(data.get("date")),
        image: photoFile,
      },
      token
    );

    const saved = result.report;

    const report: Report = {
      id: String(saved.id),
      type: saved.report_type,
      name: saved.item_name,
      category: saved.category,
      color: saved.color,
      brand: saved.brand || "Not specified",
      date: saved.item_date,
      location: saved.location,
      description: saved.description,
      contact: String(data.get("contact")),
      status: "Submitted",
      image: photo,
    };

    onSubmit(report);
    setSuccessId(String(saved.id));
  } catch (error) {
    window.alert(
      error instanceof Error ? error.message : "Report submission failed."
    );
  } finally {
    setSubmitting(false);
  }
};

  if (successId)
    return (
      <div className="page narrow-page">
        <div className="success-card">
          <div className="success-icon">
            <Icon name="check" size={34} />
          </div>
          <span className="page-kicker">{type === "lost" ? "Lost" : "Found"} report created</span>
          <h1>Your report is live</h1>
          <p>
            Foundly is now comparing your details with campus reports. We'll notify you when a
            possible match appears.
          </p>
          <div className="report-id-box">
            <span>Report ID</span>
            <b>{successId}</b>
            <small>Keep this ID for your records</small>
          </div>
          <div className="scan-line">
            <span>
              <Spinner /> AI matching in progress
            </span>
            <small>Usually takes less than 2 minutes</small>
          </div>
          <div className="success-actions">
            <button className="primary-button" onClick={() => navigate("reports")}>
              View my reports
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                setSuccessId("");
                setPhoto("");
                formRef.current?.reset();
              }}
            >
              Create another report
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="page form-page">
      <button className="back-button" onClick={onBack}>
        <Icon name="back" size={18} /> Back to dashboard
      </button>
      <div className="form-heading">
        <span className={`form-icon ${type}`}>
          <Icon name={type === "lost" ? "search" : "plus"} />
        </span>
        <div>
          <span className="page-kicker">
            {type === "lost" ? "Lost something?" : "Found something?"}
          </span>
          <h1>{title}</h1>
          <p>Share clear details to help our AI find the strongest match.</p>
        </div>
      </div>
      <div className="stepper">
        <div className={step >= 1 ? "active" : ""}>
          <i>{step > 1 ? <Icon name="check" size={13} /> : "1"}</i>
          <span>Item details</span>
        </div>
        <b />
        <div className={step >= 2 ? "active" : ""}>
          <i>2</i>
          <span>Location & photo</span>
        </div>
        <b />
        <div className={step >= 3 ? "active" : ""}>
          <i>3</i>
          <span>Contact & review</span>
        </div>
      </div>
      <form ref={formRef} onSubmit={submit} className="report-form">
        <section className="form-card">
          <div className="form-card-head">
            <span>01</span>
            <div>
              <h2>Tell us about the item</h2>
              <p>Specific details improve your match score.</p>
            </div>
          </div>
          <div className="field-grid">
            <Field label="Item name" required error={errors.name}>
              <input
                name="name"
                onChange={() => setErrors({ ...errors, name: "" })}
                placeholder="e.g. Samsung Galaxy S24"
              />
            </Field>
            <Field label="Category" required error={errors.category}>
              <select name="category" defaultValue="">
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Color" required error={errors.color}>
              <input name="color" placeholder="e.g. Matte black" />
            </Field>
            <Field label="Brand / maker">
              <input name="brand" placeholder="e.g. Samsung (optional)" />
            </Field>
            <Field
              label="Description"
              required
              error={errors.description}
              wide
              hint="Include unique marks, case, contents or identifying features."
            >
              <textarea
                name="description"
                rows={4}
                placeholder="Describe anything that would help identify this item..."
              />
            </Field>
          </div>
        </section>
        <section className="form-card">
          <div className="form-card-head">
            <span>02</span>
            <div>
              <h2>When and where?</h2>
              <p>Approximate information is okay.</p>
            </div>
          </div>
          <div className="field-grid">
            <Field
              label={type === "lost" ? "Date lost" : "Date found"}
              required
              error={errors.date}
            >
              <input name="date" type="date" defaultValue="2025-05-20" />
            </Field>
            <Field label="Campus location" required error={errors.location}>
              <select name="location" defaultValue="">
                <option value="" disabled>
                  Select a location
                </option>
                {locations.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Add a photo"
              wide
              hint="JPG or PNG, up to 10 MB. A clear photo significantly improves AI matching."
            >
              <label className={`upload-box ${photo ? "has-photo" : ""}`}>
                {photo ? (
                  <img src={photo} alt="Uploaded item preview" />
                ) : (
                  <>
                    <span>
                      <Icon name="camera" />
                    </span>
                    <b>
                      Drop a photo here or <u>browse</u>
                    </b>
                    <small>Use a well-lit image with the full item visible</small>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setPhoto(URL.createObjectURL(f));
                      setPhotoFile(f);

                      // Found reports are scanned automatically after photo upload.
                      if (type === "found") {
                        void handleScan(f);
                      }
                    }
                  }}
                />
              </label>
              {type === "lost" && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleScan()}
                  disabled={!photoFile || scanning}
                >
                  <Icon name="sparkles" size={16} />
                  {scanning ? "Scanning image..." : "Scan with AI"}
                </button>
              )}
              {photo && (
                <button
                  type="button"
                  className="remove-photo"
                  onClick={() => {
                    setPhoto("");
                    setPhotoFile(null);
                  }}
                >
                  <Icon name="trash" size={15} /> Remove photo
                </button>
              )}
              {type === "lost" && scanCompleted && (
                <div className="scan-results">
                  <h3>AI Scan Results</h3>
                  {scanMatches.length === 0 ? (
                    <p>No possible matches found in existing reports.</p>
                  ) : (
                    scanMatches.map((match) => (
                      <article className="match-card" key={match.id}>
                        <div className="match-card-top">
                          <div className="confidence">
                            <strong>{match.match_score}%</strong>
                            <span>
                              <b>Possible match</b>
                              <small>Text similarity score</small>
                            </span>
                          </div>
                        </div>
                        <div className="match-overall-progress">
                          <div>
                            <span>{match.report_type === "lost" ? "Lost report" : "Found report"}</span>
                            <b>{match.match_score}%</b>
                          </div>
                          <div className="progress">
                            <i style={{ width: `${match.match_score}%` }} />
                          </div>
                        </div>
                        <h3>{match.item_name}</h3>
                        <p>{match.location}</p>
                      </article>
                    ))
                  )}
                  <small>Scores indicate text similarity, not guaranteed matches.</small>
                </div>
              )}
            </Field>
          </div>
        </section>
        <section className="form-card">
          <div className="form-card-head">
            <span>03</span>
            <div>
              <h2>How should we reach you?</h2>
              <p>Your contact remains private until a match is verified.</p>
            </div>
          </div>
          <Field label="University email or phone" required error={errors.contact}>
            <input name="contact" defaultValue={currentUser?.email || ""} />
          </Field>
          <label className="check-row">
            <input type="checkbox" required />
            <span>
              <b>I confirm this report is accurate</b>
              <small>
                I understand that ownership is verified before contact details are shared.
              </small>
            </span>
          </label>
        </section>
        {Object.keys(errors).some((k) => errors[k]) && (
          <div className="form-error summary">
            <Icon name="info" />
            Please complete the highlighted fields before submitting.
          </div>
        )}
        <div className="form-footer">
          <span>
            <Icon name="shield" size={17} /> Your information is protected by campus privacy policy.
          </span>
          <div>
            <button type="button" className="secondary-button" onClick={onBack}>
              Save & exit
            </button>
            <button className="primary-button" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner /> Creating report...
                </>
              ) : (
                <>
                  Submit report <Icon name="arrow" size={17} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Matches({
  reports,
  notify,
  onBack,
  onVerificationRequested,
  onRecovered,
}: {
  reports: Report[];
  notify: (s: string) => void;
  onBack: () => void;
  onVerificationRequested: (itemName: string) => void;
  onRecovered: (itemName: string) => void;
}) {
  const [selected, setSelected] = useState<(typeof matchData)[0] | null>(null);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [verify, setVerify] = useState<(typeof matchData)[0] | null>(null);
  const newestSubmittedLost = reports.find(
    (report) => report.type === "lost" && report.status === "Submitted",
  );
  const dynamicMatch = newestSubmittedLost
    ? {
        id: 99,
        score: 72,
        confidence: "Possible match",
        name: newestSubmittedLost.name,
        foundName: `${newestSubmittedLost.color} ${newestSubmittedLost.category.toLowerCase()} item`,
        color: newestSubmittedLost.color,
        brand: newestSubmittedLost.brand,
        location: newestSubmittedLost.location,
        date: prettyDate(newestSubmittedLost.date),
        itemIcon: itemIcon(newestSubmittedLost.name),
        scores: { name: 22, color: 18, brand: 12, description: 20 },
        explanation:
          "This new suggestion was generated from your submitted report. Color, category and campus location align, but identifying details still require manual verification.",
      }
    : null;
  const availableMatches = dynamicMatch ? [dynamicMatch, ...matchData] : matchData;
  const visible = availableMatches.filter((m) => !dismissed.includes(m.id));
  return (
    <div className="page">
      <button className="back-button" onClick={onBack}>
        <Icon name="back" size={18} /> Back
      </button>
      <div className="page-title-row">
        <div>
          <span className="page-kicker">AI-powered matching</span>
          <h1>Possible matches</h1>
          <p>Review items that may match your lost reports. You're always in control.</p>
        </div>
        <div className="ai-status">
          <span>
            <Icon name="spark" size={17} />
          </span>
          <div>
            <b>AI scan active</b>
            <small>Last updated 2 min ago</small>
          </div>
        </div>
      </div>
      <div className="safety-banner">
        <span>
          <Icon name="shield" />
        </span>
        <div>
          <b>Ownership is never confirmed automatically</b>
          <p>
            Match scores are suggestions. Always complete verification before arranging a return.
          </p>
        </div>
      </div>
      <div className="match-toolbar">
        <div>
          <b>{visible.length} possible matches</b>
          <span>Sorted by highest confidence</span>
        </div>
        <button
          className="secondary-button"
          onClick={() => notify("Match scan refreshed. No new matches yet.")}
        >
          <Icon name="spark" size={17} /> Run scan again
        </button>
      </div>
      <div className="matches-list">
        {visible.map((m) => (
          <MatchCard
            key={m.id}
            match={m}
            onDetails={() => setSelected(m)}
            onVerify={() => {
              onVerificationRequested(m.name);
              setVerify(m);
            }}
            onContact={() =>
              notify("Reporter contact is protected until ownership verification is approved.")
            }
            onDismiss={() => {
              setDismissed([...dismissed, m.id]);
              notify("Match dismissed. You can restore it by refreshing.");
            }}
          />
        ))}
        {!visible.length && (
          <Empty
            icon="spark"
            title="No matches to review"
            text="You dismissed all current suggestions. Run a new scan to check again."
            action="Restore matches"
            onAction={() => setDismissed([])}
          />
        )}
      </div>
      {selected && (
        <MatchDetail
          match={selected}
          close={() => setSelected(null)}
          verify={() => {
            setSelected(null);
            onVerificationRequested(selected.name);
            setVerify(selected);
          }}
          contact={() =>
            notify("Reporter contact is protected until ownership verification is approved.")
          }
        />
      )}
      {verify && (
        <Verification
          match={verify}
          close={() => setVerify(null)}
          notify={notify}
          onRecovered={() => onRecovered(verify.name)}
        />
      )}
    </div>
  );
}

function MatchCard({
  match: m,
  onDetails,
  onVerify,
  onDismiss,
  onContact,
}: {
  match: (typeof matchData)[0];
  onDetails: () => void;
  onVerify: () => void;
  onDismiss: () => void;
  onContact: () => void;
}) {
  return (
    <article className="match-card">
      <div className="match-card-top">
        <div className="confidence">
          <strong>{m.score}%</strong>
          <span>
            <b>{m.confidence}</b>
            <small>AI confidence score</small>
          </span>
        </div>
        <button className="secondary-button compact-button" onClick={onDismiss}>
          <Icon name="close" size={16} /> Dismiss
        </button>
      </div>
      <div className="match-overall-progress">
        <div>
          <span>Overall AI similarity</span>
          <b>{m.score}%</b>
        </div>
        <div className="progress">
          <i style={{ width: `${m.score}%` }} />
        </div>
      </div>
      <div className="comparison">
        <div className="comp-item">
          <ItemVisual icon={m.itemIcon} tone="blue" />
          <div>
            <small>YOUR LOST REPORT</small>
            <h3>{m.name}</h3>
            <span>
              <Icon name="pin" size={14} /> {m.location.split("—")[0]}
            </span>
            <span>
              {m.color} · {m.brand} · May 19, 2025
            </span>
          </div>
        </div>
        <div className="compare-mark">
          <span></span>
          <Icon name="spark" />
          <span></span>
        </div>
        <div className="comp-item">
          <ItemVisual icon={m.itemIcon} tone="teal" />
          <div>
            <small>FOUND ITEM</small>
            <h3>{m.foundName}</h3>
            <span>
              <Icon name="pin" size={14} /> {m.location}
            </span>
            <span>
              {m.color} · {m.brand} · {m.date}
            </span>
          </div>
        </div>
      </div>
      <div className="score-breakdown">
        <Score label="Name" score={m.scores.name} total={30} />
        <Score label="Color" score={m.scores.color} total={20} />
        <Score label="Brand" score={m.scores.brand} total={20} />
        <Score label="Description" score={m.scores.description} total={30} />
      </div>
      <div className="ai-explain">
        <Icon name="spark" size={18} />
        <div>
          <b>Why AI thinks this is a match</b>
          <p>{m.explanation}</p>
        </div>
      </div>
      <div className="match-actions">
        <button className="secondary-button" onClick={onContact}>
          <Icon name="mail" size={17} /> Contact reporter
        </button>
        <button className="secondary-button" onClick={onDetails}>
          <Icon name="eye" size={17} /> View details
        </button>
        <button className="primary-button" onClick={onVerify}>
          Start verification <Icon name="arrow" size={17} />
        </button>
      </div>
    </article>
  );
}

function MatchDetail({
  match: m,
  close,
  verify,
  contact,
}: {
  match: (typeof matchData)[0];
  close: () => void;
  verify: () => void;
  contact: () => void;
}) {
  return (
    <Modal close={close} wide>
      <div className="detail-modal">
        <div className="modal-title">
          <div>
            <span className="badge teal">{m.score}% match</span>
            <h2>Match details</h2>
            <p>Compare every detail before requesting verification.</p>
          </div>
        </div>
        <div className="detail-compare">
          <div>
            <ItemVisual icon={m.itemIcon} tone="blue" />
            <span>LOST REPORT</span>
            <h3>{m.name}</h3>
            <dl>
              <dt>Color</dt>
              <dd>{m.color}</dd>
              <dt>Brand</dt>
              <dd>{m.brand}</dd>
              <dt>Date</dt>
              <dd>May 19, 2025</dd>
              <dt>Report</dt>
              <dd>LF-2401</dd>
            </dl>
          </div>
          <div className="detail-vs">
            <Icon name="spark" />
            <b>{m.score}%</b>
          </div>
          <div>
            <ItemVisual icon={m.itemIcon} tone="teal" />
            <span>FOUND REPORT</span>
            <h3>{m.foundName}</h3>
            <dl>
              <dt>Color</dt>
              <dd>{m.color}</dd>
              <dt>Brand</dt>
              <dd>{m.brand}</dd>
              <dt>Date</dt>
              <dd>{m.date}</dd>
              <dt>Location</dt>
              <dd>{m.location}</dd>
            </dl>
          </div>
        </div>
        <div className="contact-box">
          <Icon name="shield" />
          <div>
            <b>Finder contact is protected</b>
            <p>
              Once you submit verification answers, an admin reviews the claim before enabling
              secure contact.
            </p>
          </div>
        </div>
        <div className="modal-actions">
          <button className="secondary-button" onClick={close}>
            Not my item
          </button>
          <button className="secondary-button" onClick={contact}>
            <Icon name="mail" size={17} /> Contact reporter
          </button>
          <button className="primary-button" onClick={verify}>
            This could be mine
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Verification({
  match,
  close,
  notify,
  onRecovered,
}: {
  match: (typeof matchData)[0];
  close: () => void;
  notify: (s: string) => void;
  onRecovered: () => void;
}) {
  const [step, setStep] = useState(1);
  const [answer, setAnswer] = useState("");
  const [secondAnswer, setSecondAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [collected, setCollected] = useState(false);
  const advance = () => {
    if (!answer.trim() || !secondAnswer.trim()) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setStep(2);
    }, 900);
  };
  return (
    <Modal close={close}>
      <div className="verify-modal">
        {step === 1 && (
          <>
            <div className="verify-icon">
              <Icon name="shield" size={26} />
            </div>
            <span className="page-kicker">Secure verification</span>
            <h2>Confirm an identifying detail</h2>
            <p>
              Only the owner should know this. Your answer is shared with a campus administrator,
              not the finder.
            </p>
            <div className="question-box">
              <span>QUESTION FROM THE FINDER</span>
              <b>
                {match.itemIcon === "phone"
                  ? "What image or color is on the lock screen?"
                  : match.itemIcon === "wallet"
                    ? "What are the initials embossed inside?"
                    : "What is the student number printed on the card?"}
              </b>
            </div>
            <label className="field-label">
              Your answer
              <textarea
                rows={3}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Enter a specific answer..."
              />
            </label>
            <label className="field-label verification-followup">
              Where and approximately when did you last use the item?
              <textarea
                rows={2}
                value={secondAnswer}
                onChange={(e) => setSecondAnswer(e.target.value)}
                placeholder="Include a campus location and approximate time..."
              />
            </label>
            <div className="privacy-note">
              <Icon name="shield" size={16} /> Your answer is encrypted and reviewed securely.
            </div>
            <div className="modal-actions">
              <button className="secondary-button" onClick={close}>
                Cancel
              </button>
              <button
                className="primary-button"
                disabled={!answer.trim() || !secondAnswer.trim() || loading}
                onClick={advance}
              >
                {loading ? (
                  <>
                    <Spinner /> Submitting...
                  </>
                ) : (
                  <>
                    Submit for review <Icon name="arrow" size={17} />
                  </>
                )}
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="pending-illustration">
              <span>
                <Icon name="shield" size={30} />
              </span>
              <i />
              <span>
                <Icon name="user" size={30} />
              </span>
            </div>
            <span className="page-kicker">Admin review</span>
            <h2>Your verification is pending</h2>
            <p>
              A campus administrator will compare your answer with the finder's private details.
              This simulation can be advanced to preview the complete flow.
            </p>
            <div className="timeline">
              <div className="done">
                <i>
                  <Icon name="check" size={13} />
                </i>
                <span>
                  <b>Claim submitted</b>
                  <small>Just now</small>
                </span>
              </div>
              <div className="active">
                <i>
                  <Spinner />
                </i>
                <span>
                  <b>Admin reviewing</b>
                  <small>Usually within 1–2 hours</small>
                </span>
              </div>
              <div>
                <i>3</i>
                <span>
                  <b>Secure contact enabled</b>
                  <small>After approval</small>
                </span>
              </div>
            </div>
            <div className="modal-actions">
              <button className="secondary-button" onClick={close}>
                Close for now
              </button>
              <button className="primary-button" onClick={() => setStep(3)}>
                Simulate admin approval
              </button>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <div className="success-icon">
              <Icon name="check" size={34} />
            </div>
            <span className="page-kicker">Claim approved</span>
            <h2>Ownership verified</h2>
            <p>
              Your identifying answer was approved. You may now contact the campus desk holding the
              item.
            </p>
            <div className="approved-contact">
              <span>
                <Icon name="pin" />
              </span>
              <div>
                <small>COLLECTION POINT</small>
                <b>{match.location}</b>
                <p>Open today until 8:00 PM · Bring your student ID</p>
              </div>
            </div>
            <button
              className="contact-button"
              onClick={() => (window.location.href = "mailto:lostandfound@university.edu")}
            >
              <Icon name="mail" /> Email campus desk
            </button>
            <label className="check-row recovery">
              <input
                type="checkbox"
                checked={collected}
                onChange={(e) => setCollected(e.target.checked)}
              />
              <span>
                <b>I have collected my item</b>
                <small>Checking this enables recovery confirmation.</small>
              </span>
            </label>
            <div className="modal-actions">
              <button className="secondary-button" onClick={close}>
                Close
              </button>
              <button
                className="primary-button"
                disabled={!collected}
                onClick={() => {
                  onRecovered();
                  notify("Recovery confirmed. Your report is now marked recovered.");
                  close();
                }}
              >
                Confirm recovery
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function MyReports({
  reports,
  setReports,
  notify,
  navigate,
}: {
  reports: Report[];
  setReports: (r: Report[]) => void;
  notify: (s: string) => void;
  navigate: (p: Page) => void;
}) {
  const [tab, setTab] = useState<ItemType>("lost");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [editing, setEditing] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState<Report | null>(null);
  const [viewing, setViewing] = useState<Report | null>(null);
  const [rescanning, setRescanning] = useState<number | null>(null);
  const [rescanResults, setRescanResults] = useState<Record<number, any[]>>({});

  const checkForMatches = async (report: Report) => {
    const reportId = Number(report.id);
    const token = localStorage.getItem("access_token");

    if (!Number.isInteger(reportId) || reportId <= 0) {
      notify("Could not identify this report. Please refresh and try again.");
      return;
    }

    if (!token) {
      notify("Please login again.");
      return;
    }

    setRescanning(reportId);

    try {
      const result = await rescanLostReport(reportId, token);
      setRescanResults((previous) => ({
        ...previous,
        [reportId]: result.matches,
      }));

      notify(
        result.matches.length
          ? `Found ${result.matches.length} possible match(es).`
          : "Scan complete. No possible matches found yet."
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not check for matches.");
    } finally {
      setRescanning(null);
    }
  };
  const filtered = reports.filter(
    (r) =>
      r.type === tab &&
      `${r.name} ${r.id} ${r.category} ${r.color} ${r.brand} ${r.location}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "All statuses" || r.status === status) &&
      (category === "All categories" || r.category === category),
  );
  return (
    <div className="page">
      <div className="page-title-row">
        <div>
          <span className="page-kicker">Your inventory</span>
          <h1>My reports</h1>
          <p>Manage, update and track every item you've reported.</p>
        </div>
        <button className="primary-button" onClick={() => navigate(tab)}>
          <Icon name="plus" size={17} /> New {tab} report
        </button>
      </div>
      <div className="report-tabs">
        <button className={tab === "lost" ? "active" : ""} onClick={() => setTab("lost")}>
          Lost items <span>{reports.filter((r) => r.type === "lost").length}</span>
        </button>
        <button className={tab === "found" ? "active" : ""} onClick={() => setTab("found")}>
          Found items <span>{reports.filter((r) => r.type === "found").length}</span>
        </button>
      </div>
      <div className="filters">
        <div className="filter-search">
          <Icon name="search" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, color, brand, category or location"
          />
        </div>
        <div className="select-wrap">
          <Icon name="filter" size={17} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>All categories</option>
            {categories.map((itemCategory) => (
              <option key={itemCategory}>{itemCategory}</option>
            ))}
          </select>
        </div>
        <div className="select-wrap">
          <Icon name="filter" size={17} />
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>All statuses</option>
            <option>Submitted</option>
            <option>Searching</option>
            <option>Potential Match</option>
            <option>Under Verification</option>
            <option>Recovered</option>
            <option>Closed</option>
          </select>
        </div>
      </div>
      <div className="report-cards">
        {filtered.map((r) => (
          <article className="report-card" key={r.id}>
            <ItemVisual icon={itemIcon(r.name)} tone={r.type === "lost" ? "blue" : "teal"} />
            <div className="report-main">
              <div>
                <span className={`type-label ${r.type}`}>{r.type}</span>
                <span>{r.id}</span>
              </div>
              <h3>{r.name}</h3>
              <p>{r.description}</p>
              <div className="report-meta">
                <span>
                  <Icon name="pin" size={15} />
                  {r.location}
                </span>
                <span>
                  <Icon name="calendar" size={15} />
                  {prettyDate(r.date)}
                </span>
              </div>
                {r.type === "lost" && (
                  <button
                    type="button"
                    className="check-match-btn"
                    onClick={() => checkForMatches(r)}
                    disabled={rescanning === Number(r.id)}
                  >
                    <Icon name="sparkles" size={16} />
                    {rescanning === Number(r.id) ? "Checking..." : "Check for Matches"}
                  </button>
                )}
              {r.type === "lost" && rescanResults[Number(r.id)] !== undefined && (
                <div className="scan-results">
                  <h3>Latest AI Scan Results</h3>
                  {rescanResults[Number(r.id)].length === 0 ? (
                    <p>No possible matches found yet.</p>
                  ) : (
                    rescanResults[Number(r.id)].map((match) => (
                      <article className="match-card" key={match.id}>
                        <div className="match-card-top">
                          <div className="confidence">
                            <strong>{match.match_score}%</strong>
                            <span>
                              <b>Possible match</b>
                              <small>Text similarity score</small>
                            </span>
                          </div>
                        </div>
                        <h3>{match.item_name}</h3>
                        <p>{[match.category, match.color, match.brand].filter(Boolean).join(" · ")}</p>
                        <p>{match.location}</p>
                        <div className="progress">
                          <i style={{ width: `${match.match_score}%` }} />
                        </div>
                      </article>
                    ))
                  )}
                  <small>Similarity scores are not guaranteed matches.</small>
                </div>
              )}
            </div>
            <div className="report-side">
              <Status status={r.status} />
              <small>Last updated 2 hours ago</small>
              <div>
                <button title="Edit report" onClick={() => setEditing(r)}>
                  <Icon name="edit" size={17} />
                </button>
                <button title="Delete report" onClick={() => setDeleting(r)}>
                  <Icon name="trash" size={17} />
                </button>
                <button title="View report details" onClick={() => setViewing(r)}>
                  <Icon name="eye" size={18} />
                </button>
              </div>
            </div>
          </article>
        ))}
        {!filtered.length && (
          <Empty
            icon="file"
            title="No reports found"
            text="Try another search or filter, or create a new report."
            action="Clear filters"
            onAction={() => {
              setSearch("");
              setStatus("All statuses");
              setCategory("All categories");
            }}
          />
        )}
      </div>
      {editing && (
        <EditReport
          report={editing}
          close={() => setEditing(null)}
          save={(next) => {
            setReports(reports.map((r) => (r.id === next.id ? next : r)));
            setEditing(null);
            notify("Report updated successfully.");
          }}
        />
      )}
      {viewing && <ReportDetail report={viewing} close={() => setViewing(null)} />}
      {deleting && (
        <ConfirmDelete
          report={deleting}
          close={() => setDeleting(null)}
          confirm={() => {
            setReports(reports.filter((r) => r.id !== deleting.id));
            setDeleting(null);
            notify("Report deleted.");
          }}
        />
      )}
    </div>
  );
}

function ReportDetail({ report, close }: { report: Report; close: () => void }) {
  return (
    <Modal close={close}>
      <div className="edit-modal">
        <span className={`type-label ${report.type}`}>{report.type} report</span>
        <h2>{report.name}</h2>
        <p>
          {report.id} · Submitted {prettyDate(report.date)}
        </p>
        <div className="report-detail-visual">
          <ItemVisual
            icon={itemIcon(report.name)}
            tone={report.type === "lost" ? "blue" : "teal"}
          />
          <div>
            <Status status={report.status} />
            <dl>
              <dt>Category</dt>
              <dd>{report.category}</dd>
              <dt>Color</dt>
              <dd>{report.color}</dd>
              <dt>Brand</dt>
              <dd>{report.brand}</dd>
              <dt>Campus location</dt>
              <dd>{report.location}</dd>
            </dl>
          </div>
        </div>
        <div className="detail-description">
          <b>Description</b>
          <p>{report.description}</p>
        </div>
        <div className="contact-box">
          <Icon name="shield" />
          <div>
            <b>Contact details are private</b>
            <p>{report.contact} is only shared after successful ownership verification.</p>
          </div>
        </div>
        <div className="modal-actions">
          <button className="primary-button" onClick={close}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}

function EditReport({
  report,
  close,
  save,
}: {
  report: Report;
  close: () => void;
  save: (r: Report) => void;
}) {
  const [draft, setDraft] = useState(report);
  return (
    <Modal close={close}>
      <div className="edit-modal">
        <span className="page-kicker">Edit {report.id}</span>
        <h2>Update report</h2>
        <p>Changes are immediately included in future AI scans.</p>
        <div className="field-grid">
          <Field label="Item name">
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </Field>
          <Field label="Status">
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as ReportStatus })}
            >
              <option>Submitted</option>
              <option>Searching</option>
              <option>Potential Match</option>
              <option>Under Verification</option>
              <option>Recovered</option>
              <option>Closed</option>
            </select>
          </Field>
          <Field label="Description" wide>
            <textarea
              rows={4}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </Field>
        </div>
        <div className="modal-actions">
          <button className="secondary-button" onClick={close}>
            Cancel
          </button>
          <button
            className="primary-button"
            disabled={!draft.name.trim()}
            onClick={() => save(draft)}
          >
            Save changes
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmDelete({
  report,
  close,
  confirm,
}: {
  report: Report;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Modal close={close}>
      <div className="delete-modal">
        <div className="danger-icon">
          <Icon name="trash" />
        </div>
        <h2>Delete this report?</h2>
        <p>
          <b>{report.name}</b> ({report.id}) will be permanently removed. Existing match
          conversations will also close.
        </p>
        <div className="modal-actions">
          <button className="secondary-button" onClick={close}>
            Keep report
          </button>
          <button className="danger-button" onClick={confirm}>
            Delete report
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Notifications({
  notifications,
  setNotifications,
  navigate,
}: {
  notifications: Notification[];
  setNotifications: (n: Notification[]) => void;
  navigate: (p: Page) => void;
}) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const shown = notifications.filter((n) => filter === "all" || !n.read);
  const mark = (id: number) =>
    setNotifications(notifications.map((n) => (n.id === id ? { ...n, read: true } : n)));
  return (
    <div className="page notification-page">
      <div className="page-title-row">
        <div>
          <span className="page-kicker">Stay up to date</span>
          <h1>Notifications</h1>
          <p>Matches, verification requests and report updates.</p>
        </div>
        <div className="page-actions">
          <button
            className="secondary-button"
            onClick={() => setNotifications(notifications.map((n) => ({ ...n, read: true })))}
            disabled={!notifications.some((n) => !n.read)}
          >
            <Icon name="check" size={17} /> Mark all as read
          </button>
          <button
            className="secondary-button"
            onClick={() => setNotifications([])}
            disabled={!notifications.length}
          >
            <Icon name="trash" size={17} /> Clear all
          </button>
        </div>
      </div>
      <div className="notification-tabs">
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
          All <span>{notifications.length}</span>
        </button>
        <button className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>
          Unread <span>{notifications.filter((n) => !n.read).length}</span>
        </button>
      </div>
      <div className="notification-list">
        {shown.map((n) => (
          <button
            key={n.id}
            className={`notification-row ${!n.read ? "unread" : ""}`}
            onClick={() => {
              mark(n.id);
              if (n.kind === "match" || n.kind === "verify") navigate("matches");
            }}
          >
            <span className={`notification-icon ${n.kind}`}>
              <Icon name={n.kind === "match" ? "spark" : n.kind === "verify" ? "shield" : "bell"} />
            </span>
            <span className="notification-copy">
              <b>{n.title}</b>
              <p>{n.text}</p>
              <small>{n.time}</small>
            </span>
            {!n.read && <i />}
            <Icon name="arrow" size={18} />
          </button>
        ))}
        {!shown.length && (
          <Empty
            icon="bell"
            title="You're all caught up"
            text="New match and report updates will appear here."
          />
        )}
      </div>
    </div>
  );
}

function Profile({
  notify,
  currentUser,
  setCurrentUser,
}: {
  notify: (s: string) => void;
  currentUser: { id: number; full_name: string; email: string; phone?: string | null; student_id?: string | null; program?: string | null; residence?: string | null } | null;
  setCurrentUser: (user: { id: number; full_name: string; email: string; phone?: string | null; student_id?: string | null; program?: string | null; residence?: string | null }) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [name, setName] = useState(currentUser?.full_name || "");
  const [studentId, setStudentId] = useState(currentUser?.student_id || "");
  const [program, setProgram] = useState(currentUser?.program || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [residence, setResidence] = useState(currentUser?.residence || "");
  const [settings, setSettings] = useState({
    email: true,
    push: true,
    digest: false,
    privacy: true,
  });
  return (
    <div className="page profile-page">
      <div className="page-title-row">
        <div>
          <span className="page-kicker">Account & preferences</span>
          <h1>Profile</h1>
          <p>Manage your student details and notification settings.</p>
        </div>
        {!editing && (
          <button className="secondary-button" onClick={() => setEditing(true)}>
            <Icon name="edit" size={17} /> Edit profile
          </button>
        )}
      </div>
      <div className="profile-grid">
        <section className="panel identity-card">
          <div className="profile-cover" />
          <div className="large-avatar">
            {currentUser ? getInitials(currentUser.full_name) : "?"}
          </div>
          <div className="identity-title">
            <h2>{name}</h2>
            <p>Computer Science · Class of 2026</p>
            <span>
              <Icon name="shield" size={14} /> University identity verified
            </span>
          </div>
          <div className="identity-stats">
            <div>
              <b>5</b>
              <span>Reports</span>
            </div>
            <div>
              <b>1</b>
              <span>Recovered</span>
            </div>
            <div>
              <b>2024</b>
              <span>Member since</span>
            </div>
          </div>
        </section>
        <section className="panel profile-details">
          <div className="panel-head">
            <div>
              <h2>Student information</h2>
              <p>Your verified campus account details.</p>
            </div>
          </div>
          <div className="profile-fields">
            <Field label="Full name">
              <input value={name} disabled={!editing} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Student ID">
              <input value={studentId} disabled={!editing} onChange={(e) => setStudentId(e.target.value)} />
            </Field>
            <Field label="University email">
              <input value={currentUser?.email || ""} disabled />
            </Field>
            <Field label="Phone number">
              <input value={phone} disabled={!editing} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="Program">
              <input value={program} disabled={!editing} onChange={(e) => setProgram(e.target.value)} />
            </Field>
            <Field label="Residence">
              <input
                value={residence}
                disabled={!editing}
                onChange={(e) => setResidence(e.target.value)}
              />
            </Field>
          </div>
          {editing && (
            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => {
                  setName(currentUser?.full_name || "");
                  setPhone(currentUser?.phone || "");
                  setStudentId(currentUser?.student_id || "");
                  setProgram(currentUser?.program || "");
                  setResidence(currentUser?.residence || "");
                  setEditing(false);
                }}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                onClick={async () => {
                  const token = localStorage.getItem("access_token");

                  if (!token) {
                    notify("Please login again.");
                    return;
                  }

                  try {
                    const result = await updateProfile(
                      {
                        full_name: name,
                        phone,
                        student_id: studentId,
                        program,
                        residence,
                      },
                      token
                    );

                    setCurrentUser(result.user);
                    setName(result.user.full_name);
                    setPhone(result.user.phone || "");
                    setStudentId(result.user.student_id || "");
                    setProgram(result.user.program || "");
                    setResidence(result.user.residence || "");

                    setEditing(false);
                    notify("Profile changes saved successfully.");
                  } catch (error) {
                    notify(error instanceof Error ? error.message : "Could not save profile.");
                  }
                }}
              >
                Save changes
              </button>
            </div>
          )}
        </section>
      </div>
      <section className="panel settings-panel">
        <div className="panel-head">
          <div>
            <h2>Notifications & privacy</h2>
            <p>Choose how Foundly keeps you informed.</p>
          </div>
        </div>
        <Setting
          title="Email notifications"
          text="Match alerts, verification updates and recovery confirmations."
          checked={settings.email}
          set={(v) => setSettings({ ...settings, email: v })}
        />
        <Setting
          title="Push notifications"
          text="Time-sensitive updates in your browser."
          checked={settings.push}
          set={(v) => setSettings({ ...settings, push: v })}
        />
        <Setting
          title="Weekly activity digest"
          text="A weekly summary of campus lost and found activity."
          checked={settings.digest}
          set={(v) => setSettings({ ...settings, digest: v })}
        />
        <Setting
          title="Private contact details"
          text="Hide email and phone until ownership is approved."
          checked={settings.privacy}
          set={(v) => setSettings({ ...settings, privacy: v })}
        />
      </section>
      <section className="panel account-security">
        <div>
          <span className="stat-icon blue">
            <Icon name="shield" />
          </span>
          <div>
            <h3>Password & account security</h3>
            <p>Update your password or review your university account protection.</p>
          </div>
        </div>
        <button className="secondary-button" onClick={() => setPasswordOpen(true)}>
          Change password
        </button>
      </section>
      <section className="panel danger-zone">
        <div>
          <h3>Deactivate account</h3>
          <p>Pause all active reports and stop receiving match notifications.</p>
        </div>
        <button onClick={() => setDeactivateOpen(true)}>Deactivate</button>
      </section>
      {passwordOpen && (
        <PasswordModal
          close={() => setPasswordOpen(false)}
          success={() => {
            setPasswordOpen(false);
            notify("Password updated securely.");
          }}
        />
      )}
      {deactivateOpen && (
        <Modal close={() => setDeactivateOpen(false)}>
          <div className="delete-modal">
            <div className="danger-icon">
              <Icon name="user" />
            </div>
            <h2>Deactivate your account?</h2>
            <p>
              Active reports will be paused. Campus IT must verify this request before your account
              is deactivated.
            </p>
            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setDeactivateOpen(false)}>
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  setDeactivateOpen(false);
                  notify("Deactivation request sent to Campus IT.");
                }}
              >
                Send request
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PasswordModal({ close, success }: { close: () => void; success: () => void }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const current = String(data.get("current"));
    const password = String(data.get("password"));
    const confirm = String(data.get("confirm"));
    if (!current) return setError("Enter your current password.");
    if (password.length < 8) return setError("New password must be at least 8 characters.");
    if (password !== confirm) return setError("New passwords do not match.");
    setError("");
    setLoading(true);
    window.setTimeout(success, 850);
  };
  return (
    <Modal close={close}>
      <div className="edit-modal password-modal">
        <span className="page-kicker">Account security</span>
        <h2>Change password</h2>
        <p>Use at least 8 characters. Your other active sessions will remain signed in.</p>
        <form onSubmit={submit}>
          <Field label="Current password">
            <input type="password" name="current" autoComplete="current-password" />
          </Field>
          <Field label="New password">
            <input type="password" name="password" autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password">
            <input type="password" name="confirm" autoComplete="new-password" />
          </Field>
          {error && (
            <div className="form-error">
              <Icon name="info" size={16} />
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={close}>
              Cancel
            </button>
            <button className="primary-button" disabled={loading}>
              {loading ? (
                <>
                  <Spinner /> Updating...
                </>
              ) : (
                "Update password"
              )}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function FeatureCard({
  n,
  icon,
  title,
  text,
}: {
  n: string;
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="feature-card">
      <span>{n}</span>
      <div>
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
function StatCard({
  icon,
  tone,
  label,
  value,
  note,
}: {
  icon: string;
  tone: string;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="stat-card">
      <span className={`stat-icon ${tone}`}>
        <Icon name={icon} />
      </span>
      <div>
        <small>{label}</small>
        <b>{value}</b>
        <em>{note}</em>
      </div>
    </div>
  );
}
function Activity({
  icon,
  tone,
  title,
  text,
  time,
}: {
  icon: string;
  tone: string;
  title: string;
  text: string;
  time: string;
}) {
  return (
    <div className="activity">
      <span className={`activity-icon ${tone}`}>
        <Icon name={icon} size={17} />
      </span>
      <div>
        <b>{title}</b>
        <small>{text}</small>
      </div>
      <time>{time}</time>
    </div>
  );
}
function Field({
  label,
  required,
  error,
  hint,
  wide,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`field-label ${wide ? "wide" : ""} ${error ? "invalid" : ""}`}>
      <span>
        {label}
        {required && <i>*</i>}
      </span>
      {children}
      {hint && <small>{hint}</small>}
      {error && <em>{error}</em>}
    </label>
  );
}
function Score({ label, score, total }: { label: string; score: number; total: number }) {
  const pct = Math.round((score / total) * 100);
  return (
    <div>
      <div>
        <span>{label}</span>
        <b>
          {score}/{total}
        </b>
      </div>
      <div className="mini-progress">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
function Status({ status }: { status: ReportStatus }) {
  return (
    <span className={`status ${status.toLowerCase().replace(" ", "-")}`}>
      <i />
      {status}
    </span>
  );
}
function Setting({
  title,
  text,
  checked,
  set,
}: {
  title: string;
  text: string;
  checked: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div>
        <b>{title}</b>
        <p>{text}</p>
      </div>
      <button
        aria-label={`Toggle ${title}`}
        className={`toggle ${checked ? "on" : ""}`}
        onClick={() => set(!checked)}
      >
        <i />
      </button>
    </div>
  );
}
function Empty({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: string;
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <span>
        <Icon name={icon} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="secondary-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
function Spinner() {
  return <span className="spinner" />;
}
function Avatar({ initials = "MC" }: { initials?: string }) {
  return <span className="avatar">{initials}</span>;
}
function ItemVisual({
  icon,
  tone,
  small = false,
}: {
  icon: string;
  tone: string;
  small?: boolean;
}) {
  return (
    <div className={`item-visual ${tone} ${small ? "small" : ""}`}>
      <span className="visual-grid" />
      <Icon name={icon} size={small ? 21 : 38} />
    </div>
  );
}
function Modal({
  children,
  close,
  wide = false,
}: {
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={`modal ${wide ? "wide" : ""}`}>
        <button className="modal-close" onClick={close}>
          <Icon name="close" size={19} />
        </button>
        {children}
      </div>
    </div>
  );
}
function prettyDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
function itemIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("phone")) return "phone";
  if (n.includes("id") || n.includes("card")) return "card";
  if (n.includes("wallet")) return "wallet";
  if (n.includes("notebook")) return "book";
  if (n.includes("earbud")) return "earbuds";
  if (n.includes("bottle")) return "bottle";
  if (n.includes("charger")) return "charger";
  if (n.includes("bag")) return "bag";
  return "file";
}

export default App;














