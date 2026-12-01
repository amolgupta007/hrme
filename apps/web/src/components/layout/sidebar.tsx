"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileText,
  Star,
  GraduationCap,
  Wallet,
  Settings,
  ChevronLeft,
  UserCircle,
  Network,
  Target,
  Megaphone,
  Clock,
  MessageSquareWarning,
  UserPlus,
  MapPin,
  Lock,
  MessageCircle,
  Bug,
  Briefcase,
  FileSignature,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sidebarNav, APP_NAME } from "@/config/navigation";
import { OPEN_FEEDBACK_EVENT } from "@/components/feedback/report-feedback-trigger";
import { useState } from "react";
import type { PendingCounts } from "@/actions/notifications";
import { hasPermission } from "@/types";
import type { UserRole } from "@/types";
import { hasFeature } from "@/config/plans";
import type { OrgPlan } from "@/config/plans";

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileText,
  Star,
  GraduationCap,
  Wallet,
  Settings,
  Network,
  Target,
  Megaphone,
  Clock,
  MessageSquareWarning,
  UserPlus,
  MapPin,
  Briefcase,
  FileSignature,
};

// Map nav href to badge key
const BADGE_MAP: Record<string, "leaves" | "documents" | "objectives" | "announcements"> = {
  "/dashboard/leaves": "leaves",
  "/dashboard/documents": "documents",
  "/dashboard/objectives": "objectives",
  "/dashboard/announcements": "announcements",
};

export function Sidebar({ badges, role, plan, features, employmentType }: { badges: PendingCounts; role: UserRole; plan: OrgPlan; features?: Record<string, boolean>; employmentType?: string | null }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isContractor = employmentType === "contract";

  const visibleNav = sidebarNav.filter((item) => {
    if (item.requiredRole && !hasPermission(role, item.requiredRole)) return false;
    if (item.featureFlag && !features?.[item.featureFlag]) return false;
    if (item.hideForContractor && isContractor) return false;
    return true;
  });

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-[68px]" : "w-[260px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        {collapsed ? (
          <Link href="/dashboard">
            <Image src="/Jamba.png" alt="JambaHR" width={32} height={32} className="rounded-md" />
          </Link>
        ) : (
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Image src="/Jamba.png" alt="JambaHR" width={32} height={32} className="rounded-md" />
            <span><span className="text-primary">Jamba</span><span className="text-sidebar-foreground">HR</span></span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft
            className={cn(
              "h-4 w-4 transition-transform",
              collapsed && "rotate-180"
            )}
          />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {visibleNav.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(item.href));

            const badgeKey = BADGE_MAP[item.href];
            const badgeCount = badgeKey ? badges[badgeKey] : 0;
            const PLAN_RANK: Record<OrgPlan, number> = { starter: 0, growth: 1, business: 2, custom: 2 };
            const isLocked = !!item.requiredPlan && PLAN_RANK[plan] < PLAN_RANK[item.requiredPlan];

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : isLocked
                      ? "text-sidebar-foreground/40 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground/60"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                  title={collapsed ? item.title : undefined}
                >
                  <span className="relative shrink-0">
                    <Icon className="h-[18px] w-[18px]" />
                    {badgeCount > 0 && collapsed && !isLocked && (
                      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
                        {badgeCount > 9 ? "9+" : badgeCount}
                      </span>
                    )}
                  </span>
                  {!collapsed && <span>{item.title}</span>}
                  {!collapsed && isLocked && (
                    <Lock className="ml-auto h-3.5 w-3.5 text-sidebar-foreground/30" />
                  )}
                  {!collapsed && !isLocked && badgeCount > 0 && (
                    <span className="ml-auto rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-destructive-foreground">
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User */}
      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: "h-8 w-8",
              },
            }}
          >
            <UserButton.MenuItems>
              <UserButton.Link
                label="My Profile"
                labelIcon={<UserCircle className="h-4 w-4" />}
                href="/dashboard/profile"
              />
              <UserButton.Link
                label="Set or change password"
                labelIcon={<KeyRound className="h-4 w-4" />}
                href="/account/security"
              />
              <UserButton.Link
                label="My Feedback"
                labelIcon={<MessageCircle className="h-4 w-4" />}
                href="/dashboard/feedback"
              />
              <UserButton.Action
                label="Send feedback"
                labelIcon={<Bug className="h-4 w-4" />}
                onClick={() => window.dispatchEvent(new Event(OPEN_FEEDBACK_EVENT))}
              />
            </UserButton.MenuItems>
          </UserButton>
          {!collapsed && (
            <span className="text-sm text-sidebar-foreground/70 truncate">
              Account
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}
