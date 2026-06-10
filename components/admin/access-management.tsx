"use client";

import { useState } from "react";
import { UsersTable } from "@/components/admin/users-table";
import { RolesTable } from "@/components/admin/roles-table";

type RoleOption = {
  id: string;
  name: string;
  slug: string;
};

type User = {
  id: string;
  name: string | null;
  email: string;
  roleId: string;
  role: RoleOption;
  createdAt: Date;
};

type Role = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  _count: { users: number; scopes: number };
};

type AccessManagementProps = {
  users: User[];
  roles: Role[];
};

export function AccessManagement({ users, roles }: AccessManagementProps) {
  const [tab, setTab] = useState<"users" | "roles">("users");

  const roleOptions: RoleOption[] = roles.map(({ id, name, slug }) => ({
    id,
    name,
    slug,
  }));

  return (
    <div>
      <div className="access-tabs" role="tablist" aria-label="Access management">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "users"}
          className={tab === "users" ? "access-tabs__btn access-tabs__btn--active" : "access-tabs__btn"}
          onClick={() => setTab("users")}
        >
          Users
          <span className="access-tabs__count">{users.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "roles"}
          className={tab === "roles" ? "access-tabs__btn access-tabs__btn--active" : "access-tabs__btn"}
          onClick={() => setTab("roles")}
        >
          Roles
          <span className="access-tabs__count">{roles.length}</span>
        </button>
      </div>

      <div role="tabpanel" hidden={tab !== "users"}>
        {tab === "users" && (
          <UsersTable users={users} roles={roleOptions} embedded />
        )}
      </div>

      <div role="tabpanel" hidden={tab !== "roles"}>
        {tab === "roles" && <RolesTable roles={roles} embedded />}
      </div>
    </div>
  );
}
