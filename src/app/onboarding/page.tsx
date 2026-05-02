import { redirect } from "next/navigation";
import { OnboardingView } from "@/components/views/onboarding-view";
import { getOwnedOrganization, requireCurrentUser } from "@/lib/current-company";

export default async function OnboardingPage() {
  const user = await requireCurrentUser();
  const organization = await getOwnedOrganization(user.id);

  if (organization) {
    redirect("/dashboard");
  }

  return <OnboardingView userName={user.name ?? user.email ?? "there"} />;
}
