// Mirrors TEXT_LIMITS in the API (src/common/validation/text-limits.ts). The
// API is the real check; these just stop the user typing past it.
export const TEXT_LIMITS = {
  goal: 6000,
  answer: 3000,
  conversationMessage: 3000,
  replanReason: 2000,
} as const;
