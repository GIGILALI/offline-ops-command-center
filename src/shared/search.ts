import { CommandEntry, ConfigTemplate, KnowledgeBase, RecommendationInput, RecommendationResult, Vendor } from "./types";

const riskScore = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
};

export function includesText(value: string | string[], query: string) {
  const source = Array.isArray(value) ? value.join(" ") : value;
  return source.toLowerCase().includes(query.trim().toLowerCase());
}

export function searchCommands(commands: CommandEntry[], query: string, vendor: Vendor | "all", risk: string) {
  const normalized = query.trim().toLowerCase();
  return commands
    .filter((command) => vendor === "all" || command.vendor === vendor)
    .filter((command) => risk === "all" || command.risk === risk)
    .map((command) => {
      if (!normalized) return { command, score: command.weight ?? 1 };
      let score = 0;
      if (command.title.toLowerCase().includes(normalized)) score += 80;
      if (command.command.toLowerCase().includes(normalized)) score += 70;
      if (command.tags.some((tag) => tag.toLowerCase().includes(normalized))) score += 45;
      if (command.purpose.toLowerCase().includes(normalized)) score += 35;
      if (command.description.toLowerCase().includes(normalized)) score += 20;
      if (command.category.toLowerCase().includes(normalized)) score += 15;
      return { command, score };
    })
    .filter((item) => !normalized || item.score > 0)
    .sort((a, b) => b.score - a.score || riskScore[b.command.risk] - riskScore[a.command.risk])
    .map((item) => item.command);
}

export function recommendCommands(kb: KnowledgeBase, input: RecommendationInput): RecommendationResult[] {
  const text = input.text.trim().toLowerCase();
  const words = text.split(/[\s,，。；;:/\\|]+/).filter(Boolean);
  const commandScores = new Map<string, RecommendationResult>();

  const addScore = (command: CommandEntry, score: number, reason: string) => {
    if (input.vendor !== "all" && command.vendor !== input.vendor) return;
    if (input.category !== "all" && command.category !== input.category) return;
    const current = commandScores.get(command.id) ?? { command, score: 0, reasons: [] };
    current.score += score;
    if (!current.reasons.includes(reason)) current.reasons.push(reason);
    commandScores.set(command.id, current);
  };

  kb.recommendationRules.forEach((rule) => {
    let ruleScore = rule.priority;
    const reasons: string[] = [];
    const keywordHits = rule.keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
    if (keywordHits.length > 0) {
      ruleScore += keywordHits.length * 28;
      reasons.push(`匹配关键词：${keywordHits.join("、")}`);
    }
    if (input.vendor !== "all" && rule.vendors.includes(input.vendor)) {
      ruleScore += 22;
      reasons.push(`匹配厂商：${input.vendor}`);
    }
    if (input.deviceType !== "all" && rule.deviceTypes.includes(input.deviceType)) {
      ruleScore += 18;
      reasons.push(`匹配设备类型：${input.deviceType}`);
    }
    if (input.category !== "all" && rule.categories.includes(input.category)) {
      ruleScore += 20;
      reasons.push(`匹配模块：${input.category}`);
    }
    if (input.scenarioId !== "all" && rule.scenarioIds.includes(input.scenarioId)) {
      ruleScore += 45;
      reasons.push("匹配当前排障场景");
    }
    if (keywordHits.length === 0 && input.scenarioId === "all" && input.category === "all") return;

    rule.commandIds
      .map((id) => kb.commands.find((command) => command.id === id))
      .filter((command): command is CommandEntry => Boolean(command))
      .forEach((command) => addScore(command, ruleScore + (command.weight ?? 0), reasons.concat(rule.reason).join(" + ")));
  });

  kb.commands.forEach((command) => {
    if (input.scenarioId !== "all" && command.scenarios.includes(input.scenarioId)) {
      addScore(command, 34, "命令关联当前排障场景");
    }
    const tagHits = command.tags.filter((tag) => words.some((word) => tag.toLowerCase().includes(word) || word.includes(tag.toLowerCase())));
    if (tagHits.length > 0) {
      addScore(command, tagHits.length * 12, `匹配命令标签：${tagHits.join("、")}`);
    }
    if (text && command.description.toLowerCase().includes(text)) {
      addScore(command, 10, "描述与输入内容相近");
    }
  });

  return Array.from(commandScores.values())
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || (b.command.weight ?? 0) - (a.command.weight ?? 0))
    .slice(0, 12);
}

export function renderTemplate(template: ConfigTemplate, values: Record<string, string>) {
  const apply = (source: string) =>
    template.variables.reduce((result, variable) => {
      const value = values[variable.name] || variable.defaultValue || "";
      return result.split(`{{${variable.name}}}`).join(value);
    }, source);

  return {
    config: apply(template.template),
    rollback: apply(template.rollbackTemplate)
  };
}
