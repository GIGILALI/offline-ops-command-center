import {
  CommandEntry,
  ConfigTemplate,
  DataError,
  KnowledgeBase,
  RecommendationRule,
  RiskLevel,
  Scenario,
  VendorMapItem
} from "./types";

const risks: RiskLevel[] = ["low", "medium", "high", "critical"];

export const emptyKnowledgeBase = (): KnowledgeBase => ({
  commands: [],
  scenarios: [],
  vendorMaps: [],
  templates: [],
  recommendationRules: []
});

export const requiredFiles = [
  "commands.json",
  "scenarios.json",
  "vendor-map.json",
  "templates.json",
  "recommendation-rules.json"
] as const;

export function validateKnowledgeBase(data: KnowledgeBase): DataError[] {
  const errors: DataError[] = [];
  const commandIds = new Set(data.commands.map((command) => command.id));
  const scenarioIds = new Set(data.scenarios.map((scenario) => scenario.id));

  data.commands.forEach((command, index) => {
    if (!command.id || !command.title || !command.command) {
      errors.push({ file: "commands.json", message: `第 ${index + 1} 条命令缺少 id、title 或 command。` });
    }
    if (!risks.includes(command.risk)) {
      errors.push({ file: "commands.json", message: `${command.id} 的风险等级无效：${command.risk}` });
    }
  });

  data.scenarios.forEach((scenario) => {
    scenario.recommendedCommandIds.forEach((id) => {
      if (!commandIds.has(id)) {
        errors.push({ file: "scenarios.json", message: `${scenario.id} 引用了不存在的命令：${id}` });
      }
    });
    scenario.steps.forEach((step) => {
      step.commandIds.forEach((id) => {
        if (!commandIds.has(id)) {
          errors.push({ file: "scenarios.json", message: `${scenario.id} 的步骤引用了不存在的命令：${id}` });
        }
      });
    });
  });

  data.vendorMaps.forEach((item) => {
    Object.values(item.commands).flat().forEach((id) => {
      if (!commandIds.has(id)) {
        errors.push({ file: "vendor-map.json", message: `${item.id} 引用了不存在的命令：${id}` });
      }
    });
  });

  data.templates.forEach((template) => {
    if (!risks.includes(template.risk)) {
      errors.push({ file: "templates.json", message: `${template.id} 的风险等级无效：${template.risk}` });
    }
  });

  data.recommendationRules.forEach((rule) => {
    rule.commandIds.forEach((id) => {
      if (!commandIds.has(id)) {
        errors.push({ file: "recommendation-rules.json", message: `${rule.id} 引用了不存在的命令：${id}` });
      }
    });
    rule.scenarioIds.forEach((id) => {
      if (!scenarioIds.has(id)) {
        errors.push({ file: "recommendation-rules.json", message: `${rule.id} 引用了不存在的场景：${id}` });
      }
    });
  });

  return errors;
}

export function normalizeKnowledgeBase(raw: Partial<KnowledgeBase>): KnowledgeBase {
  return {
    commands: (raw.commands ?? []) as CommandEntry[],
    scenarios: (raw.scenarios ?? []) as Scenario[],
    vendorMaps: (raw.vendorMaps ?? []) as VendorMapItem[],
    templates: (raw.templates ?? []) as ConfigTemplate[],
    recommendationRules: (raw.recommendationRules ?? []) as RecommendationRule[]
  };
}
