import { z } from "zod";

export const agentReplySchema = z.object({
  messages: z.array(z.string().trim().min(1)).min(1).max(2),
});

export type AgentReplyOutput = z.infer<typeof agentReplySchema>;

export function replyMessagesToText(messages: string[]) {
  return messages.join("\n");
}
