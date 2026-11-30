import Sidebar from "@/components/Sidebar";
import AppHeader from "@/components/AppHeader";
import AuthGate from "@/components/AuthGate";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGate>
      <div className="app-shell">
        <Sidebar />
        <div className="main-content">
          <AppHeader />
          <div className="page-scroll">{children}</div>
        </div>
      </div>
    </AuthGate>
  );
}
