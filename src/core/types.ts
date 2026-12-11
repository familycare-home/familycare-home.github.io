import type { DocType } from '../ingest/classify';
import type { Extraction } from '../ingest/ai';

export interface Base { id: string; kind: string; updatedAt: string; updatedBy: string; deleted?: boolean }

export interface PersonRecord extends Base {
  kind: 'person'; fullName: string; aliases: string[]; dob?: string;
  sex?: 'F' | 'M' | 'X'; relation: string; bloodGroup?: string;
  allergies: string[]; conditions: { name: string; since?: string; active: boolean }[];
  emergencyContacts: { name: string; phone: string }[];
}
export interface DocumentRecord extends Base {
  kind: 'document'; personId: string | null; docType: DocType; date: string | null;
  title: string; provider?: string; tags: string[];
  file: { path: string; name: string; mime: string; size: number; sha256: string };
  text: string; extraction?: Extraction; status: 'needs_review' | 'filed';
}
export interface PolicyRecord extends Base {
  kind: 'policy'; insurer: string; planName: string; policyNumber: string;
  policyType: 'individual' | 'floater' | 'group_employer' | 'government' | 'top_up' | 'critical_illness' | 'other';
  holderId: string; coveredIds: string[]; sumInsured: number; startDate: string; endDate: string;
  premium?: number; premiumDueDate?: string; tpa?: string; helpline?: string; nominee?: string;
  roomRentLimit?: string; coPayPercent?: number; waitingPeriods: { what: string; until: string }[];
  documentIds: string[];
}
export interface ClaimRecord extends Base {
  kind: 'claim'; policyId: string; personId: string; hospital: string; admitted?: string;
  claimed: number; approved?: number; status: 'planned' | 'submitted' | 'query' | 'approved' | 'rejected' | 'paid';
  documentIds: string[]; notes?: string;
}
export interface MedicationRecord extends Base {
  kind: 'medication'; personId: string; name: string; dose: string; frequency: string;
  start?: string; end?: string; prescribedBy?: string; documentId?: string;
}
export interface MemberRecord extends Base {
  kind: 'member'; name: string; role: 'editor' | 'viewer'; addedAt: string; tokenExpiresOn?: string;
}
export type VaultRecord = PersonRecord | DocumentRecord | PolicyRecord | ClaimRecord | MedicationRecord | MemberRecord;

export function daysUntil(isoDate: string, today: string): number {
  return Math.round((Date.parse(isoDate) - Date.parse(today)) / 86_400_000);
}
export function renewalStatus(p: Pick<PolicyRecord, 'endDate'>, today: string): 'expired' | 'due_soon' | 'active' {
  const d = daysUntil(p.endDate, today);
  return d < 0 ? 'expired' : d <= 45 ? 'due_soon' : 'active';
}
