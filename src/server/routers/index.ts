import { dashboardRouter } from "@/server/routers/dashboard";
import { integrationsRouter } from "@/server/routers/integrations";
import { leadsRouter } from "@/server/routers/leads";
import { messagesRouter } from "@/server/routers/messages";
import { teamRouter } from "@/server/routers/team";
import { vaultRouter } from "@/server/routers/vault";
import { router } from "@/server/trpc";

export const appRouter = router({
  dashboard: dashboardRouter,
  integrations: integrationsRouter,
  leads: leadsRouter,
  messages: messagesRouter,
  team: teamRouter,
  vault: vaultRouter,
});

export type AppRouter = typeof appRouter;
