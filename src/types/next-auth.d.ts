import "next-auth";

declare module "next-auth" {
  type UserRole = "user" | "superadmin";

  interface Session {
    user?: {
      id: string;
      role: UserRole;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    role: UserRole;
  }
}
