"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/primitives/button";
import { Badge } from "@/components/primitives/badge";
import { useToast } from "@/components/primitives/toast";
import { UserFormDialog } from "@/components/admin/user-form-dialog";
import { deleteUser } from "@/lib/actions/admin";

type Role = {
  id: string;
  name: string;
  slug: string;
};

type User = {
  id: string;
  name: string | null;
  email: string;
  roleId: string;
  role: Role;
  createdAt: Date;
};

type UsersTableProps = {
  users: User[];
  roles: Role[];
  embedded?: boolean;
};

export function UsersTable({ users, roles, embedded = false }: UsersTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  function handleDelete(userId: string) {
    if (!confirm("Are you sure you want to delete this user?")) return;

    startTransition(async () => {
      const result = await deleteUser(userId);
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      toast("User deleted");
      router.refresh();
    });
  }

  return (
    <>
      <div className="admin-section-head">
        {!embedded && (
          <div>
            <h2 className="admin-section-head__title">All Users</h2>
            <p className="admin-section-head__desc">
              Create users and assign them to roles
            </p>
          </div>
        )}
        {embedded && (
          <p className="admin-section-head__desc">
            Assign each user to a role defined in the Roles tab.
          </p>
        )}
        <Button
          onClick={() => {
            setEditingUser(null);
            setDialogOpen(true);
          }}
        >
          <Plus size={16} />
          Add User
        </Button>
      </div>

      <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="ui-table__empty">
                  No users yet. Create your first user.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td style={{ fontWeight: 500 }}>{user.name ?? "—"}</td>
                  <td>{user.email}</td>
                  <td>
                    <Badge>{user.role.name}</Badge>
                  </td>
                  <td>
                    <div className="ui-table__actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingUser(user);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon"
                        disabled={isPending}
                        onClick={() => handleDelete(user.id)}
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

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editingUser}
        roles={roles}
      />
    </>
  );
}
