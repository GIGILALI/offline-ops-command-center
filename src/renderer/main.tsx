import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AlertTriangle,
  Clipboard,
  Copy,
  FileCode2,
  GitCompare,
  History,
  Info,
  ListChecks,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench
} from "lucide-react";
import { emptyKnowledgeBase } from "../shared/knowledge";
import { recommendCommands, renderTemplate, searchCommands } from "../shared/search";
import {
  CommandEntry,
  ConfigTemplate,
  KnowledgeBase,
  RecommendationInput,
  RiskLevel,
  Scenario,
  Vendor
} from "../shared/types";
import "./styles.css";

type View = "commands" | "scenarios" | "recommend" | "compare" | "templates" | "history";

const risks: Array<RiskLevel | "all"> = ["all", "low", "medium", "high", "critical"];
const networkVendors: Vendor[] = ["Huawei", "H3C", "Cisco"];

function uniqueOptions(values: string[]) {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

const navItems: Array<{ id: View; label: string; icon: React.ReactNode }> = [
  { id: "commands", label: "命令速查", icon: <Terminal size={18} /> },
  { id: "scenarios", label: "场景排障", icon: <ListChecks size={18} /> },
  { id: "recommend", label: "智能推荐", icon: <Sparkles size={18} /> },
  { id: "compare", label: "厂商对照", icon: <GitCompare size={18} /> },
  { id: "templates", label: "模板生成", icon: <FileCode2 size={18} /> },
  { id: "history", label: "最近复制", icon: <History size={18} /> }
];

const riskLabels: Record<RiskLevel, string> = {
  low: "低",
  medium: "中",
  high: "高",
  critical: "严重"
};

function App() {
  const [kb, setKb] = useState<KnowledgeBase>(emptyKnowledgeBase());
  const [errors, setErrors] = useState<string[]>([]);
  const [dataPath, setDataPath] = useState("");
  const [activeView, setActiveView] = useState<View>("commands");
  const [query, setQuery] = useState("");
  const [vendor, setVendor] = useState<Vendor | "all">("all");
  const [risk, setRisk] = useState<RiskLevel | "all">("all");
  const [selectedCommandId, setSelectedCommandId] = useState<string>("");
  const [copyHistory, setCopyHistory] = useState<string[]>([]);
  const [copyNotice, setCopyNotice] = useState("");
  const [recommendInput, setRecommendInput] = useState<RecommendationInput>({
    text: "OSPF 邻居 down，路由缺失",
    vendor: "all",
    deviceType: "all",
    category: "all",
    scenarioId: "all"
  });

  useEffect(() => {
    window.opsApi?.loadKnowledgeBase().then((result) => {
      setKb(result.data);
      setErrors(result.errors.map((error) => `${error.file}: ${error.message}`));
      setDataPath(result.dataPath);
      setSelectedCommandId(result.data.commands[0]?.id ?? "");
    });
  }, []);

  const commands = useMemo(() => searchCommands(kb.commands, query, vendor, risk), [kb.commands, query, vendor, risk]);
  const selectedCommand = kb.commands.find((command) => command.id === selectedCommandId) ?? commands[0];
  const recommendations = useMemo(() => recommendCommands(kb, recommendInput), [kb, recommendInput]);
  const vendors = useMemo<Array<Vendor | "all">>(() => ["all", ...uniqueOptions(kb.commands.map((command) => command.vendor)) as Vendor[]], [kb.commands]);

  const copyText = async (text: string, label = "内容") => {
    await window.opsApi?.copyText(text);
    setCopyHistory((current) => [text, ...current.filter((item) => item !== text)].slice(0, 30));
    setCopyNotice(`${label}已复制`);
    window.setTimeout(() => setCopyNotice(""), 1600);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <ShieldAlert size={28} />
          <div>
            <strong>离线运维指令库</strong>
            <span>Portable Command Center</span>
          </div>
        </div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={activeView === item.id ? "active" : ""}
              onClick={() => setActiveView(item.id)}
              title={item.label}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span>数据目录</span>
          <code>{dataPath || "加载中..."}</code>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="searchbox">
            <Search size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索命令、场景、标签、厂商关键字" />
          </div>
          <Select value={vendor} onChange={(value) => setVendor(value as Vendor | "all")} options={vendors} label="厂商" />
          <Select value={risk} onChange={(value) => setRisk(value as RiskLevel | "all")} options={risks} label="风险" />
        </header>

        {errors.length > 0 && (
          <section className="error-band">
            <AlertTriangle size={18} />
            <div>
              <strong>数据加载存在问题</strong>
              <span>{errors.join("；")}</span>
            </div>
          </section>
        )}

        {copyNotice && <div className="toast">{copyNotice}</div>}

        {activeView === "commands" && (
          <CommandsView commands={commands} selectedCommand={selectedCommand} onSelect={setSelectedCommandId} onCopy={copyText} />
        )}
        {activeView === "scenarios" && <ScenariosView scenarios={kb.scenarios} commands={kb.commands} onCopy={copyText} />}
        {activeView === "recommend" && (
          <RecommendView
            kb={kb}
            input={recommendInput}
            setInput={setRecommendInput}
            recommendations={recommendations}
            vendors={vendors}
            onCopy={copyText}
          />
        )}
        {activeView === "compare" && <CompareView kb={kb} onCopy={copyText} />}
        {activeView === "templates" && <TemplatesView templates={kb.templates} onCopy={copyText} />}
        {activeView === "history" && <HistoryView copyHistory={copyHistory} onCopy={copyText} />}
      </main>
    </div>
  );
}

function Select({ value, options, label, onChange }: { value: string; options: string[]; label: string; onChange: (value: string) => void }) {
  return (
    <label className="select-wrap">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "all" ? "全部" : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function CommandsView({
  commands,
  selectedCommand,
  onSelect,
  onCopy
}: {
  commands: CommandEntry[];
  selectedCommand?: CommandEntry;
  onSelect: (id: string) => void;
  onCopy: (text: string, label?: string) => void;
}) {
  return (
    <div className="split-view">
      <section className="list-pane">
        <div className="section-head">
          <h2>命令速查</h2>
          <span>{commands.length} 条</span>
        </div>
        <div className="command-list">
          {commands.map((command) => (
            <button key={command.id} className={selectedCommand?.id === command.id ? "command-row selected" : "command-row"} onClick={() => onSelect(command.id)}>
              <div>
                <strong>{command.title}</strong>
                <code>{command.command.split("\n")[0]}</code>
              </div>
              <RiskBadge risk={command.risk} />
            </button>
          ))}
        </div>
      </section>
      <section className="detail-pane">{selectedCommand && <CommandDetail command={selectedCommand} onCopy={onCopy} />}</section>
    </div>
  );
}

function CommandDetail({ command, reason, onCopy }: { command: CommandEntry; reason?: string; onCopy: (text: string, label?: string) => void }) {
  return (
    <article className="detail">
      <div className="detail-title">
        <div>
          <h1>{command.title}</h1>
          <p>{command.purpose}</p>
        </div>
        <div className="meta-line">
          <span>{command.vendor}</span>
          <span>{command.platform}</span>
          <RiskBadge risk={command.risk} />
        </div>
      </div>
      {reason && (
        <div className="reason">
          <Sparkles size={16} />
          <span>{reason}</span>
        </div>
      )}
      <CodeBlock title="命令" text={command.command} onCopy={() => onCopy(command.command, "命令")} />
      <div className="info-grid">
        <InfoBlock title="说明" items={[command.description]} />
        <InfoBlock title="参数" items={command.parameters} />
        <InfoBlock title="执行前检查" items={command.preChecks} />
        <InfoBlock title="风险提示" items={command.riskNotes} danger={command.risk === "high" || command.risk === "critical"} />
      </div>
      {command.rollback.length > 0 && (
        <CodeBlock title="回滚命令" text={command.rollback.join("\n")} onCopy={() => onCopy(command.rollback.join("\n"), "回滚命令")} tone="rollback" />
      )}
      <div className="tag-row">{command.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
    </article>
  );
}

function ScenariosView({ scenarios, commands, onCopy }: { scenarios: Scenario[]; commands: CommandEntry[]; onCopy: (text: string, label?: string) => void }) {
  const [selectedId, setSelectedId] = useState(scenarios[0]?.id ?? "");
  const scenario = scenarios.find((item) => item.id === selectedId) ?? scenarios[0];
  return (
    <div className="split-view">
      <section className="list-pane">
        <div className="section-head">
          <h2>场景排障</h2>
          <span>{scenarios.length} 个</span>
        </div>
        {scenarios.map((item) => (
          <button key={item.id} className={scenario?.id === item.id ? "scenario-row selected" : "scenario-row"} onClick={() => setSelectedId(item.id)}>
            <strong>{item.title}</strong>
            <span>{item.symptoms.join(" / ")}</span>
          </button>
        ))}
      </section>
      <section className="detail-pane">
        {scenario && (
          <article className="detail">
            <div className="detail-title">
              <div>
                <h1>{scenario.title}</h1>
                <p>{scenario.symptoms.join("、")}</p>
              </div>
              <span className="pill">{scenario.category}</span>
            </div>
            {scenario.steps.map((step, index) => (
              <section key={step.title} className="step">
                <h3>{index + 1}. {step.title}</h3>
                <p>{step.description}</p>
                <div className="mini-command-grid">
                  {step.commandIds.map((id) => {
                    const command = commands.find((item) => item.id === id);
                    return command ? <MiniCommand key={id} command={command} onCopy={onCopy} /> : null;
                  })}
                </div>
              </section>
            ))}
            <InfoBlock title="场景风险" items={scenario.riskNotes} danger />
            <InfoBlock title="回滚建议" items={scenario.rollbackAdvice} />
          </article>
        )}
      </section>
    </div>
  );
}

function RecommendView({
  kb,
  input,
  setInput,
  recommendations,
  vendors,
  onCopy
}: {
  kb: KnowledgeBase;
  input: RecommendationInput;
  setInput: (input: RecommendationInput) => void;
  recommendations: ReturnType<typeof recommendCommands>;
  vendors: Array<Vendor | "all">;
  onCopy: (text: string, label?: string) => void;
}) {
  const deviceTypes = useMemo(() => ["all", ...uniqueOptions(kb.scenarios.flatMap((scenario) => scenario.deviceTypes))], [kb.scenarios]);
  const categories = useMemo(
    () => ["all", ...uniqueOptions([...kb.commands.map((command) => command.category), ...kb.scenarios.map((scenario) => scenario.category)])],
    [kb.commands, kb.scenarios]
  );

  return (
    <div className="recommend-layout">
      <section className="recommend-panel">
        <div className="section-head">
          <h2>智能推荐命令</h2>
          <span>离线规则评分</span>
        </div>
        <textarea
          value={input.text}
          onChange={(event) => setInput({ ...input, text: event.target.value })}
          placeholder="输入故障描述，例如：华为交换机 OSPF 邻居 down，业务路由缺失"
        />
        <div className="filter-grid">
          <Select value={input.vendor} options={vendors} label="厂商" onChange={(value) => setInput({ ...input, vendor: value as Vendor | "all" })} />
          <Select value={input.deviceType} options={deviceTypes} label="设备" onChange={(value) => setInput({ ...input, deviceType: value })} />
          <Select value={input.category} options={categories} label="模块" onChange={(value) => setInput({ ...input, category: value })} />
          <label className="select-wrap">
            <span>场景</span>
            <select value={input.scenarioId} onChange={(event) => setInput({ ...input, scenarioId: event.target.value })}>
              <option value="all">全部</option>
              {kb.scenarios.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>{scenario.title}</option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="recommend-results">
        {recommendations.map((item) => (
          <CommandDetail key={item.command.id} command={item.command} reason={`评分 ${item.score}：${item.reasons.join("；")}`} onCopy={onCopy} />
        ))}
        {recommendations.length === 0 && <EmptyState text="输入故障描述或选择场景后，将在本地知识库中推荐命令。" />}
      </section>
    </div>
  );
}

function CompareView({ kb, onCopy }: { kb: KnowledgeBase; onCopy: (text: string, label?: string) => void }) {
  return (
    <div className="content-flow">
      <div className="section-head">
        <h2>厂商命令对照</h2>
        <span>{kb.vendorMaps.length} 组</span>
      </div>
      {kb.vendorMaps.map((item) => (
        <section key={item.id} className="compare-band">
          <div className="compare-title">
            <h3>{item.intent}</h3>
            <span>{item.category}</span>
          </div>
          <div className="vendor-columns">
            {uniqueOptions([...networkVendors, ...Object.keys(item.commands)]).map((vendor) => (
              <div className="vendor-col" key={vendor}>
                <strong>{vendor}</strong>
                {(item.commands[vendor as Vendor] ?? []).map((id) => {
                  const command = kb.commands.find((entry) => entry.id === id);
                  return command ? <MiniCommand key={id} command={command} onCopy={onCopy} /> : null;
                })}
              </div>
            ))}
          </div>
          <InfoBlock title="注意事项" items={item.notes} />
        </section>
      ))}
    </div>
  );
}

function TemplatesView({ templates, onCopy }: { templates: ConfigTemplate[]; onCopy: (text: string, label?: string) => void }) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id ?? "");
  const selected = templates.find((template) => template.id === selectedId) ?? templates[0];
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => setValues({}), [selectedId]);
  const rendered = selected ? renderTemplate(selected, values) : { config: "", rollback: "" };

  return (
    <div className="split-view">
      <section className="list-pane">
        <div className="section-head">
          <h2>配置模板</h2>
          <span>{templates.length} 个</span>
        </div>
        {templates.map((template) => (
          <button key={template.id} className={selected?.id === template.id ? "scenario-row selected" : "scenario-row"} onClick={() => setSelectedId(template.id)}>
            <strong>{template.title}</strong>
            <span>{template.vendor} / {template.category}</span>
          </button>
        ))}
      </section>
      <section className="detail-pane">
        {selected && (
          <article className="detail">
            <div className="detail-title">
              <div>
                <h1>{selected.title}</h1>
                <p>{selected.description}</p>
              </div>
              <RiskBadge risk={selected.risk} />
            </div>
            <div className="variable-grid">
              {selected.variables.map((variable) => (
                <label key={variable.name}>
                  <span>{variable.label}</span>
                  <input
                    value={values[variable.name] ?? variable.defaultValue}
                    onChange={(event) => setValues({ ...values, [variable.name]: event.target.value })}
                  />
                </label>
              ))}
            </div>
            <InfoBlock title="风险提示" items={selected.riskNotes} danger={selected.risk === "high" || selected.risk === "critical"} />
            <CodeBlock title="生成配置" text={rendered.config} onCopy={() => onCopy(rendered.config, "生成配置")} />
            <CodeBlock title="回滚配置" text={rendered.rollback} onCopy={() => onCopy(rendered.rollback, "回滚配置")} tone="rollback" />
          </article>
        )}
      </section>
    </div>
  );
}

function HistoryView({ copyHistory, onCopy }: { copyHistory: string[]; onCopy: (text: string, label?: string) => void }) {
  return (
    <div className="content-flow">
      <div className="section-head">
        <h2>最近复制</h2>
        <span>{copyHistory.length} 条</span>
      </div>
      {copyHistory.length === 0 && <EmptyState text="复制过的命令、模板和回滚配置会显示在这里。" />}
      {copyHistory.map((text, index) => (
        <CodeBlock key={`${text}-${index}`} title={`记录 ${index + 1}`} text={text} onCopy={() => onCopy(text, "历史记录")} />
      ))}
    </div>
  );
}

function MiniCommand({ command, onCopy }: { command: CommandEntry; onCopy: (text: string, label?: string) => void }) {
  return (
    <div className="mini-command">
      <div>
        <strong>{command.title}</strong>
        <code>{command.command.split("\n")[0]}</code>
      </div>
      <button onClick={() => onCopy(command.command, "命令")} title="复制命令"><Copy size={16} /></button>
    </div>
  );
}

function CodeBlock({ title, text, tone, onCopy }: { title: string; text: string; tone?: "rollback"; onCopy: () => void }) {
  return (
    <section className={tone === "rollback" ? "code-block rollback" : "code-block"}>
      <div className="code-title">
        <strong>{title}</strong>
        <button onClick={onCopy} title={`复制${title}`}><Clipboard size={16} />复制</button>
      </div>
      <pre>{text || "无"}</pre>
    </section>
  );
}

function InfoBlock({ title, items, danger }: { title: string; items: string[]; danger?: boolean }) {
  return (
    <section className={danger ? "info-block danger" : "info-block"}>
      <h3>{danger ? <AlertTriangle size={16} /> : <Info size={16} />}{title}</h3>
      <ul>{items.length > 0 ? items.map((item) => <li key={item}>{item}</li>) : <li>无</li>}</ul>
    </section>
  );
}

function RiskBadge({ risk }: { risk: RiskLevel }) {
  return <span className={`risk ${risk}`}>{riskLabels[risk]}</span>;
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <Wrench size={28} />
      <span>{text}</span>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
