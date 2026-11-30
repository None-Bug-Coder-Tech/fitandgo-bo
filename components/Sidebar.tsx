"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function Icon({ path, size = 16 }: { path: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const ICONS = {
  dashboard:
    "M3 3h7v7H3V3zm11 0h7v7h-7V3zm0 11h7v7h-7v-7zM3 14h7v7H3v-7z",
  roles:
    "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  planRoles:
    "M12 2l3 7h7l-5.5 4.5L18 22l-6-4-6 4 1.5-8.5L2 9h7z",
  plans:
    "M4 4h16v4H4zM4 10h16v10H4zM8 14h8",
  discounts: "M12 2v20M17 7H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  users:
    "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  subscriptions:
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15h6M9 11h6",
  orgs: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6",
};

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: ICONS.dashboard },
  { href: "/subscriptions", label: "Subscription review", icon: ICONS.subscriptions },
  { href: "/plans", label: "Plans", icon: ICONS.plans },
  { href: "/discounts", label: "Discounts", icon: ICONS.discounts },
  { href: "/plan-roles", label: "External roles", icon: ICONS.planRoles },
  { href: "/roles", label: "Backoffice roles", icon: ICONS.roles },
  { href: "/users", label: "Users", icon: ICONS.users },
  { href: "/organisations", label: "Organisations", icon: ICONS.orgs },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-logo">
        <div className="sidebar-logo-name">FitAndGo</div>
        <div className="sidebar-logo-sub">Backoffice</div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon path={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
