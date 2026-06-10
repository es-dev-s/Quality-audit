"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/primitives/button";
import { Badge } from "@/components/primitives/badge";
import { useToast } from "@/components/primitives/toast";
import { RoleFormDialog } from "@/components/admin/role-form-dialog";
import { deleteRole } from "@/lib/actions/admin";

type Role = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  _count: { users: number; scopes: number };
};

type RolesTableProps = {
  roles: Role[];
  embedded?: boolean;
};

export function RolesTable({ roles, embedded = false }: RolesTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  function handleDelete(roleId: string) {
    if (!confirm("Are you sure you want to delete this role?")) return;

    startTransition(async () => {
      const result = await deleteRole(roleId);
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      toast("Role deleted");
      router.refresh();
    });
  }

  return (
    <>
      <div className="admin-section-head">
        {!embedded && (
          <div>
            <h2 className="admin-section-head__title">All Roles</h2>
            <p className="admin-section-head__desc">
              Define roles and assign scopes (scopes coming soon)
            </p>
          </div>
        )}
        {embedded && (
          <p className="admin-section-head__desc">
            Roles control what users can access. Scopes can be added later.
          </p>
        )}
        <Button
          onClick={() => {
            setEditingRole(null);
            setDialogOpen(true);
          }}
        >
          <Plus size={16} />
          Add Role
        </Button>
      </div>

      <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Users</th>
              <th>Scopes</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {roles.length === 0 ? (
              <tr>
                <td colSpan={5} className="ui-table__empty">
                  No roles yet. Create your first role.
                </td>
              </tr>
            ) : (
              roles.map((role) => (
                <tr key={role.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 500 }}>{role.name}</span>
                      {role.isSystem && <Badge tone="accent">System</Badge>}
                    </div>
                    {role.description && (
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: "0.75rem",
                          color: "var(--color-muted-fg)",
                        }}
                      >
                        {role.description}
                      </p>
                    )}
                  </td>
                  <td>
                    <code className="ui-code">{role.slug}</code>
                  </td>
                  <td>{role._count.users}</td>
                  <td>{role._count.scopes}</td>
                  <td>
                    <div className="ui-table__actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingRole(role);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon"
                        disabled={isPending || role.isSystem}
                        onClick={() => handleDelete(role.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <RoleFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        role={editingRole}
      />
    </>
  );
}
