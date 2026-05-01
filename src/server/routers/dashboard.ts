import { z } from "zod";
import { getDashboardAnalyticsForOrganization } from "@/lib/dashboard";
import { publicProcedure, router } from "@/server/trpc";

export const dashboardRouter = router({
  analytics: publicProcedure
    .input(z.object({ organizationId: z.string().uuid() }))
    .query(({ input }) => getDashboardAnalyticsForOrganization(input.organizationId)),
});
