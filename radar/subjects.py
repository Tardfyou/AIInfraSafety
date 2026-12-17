"""Bridge curated paths to recent papers by specific terms, without changing inbox ranking."""

from __future__ import annotations

import re
from datetime import date, timedelta

from .config import localday

MATCH = {
    "systems": r"scaling laws?|训练算力|基础设施测量|mlperf",
    "cloud": r"容器|Kubernetes|\bcluster manager\b|microvm|云原生",
    "compiler": r"GPU 内核|编译器|张量程序|cuda kernel|mlir|triton kernel",
    "parallel": r"分布式训练|并行训练|并行策略|distributed training|model parallel|data parallel",
    "cluster": r"GPU (?:集群|调度|cluster|scheduling)|集群调度|resource allocation",
    "communication": r"集合通信|梯度压缩|all[- ]?reduce|collective communication",
    "moe": r"专家混合|混合专家|moe\b|mixture.of.experts|expert routing",
    "resilience": r"训练故障|静默错误|训练中断|检查点|checkpoint|fault tolerance|silent error",
    "serving": r"服务调度|推理调度|推理服务|LLM serving|inference serving|disaggregated inference",
    "kv": r"KV[- ]?(?:Cache|缓存|隔离)|前缀缓存|键值缓存|prefix cach|缓存争用|缓存感知",
    "decode": r"推测解码|投机解码|speculative (?:decoding|sampling|corpora)|flashattention",
    "adapters": r"LoRA|低秩适配|模型量化|量化部署|low.rank adaptation|quantization",
    "retrieval": r"向量(?:索引|检索|数据库)|检索增强|retrieval.augmented|vector (?:index|database)|\bRAG\b",
    "confidential": r"机密计算|机密推理|可信执行|secure enclave|confidential|trusted execution|\bTEE\b",
    "private-inference": r"私有推理|隐私推理|保密推理|secure (?:neural network )?inference|private inference|privacy.preserving inference",
    "verification": r"可验证(?:推理|训练|计算)|训练完整性|推理验证|verifiable (?:inference|training)|training integrity",
    "isolation": r"共享 GPU|跨租户|侧信道|多租户|side.channel|cross.tenant|multi.tenant|cache sharing",
    "dp": r"差分隐私|隐私预算|differential privacy|DP-SGD|differentially private",
    "federated": r"联邦学习|联邦训练|安全聚合|federated|secure aggregation",
    "lineage": r"数据来源|数据溯源|语料许可|dataset licens|data provenance|model lineage|model cards",
    "operations": r"分布漂移|生产机器学习|模型监控|MLOps|distribution shift|model monitoring",
    "release": r"供应链|模型发布|软件签名|supply chain|code signing",
    "artifacts": r"模型制品|模型登记|模型文件|反序列化|safetensors|serialization|AI BOM|model artifacts?",
    "attribution": r"训练数据归因|训练数据去重|数据选择|data attribution|training data influence|data deduplication",
    "erasure": r"机器遗忘|模型遗忘|数据删除|unlearning|data deletion",
    "watermark": r"水印|模型指纹|内容溯源|watermark|model fingerprint",
    "certification": r"鲁棒性验证|认证鲁棒性|模型验证|robustness verification|certified robustness",
    "sanitization": r"后门|投毒|数据清洗|backdoor|poisoning|data sanitization",
    "agency": r"智能体架构|智能体框架|agent architecture|agent framework|agentic workflow",
    "planning": r"规划|自我修正|自我反思|planning|self.correction|reflection",
    "safe-rl": r"奖励作弊|奖励投机|目标泛化|安全强化学习|reward hacking|safety gridworlds|safe reinforcement",
    "oversight": r"偏好学习|人类反馈|可扩展监督|scalable oversight|RLHF|preference learning|human feedback",
    "evidence": r"事实核验|事实性|不确定性|拒答|置信|uncertainty|miscalibrat|abstention|confidence",
    "capabilities": r"最小权限|权限边界|信息流|权限分离|least privilege|information flow|privilege separation",
    "sandbox": r"沙箱|代码执行|执行环境|sandbox|code execution|execution environment",
    "human": r"用户授权|审批|人工(?:介入|干预|确认)|human.in.the.loop|approval|human oversight|user permissions",
    "delegation": r"委托|跨服务|身份|授权|delegation|authentication|identity|authorization",
    "injection": r"提示(?:词)?注入|指令分层|prompt.injection|instruction hierarchy",
    "tooluse": r"MCP|工具(?:调用|使用|选择)|function calling|tool[- ](?:use|call|selection)|model context protocol",
    "runtime": r"运行时|执行策略|护栏|策略约束|runtime|guardrails?|policy enforcement",
    "control": r"监控器|行为监控|轨迹审计|监测|监督|agent monitor|monitoring|monitorability|trajectory audit|AI control",
    "evaluation": r"安全(?:基准|评测|评估)|safety benchmark|security benchmark|safety evaluation|security evaluation",
    "web": r"网页|浏览器|电脑操作|桌面智能体|browser|web agent|computer.use|desktop agent",
    "coding": r"编码|编程|代码智能体|coding agent|code agent|coding assistant|Claude Code|Codex",
    "assurance": r"技能|部署评估|验收|失效分析|agent skills|deployment evaluation|failure diagnosis",
    "embodied": r"具身|机器人|embodied|robotic",
    "memory": r"记忆|memory|memories",
    "multiagent": r"多智能体|多代理|multi.agent|multiagent|agent.to.agent|agent collaboration",
    "privacy": r"隐私|敏感信息|数据外泄|privacy|personal information|contextual integrity|data exfiltration",
    "grounding": r"检索|引用核验|事实核查|retrieval|citation|grounding|long.context",
}
RULES = {k: re.compile(v, re.IGNORECASE) for k, v in MATCH.items()}


def recent(conn, slug, track, limit=3):
    if slug not in RULES:
        return []
    cutoff = (date.fromisoformat(localday()) - timedelta(days=89)).isoformat()
    rows = conn.execute(
        """SELECT i.id,i.day,i.source,i.title,i.original,t.zh_title
        FROM personal i LEFT JOIN translations t ON i.id=t.item_id AND i.title=t.source_title
        WHERE i.kind='paper' AND i.seen>0 AND i.hidden_at=0 AND i.topic IS NULL
        AND i.track IN (?, 'both') AND i.day>=? ORDER BY i.published DESC,i.priority DESC,i.id""",
        (track, cutoff),
    )
    found = []
    for r in rows:
        text = " ".join((r["title"], r["original"], r["zh_title"] or ""))
        if RULES[slug].search(text):
            found.append(
                {
                    "id": r["id"],
                    "title": r["zh_title"] or r["title"],
                    "day": r["day"],
                    "source": r["source"],
                }
            )
        if len(found) >= limit:
            break
    return found
