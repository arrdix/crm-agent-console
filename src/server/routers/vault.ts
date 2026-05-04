import { z } from "zod";
import { indexKnowledgeForOrganization, knowledgeTypeSchema, listKnowledgeSources } from "@/lib/knowledge-vault";
import { publicProcedure, router } from "@/server/trpc";

export const vaultRouter = router({
  sources: publicProcedure
    .input(z.object({ organizationId: z.string().uuid() }))
    .query(({ input }) => listKnowledgeSources(input.organizationId)),
  upload: publicProcedure
    .input(
      z.object({
        organizationId: z.string().uuid(),
        knowledgeType: knowledgeTypeSchema,
        sourceName: z.string().min(1).max(240),
        text: z.string().min(1),
      }),
    )
    .mutation(({ input }) => indexKnowledgeForOrganization(input)),
});
