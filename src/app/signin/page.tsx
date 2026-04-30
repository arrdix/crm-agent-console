import { Cpu } from "lucide-react";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { getPostSignInPath } from "@/lib/current-company";

export default async function SigninPage() {
  const targetPath = await getPostSignInPath();

  if (targetPath !== "/signin") {
    redirect(targetPath);
  }

  async function signInWithGoogle() {
    "use server";

    await signIn("google", { redirectTo: "/onboarding" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 text-[var(--text)]">
      <section className="w-full max-w-[380px] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_20px_80px_var(--shadow-ring)]">
        <div className="mb-8 flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-[7px] bg-[var(--accent)] text-[var(--accent-contrast)]">
            <Cpu className="size-4" strokeWidth={2} />
          </span>
          <span className="text-base font-bold">
            Aura<span className="text-[var(--accent)]">.</span>
          </span>
        </div>

        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-normal">Sign in to Aura</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Sign in with Google to continue to your company console.</p>
        </div>

        <form action={signInWithGoogle}>
          <Button
            type="submit"
            variant="soft"
            icon={<Cpu className="size-4" />}
            className="h-11 w-full border border-[var(--border)] bg-[var(--surface-raised)] text-sm"
          >
            Sign in with Google
          </Button>
        </form>
      </section>
    </main>
  );
}
