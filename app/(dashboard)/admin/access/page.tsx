import { PageFrame } from "@/components/dashboard/page-frame";
import { AccessManagement } from "@/components/admin/access-management";
import { getRoles, getUsers } from "@/lib/actions/admin";

export default async function AdminAccessPage() {
  const [users, roles] = await Promise.all([getUsers(), getRoles()]);

  return (
    <PageFrame
      title="Access Management"
      description="Create roles, manage users, and assign access in one place"
    >
      <AccessManagement users={users} roles={roles} />
    </PageFrame>
  );
}
