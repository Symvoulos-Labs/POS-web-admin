import { adminGet, adminPatch } from "../api";

export interface EnterpriseSettings {
  legalName: string;
  taxRegistrationNumber: string;
  hqAddress: string;
  currencySymbol: string;
}

export function fetchSettings(): Promise<EnterpriseSettings> {
  return adminGet<EnterpriseSettings>("settings");
}

export function updateSettings(body: Partial<EnterpriseSettings>): Promise<EnterpriseSettings> {
  return adminPatch<EnterpriseSettings>("settings", body);
}
