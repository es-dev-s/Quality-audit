"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { SUPERADMIN_ROLE_SLUG } from "@/lib/constants";

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  roleId: z.string().min(1, "Role is required"),
});

const updateUserSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.email("Invalid email"),
  password: z.string().optional(),
  roleId: z.string().min(1, "Role is required"),
});

const createRoleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  description: z.string().optional(),
});

const updateRoleSchema = createRoleSchema.extend({
  id: z.string(),
});

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getUsers() {
  await requireSuperAdmin();
  return prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRoles() {
  await requireSuperAdmin();
  return prisma.role.findMany({
    include: {
      _count: { select: { users: true, scopes: true } },
      scopes: { include: { scope: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRolesForSelect() {
  await requireSuperAdmin();
  return prisma.role.findMany({
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
}

export async function createUser(formData: FormData) {
  await requireSuperAdmin();

  const parsed = createUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleId: formData.get("roleId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "A user with this email already exists" };
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      password: hashedPassword,
      roleId: parsed.data.roleId,
    },
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
  return { success: true };
}

export async function updateUser(formData: FormData) {
  await requireSuperAdmin();

  const parsed = updateUserSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password") || undefined,
    roleId: formData.get("roleId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: { email, NOT: { id: parsed.data.id } },
  });
  if (existing) {
    return { error: "A user with this email already exists" };
  }

  const data: {
    name: string;
    email: string;
    roleId: string;
    password?: string;
  } = {
    name: parsed.data.name,
    email,
    roleId: parsed.data.roleId,
  };

  if (parsed.data.password) {
    data.password = await bcrypt.hash(parsed.data.password, 12);
  }

  await prisma.user.update({
    where: { id: parsed.data.id },
    data,
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
  return { success: true };
}

export async function deleteUser(userId: string) {
  await requireSuperAdmin();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true },
  });

  if (!user) {
    return { error: "User not found" };
  }

  if (user.role.slug === SUPERADMIN_ROLE_SLUG) {
    const superAdminCount = await prisma.user.count({
      where: { role: { slug: SUPERADMIN_ROLE_SLUG } },
    });
    if (superAdminCount <= 1) {
      return { error: "Cannot delete the last superadmin user" };
    }
  }

  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
  return { success: true };
}

export async function createRole(formData: FormData) {
  await requireSuperAdmin();

  const name = String(formData.get("name") ?? "");
  const slugInput = String(formData.get("slug") ?? "");
  const slug = slugInput || slugify(name);

  const parsed = createRoleSchema.safeParse({
    name,
    slug,
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.role.findFirst({
    where: {
      OR: [{ name: parsed.data.name }, { slug: parsed.data.slug }],
    },
  });
  if (existing) {
    return { error: "A role with this name or slug already exists" };
  }

  await prisma.role.create({
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description,
    },
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/roles");
  return { success: true };
}

export async function updateRole(formData: FormData) {
  await requireSuperAdmin();

  const name = String(formData.get("name") ?? "");
  const slugInput = String(formData.get("slug") ?? "");
  const slug = slugInput || slugify(name);

  const parsed = updateRoleSchema.safeParse({
    id: formData.get("id"),
    name,
    slug,
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const role = await prisma.role.findUnique({ where: { id: parsed.data.id } });
  if (!role) {
    return { error: "Role not found" };
  }

  if (role.isSystem && parsed.data.slug !== role.slug) {
    return { error: "System role slug cannot be changed" };
  }

  const existing = await prisma.role.findFirst({
    where: {
      OR: [{ name: parsed.data.name }, { slug: parsed.data.slug }],
      NOT: { id: parsed.data.id },
    },
  });
  if (existing) {
    return { error: "A role with this name or slug already exists" };
  }

  await prisma.role.update({
    where: { id: parsed.data.id },
    data: {
      name: parsed.data.name,
      slug: role.isSystem ? role.slug : parsed.data.slug,
      description: parsed.data.description,
    },
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/roles");
  return { success: true };
}

export async function deleteRole(roleId: string) {
  await requireSuperAdmin();

  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: { _count: { select: { users: true } } },
  });

  if (!role) {
    return { error: "Role not found" };
  }

  if (role.isSystem) {
    return { error: "System roles cannot be deleted" };
  }

  if (role._count.users > 0) {
    return { error: "Cannot delete a role that is assigned to users" };
  }

  await prisma.role.delete({ where: { id: roleId } });
  revalidatePath("/admin/access");
  revalidatePath("/admin/roles");
  return { success: true };
}

export async function signOutAction() {
  const { signOut } = await import("@/lib/auth");
  await signOut({ redirectTo: "/login" });
}
