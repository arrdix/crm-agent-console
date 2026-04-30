import { z } from "zod";
import { listLeadsForOrganization } from "@/lib/leads";
import { publicProcedure, router } from "@/server/trpc";

export const leadsRouter = router({
  list: publicProcedure
    .input(z.object({ organizationId: z.string().uuid() }))
    .query(({ input }) => listLeadsForOrganization(input.organizationId)),
});
