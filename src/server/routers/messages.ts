import { z } from "zod";
import { publicProcedure, router } from "@/server/trpc";

export const messagesRouter = router({
  list: publicProcedure.query(() => {
    // TODO: Implement message fetching using tRPC + Drizzle
    return [];
  }),
  send: publicProcedure
    .input(z.object({ conversationId: z.string(), body: z.string() }))
    .mutation(() => {
      // TODO: Implement message sending using tRPC + WhatsApp Cloud API
      return { ok: true };
    }),
});
