export type Vendor = "Huawei" | "H3C" | "Cisco" | "MySQL" | "PostgreSQL" | "Redis";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface CommandEntry {
  id: string;
  title: string;
  command: string;
  vendor: Vendor;
  platform: string;
  category: string;
  purpose: string;
  description: string;
  parameters: string[];
  risk: RiskLevel;
  riskNotes: string[];
  preChecks: string[];
  rollback: string[];
  tags: string[];
  scenarios: string[];
  weight?: number;
}

export interface ScenarioStep {
  title: string;
  description: string;
  commandIds: string[];
}

export interface Scenario {
  id: string;
  title: string;
  symptoms: string[];
  category: string;
  deviceTypes: string[];
  tags: string[];
  steps: ScenarioStep[];
  riskNotes: string[];
  rollbackAdvice: string[];
  recommendedCommandIds: string[];
}

export interface VendorMapItem {
  id: string;
  intent: string;
  category: string;
  tags: string[];
  commands: Partial<Record<Vendor, string[]>>;
  notes: string[];
}

export interface TemplateVariable {
  name: string;
  label: string;
  defaultValue: string;
  required: boolean;
}

export interface ConfigTemplate {
  id: string;
  title: string;
  vendor: Vendor;
  category: string;
  description: string;
  variables: TemplateVariable[];
  template: string;
  rollbackTemplate: string;
  risk: RiskLevel;
  riskNotes: string[];
  tags: string[];
}

export interface RecommendationRule {
  id: string;
  title: string;
  keywords: string[];
  vendors: Vendor[];
  deviceTypes: string[];
  categories: string[];
  scenarioIds: string[];
  commandIds: string[];
  priority: number;
  reason: string;
}

export interface KnowledgeBase {
  commands: CommandEntry[];
  scenarios: Scenario[];
  vendorMaps: VendorMapItem[];
  templates: ConfigTemplate[];
  recommendationRules: RecommendationRule[];
}

export interface DataError {
  file: string;
  message: string;
}

export interface LoadResult {
  data: KnowledgeBase;
  errors: DataError[];
  dataPath: string;
}

export interface RecommendationInput {
  text: string;
  vendor: Vendor | "all";
  deviceType: string;
  category: string;
  scenarioId: string;
}

export interface RecommendationResult {
  command: CommandEntry;
  score: number;
  reasons: string[];
}
