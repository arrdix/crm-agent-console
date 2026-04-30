import { publicProcedure, router } from "@/server/trpc";

export const integrationsRouter = router({
  list: publicProcedure.query(() => {
    // TODO: Implement integration sync using tRPC + external APIs
    return [];
  }),
});
