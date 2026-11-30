"use client";

import Link from "next/link";

const PRIMARY = {
  href: "/organisations",
  title: "Organisations",
  desc: "Create gyms, share login details, and change plans when needed.",
};

const SECONDARY = {
  href: "/subscriptions",
  title: "Subscription review",
  desc: "Approve or reject pending gym payment requests.",
};

const REST = [
  {
    href: "/plans",
    title: "Plans",
    desc: "Pricing, trials, and discounts for subscriptions.",
  },
  {
    href: "/discounts",
    title: "Discounts",
    desc: "Percentage offers you can attach to plans.",
  },
  {
    href: "/plan-roles",
    title: "External roles",
    desc: "Permissions gym owners get with a plan.",
  },
  {
    href: "/roles",
    title: "Backoffice roles",
    desc: "Internal admin access levels.",
  },
  {
    href: "/users",
    title: "Users",
    desc: "Backoffice accounts and setup codes.",
  },
];

export default function DashboardPage() {
  return (
    <div className="org-page">
      <div className="page-header">
        <div>
          <h1 className="font-brand">Dashboard</h1>
          <p className="page-subtitle">
            Start with organisations, or jump to the module you need.
          </p>
        </div>
      </div>

      <div className="bo-grid">
        <Link href={PRIMARY.href} className="bo-tile">
          <h3>{PRIMARY.title}</h3>
          <p>{PRIMARY.desc}</p>
        </Link>
        <Link href={SECONDARY.href} className="bo-tile">
          <h3>{SECONDARY.title}</h3>
          <p>{SECONDARY.desc}</p>
        </Link>
        {REST.map((item) => (
          <Link key={item.href} href={item.href} className="bo-tile">
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
