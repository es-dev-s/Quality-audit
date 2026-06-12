"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  PhoneCall,
  Plus,
  ScrollText,
  Settings,
  Shield,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isSuperAdmin } from "@/lib/rbac";
import { useDashboardShell } from "@/components/dashboard/shell";

const mainNav = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Audit Logs", href: "/audit-logs", icon: ScrollText },
  { title: "Import", href: "/import", icon: Upload },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "Reports", href: "/reports", icon: FileText },
  { title: "Settings", href: "/settings", icon: Settings },
];

const formNav = [
  {
    title: "Audit Form",
    href: "/forms/audit",
    meta: "Score an interaction",
    icon: PhoneCall,
  },
];

const adminNav = [
  { title: "Access", href: "/admin/access", icon: Shield },
];

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  childActive,
  collapsed,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  active: boolean;
  childActive?: boolean;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={cn(
        "dashboard-nav-link",
        active && "dashboard-nav-link--active",
        childActive && "dashboard-nav-link--child-active",
        collapsed && "dashboard-nav-link--collapsed"
      )}
    >
      <Icon size={18} />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
}

function FormSubLink({
  href,
  label,
  meta,
  icon: Icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  meta: string;
  icon: React.ComponentType<{ size?: number }>;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn("forms-nav-sub-link", active && "forms-nav-sub-link--active")}
    >
      <Icon size={15} aria-hidden />
      <span className="forms-nav-sub-link__text">
        <span className="forms-nav-sub-link__label">{label}</span>
        <span className="forms-nav-sub-link__meta">{meta}</span>
      </span>
    </Link>
  );
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, collapsed, closeMobile } = useDashboardShell();
  const showAdmin = isSuperAdmin(user.role);
  const formsActive = pathname.startsWith("/forms");

  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        className="dashboard-overlay"
        onClick={closeMobile}
      />
      <aside className="dashboard-sidebar">
        <div
          className={cn(
            "dashboard-sidebar__brand",
            collapsed && "dashboard-sidebar__brand--collapsed"
          )}
        >
          <Link href="/dashboard" onClick={closeMobile} className="dashboard-sidebar__logo">
            QA
          </Link>
          {!collapsed && (
            <div className="dashboard-sidebar__brand-text">
              <p className="dashboard-sidebar__brand-name">Quality Audit</p>
              <p className="dashboard-sidebar__brand-sub">Admin Platform</p>
            </div>
          )}
        </div>

        <nav className="dashboard-sidebar__nav">
          <div>
            {!collapsed && (
              <p className="dashboard-sidebar__section-label">Main</p>
            )}
            <div className="dashboard-sidebar__links">
              {mainNav.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  label={item.title}
                  icon={item.icon}
                  active={pathname === item.href}
                  collapsed={collapsed}
                  onNavigate={closeMobile}
                />
              ))}
            </div>
          </div>

          <div>
            {!collapsed && (
              <p className="dashboard-sidebar__section-label">Forms</p>
            )}
            <div className="forms-nav-group">
              <div className="dashboard-sidebar__links">
                <NavLink
                  href="/forms"
                  label="Forms"
                  icon={ClipboardList}
                  active={pathname === "/forms"}
                  childActive={formsActive && pathname !== "/forms"}
                  collapsed={collapsed}
                  onNavigate={closeMobile}
                />
              </div>
              {!collapsed && (
                <div className="forms-nav-sub">
                  {formNav.map((item) => (
                    <FormSubLink
                      key={item.href}
                      href={item.href}
                      label={item.title}
                      meta={item.meta}
                      icon={item.icon}
                      active={
                        pathname === item.href ||
                        pathname.startsWith(`${item.href}/`)
                      }
                      onNavigate={closeMobile}
                    />
                  ))}
                  {showAdmin && (
                    <Link
                      href="/forms/templates?new=1"
                      onClick={closeMobile}
                      className={cn(
                        "forms-nav-create",
                        pathname.startsWith("/forms/templates") &&
                          "forms-nav-create--active"
                      )}
                    >
                      <Plus size={15} aria-hidden />
                      <span className="forms-nav-create__text">
                        <span className="forms-nav-create__label">
                          Create template
                        </span>
                        <span className="forms-nav-create__meta">
                          Build & assign to roles
                        </span>
                      </span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {showAdmin && (
            <div>
              {!collapsed && (
                <p className="dashboard-sidebar__section-label">Administration</p>
              )}
              <div className="dashboard-sidebar__links">
                {adminNav.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    label={item.title}
                    icon={item.icon}
                    active={pathname.startsWith(item.href)}
                    collapsed={collapsed}
                    onNavigate={closeMobile}
                  />
                ))}
              </div>
            </div>
          )}
        </nav>

        {!collapsed && (
          <div className="dashboard-sidebar__footer">
            <div className="dashboard-sidebar__role-card">
              <p className="dashboard-sidebar__role-name">{user.role.name}</p>
              <p className="dashboard-sidebar__role-slug">
                {user.role.slug.replace("-", " ")}
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
