import { publicProcedure, router } from "@/server/trpc";

export const teamRouter = router({
  list: publicProcedure.query(() => {
    // TODO: Implement staff analytics using tRPC + Drizzle
    return [];
  }),
});
