/**
 * lib/domain/intake.ts
 * IntakeSpec domain — re-exports type from Zod schema (single source of truth).
 */

export type { IntakeSpecInput as IntakeSpec } from '@/lib/schemas/intake.schema';
export { IntakeSpecSchema, MEETINGOPS_SEED } from '@/lib/schemas/intake.schema';
