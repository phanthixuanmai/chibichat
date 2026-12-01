import type { OllamaMessage } from '../personality/prompt'

export const CONTEXT_BUDGET_TOKENS = 3300 // 4096 trừ chỗ cho câu trả lời

// Tiếng Việt tốn token hơn tiếng Anh, ước lượng thận trọng 2.5 ký tự mỗi token.
export const estimateTokens = (text: string): number => Math.ceil(text.length / 2.5)

/** Giữ system prompt, bỏ dần tin nhắn cũ nhất cho đến khi vừa ngân sách (luôn giữ lại ít nhất 1 tin). */
export function fitToBudget(
  messages: OllamaMessage[],
  budget = CONTEXT_BUDGET_TOKENS
): OllamaMessage[] {
  const [system, ...rest] = messages
  const total = () =>
    estimateTokens(system.content) + rest.reduce((s, m) => s + estimateTokens(m.content) + 4, 0)
  while (rest.length > 1 && total() > budget) rest.shift()
  return [system, ...rest]
}
