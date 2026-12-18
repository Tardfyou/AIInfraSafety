"""Bridge curated paths to recent papers by specific terms, without changing inbox ranking."""

from __future__ import annotations

import json
import re
from datetime import date, timedelta

from . import db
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
    "accelerators": r"加速器架构|专用加速器|脉动阵列|屋顶线|晶圆级|算力利用率|算子带宽|AI accelerator|ML accelerator|systolic array|roofline|wafer.scale|tensor processing unit",
    "annotation": r"标注噪声|标签错误|标签噪声|标注分歧|数据标注质量|label noise|noisy labels|annotation disagreement|label errors|data annotation quality",
    "clarification": r"歧义消解|用户意图|主动澄清|指令歧义|澄清问题|clarif(?:ication|ying)|ambiguous (?:intent|instruction|request)|unclear instruction|underspecified|user intent",
    "compression": r"模型压缩|知识蒸馏|结构化剪枝|模型剪枝|权重稀疏|model compression|knowledge distillation|network pruning|LLM pruning|weight sparsity|pruned (?:model|large language model)",
    "contamination": r"评测污染|评估污染|基准污染|测试集污染|数据污染|测试集泄漏|benchmark (?:contamination|leakage)|data contamination|test.set contamination|contamination.free|contamination.limited",
    "coordination": r"分布式存储|参数服务器|分布式一致性|副本一致性|分布式共识|parameter server|replica consistency|distributed (?:consensus|storage)|consistency model",
    "energy": r"训练能耗|推理能耗|功耗预算|能效|碳足迹|碳排放|energy.efficient|energy consumption|power cap|carbon footprint|carbon.aware",
    "explanations": r"模型可解释|解释忠实|特征归因|特征贡献|显著性图|explanation faithfulness|feature attribution|saliency map|model interpretability|concept activation|explanation fidelity",
    "horizon": r"长程任务|长时程|任务时长|长链任务|时间跨度|long.horizon (?:agent|task|evaluation|planning)|task horizon|time horizon|long.running agent|extended task",
    "ingestion": r"训练数据管道|数据加载器|训练数据加载|数据预处理|training data pipeline|input (?:pipeline|data processing)|data loader|dataloader|data stalls?|data preprocessing",
    "judges": r"模型裁判|自动评审|大模型评委|评判偏差|裁判偏差|LLM.as.a.judge|language model (?:judge|evaluator)|judge bias|evaluator bias|automatic evaluation",
    "mobile": r"手机智能体|移动智能体|移动端智能体|界面定位|屏幕定位|手机助手|mobile (?:agent|GUI)|phone.use agent|android agent|GUI grounding|mobile device control",
    "multilingual": r"多语言安全|跨语言安全|多语种安全|跨文化评测|多语言智能体|multilingual (?:safety|agent|instruction|moderation|evaluation|reward)|cross.lingual safety|cultural bias",
    "numerics": r"混合精度|数值稳定|低精度训练|梯度溢出|损失尖峰|mixed precision|FP8 training|training instabilit|loss spike|numerical stability|bfloat16",
    "offline": r"离线强化学习|离线策略评估|离策略评估|离线决策|offline (?:RL|reinforcement learning|policy evaluation)|off.policy evaluation|policy improvement|logged bandit",
    "offload": r"激活重算|显存卸载|激活卸载|张量卸载|分层卸载|activation (?:checkpoint|rematerial|recomputation|offload)|memory offload|KV (?:cache )?offloading|ZeRO[- ]Offload",
    "on-device": r"端侧推理|本地推理|移动端推理|手机端模型|端云协同|on.device (?:inference|LLM|language model)|mobile LLM|edge inference|split inference|smartphone inference",
    "ood": r"分布外检测|分布外识别|分布外样本|域外检测|OOD detection|out.of.distribution (?:detection|samples|inputs)|open.set recognition",
    "preferences": r"偏好优化|直接偏好|策略优化|偏好对齐|preference optimi[sz]ation|policy optimi[sz]ation|human preferences|(?:DPO|RLHF) alignment",
    "process": r"过程监督|过程奖励|步骤验证|首错定位|过程验证|process (?:supervision|reward model|verifier)|step.level (?:reward|verification)|first error|stepwise verification",
    "refusal": r"过度拒绝|误拒|拒答评估|安全拒绝|拒绝行为|过度拒答|over.?refus|safety refusal|selective refusal|exaggerated safety|refusal (?:behavior|benchmark)",
    "reliance": r"过度依赖|人机互补|人机协作|适当信任|决策转交|human.AI (?:team|collaboration|complement|reliance)|overreliance|appropriate reliance|learning to defer|trust in automation",
    "reward-audit": r"奖励模型|奖励过度优化|奖励偏移|奖励泛化|reward model|reward overoptimi|reward misspecification|reward bench|RewardBench|reward generalization",
    "rl-systems": r"强化学习训练系统|后训练系统|轨迹采样|策略滞后|rollout (?:scheduling|generation)|RLHF (?:framework|system|training)|RL (?:post.training|system|training)|policy lag|agentic RL",
    "service-metrics": r"尾延迟|尾时延|有效吞吐|首词时延|首词延迟|首个令牌|服务水平目标|tail latency|LLM serving benchmark|time.to.first.token|serving workloads?|goodput|\bTTFT\b|inter.token latency",
    "structured": r"结构化输出|约束解码|语法约束|参数校验|structured (?:output|generation|decoding)|constrained decoding|grammar.aligned|JSON schema|function argument",
    "subgroups": r"最差群体|最差组|子群体鲁棒|群体鲁棒|切片评估|伪相关|subgroup robustness|group robustness|group shift|worst.group|spurious correlation|data slices",
    "teams": r"信用分配|陌生伙伴|多智能体强化学习|合作博弈|multi.agent reinforcement learning|credit assignment|zero.shot coordination|cooperative multi.agent|cross.play",
    "vector-store": r"向量数据库|向量库|过滤检索|向量索引更新|ANN index|vector database|vector search|filtered (?:nearest|approximate)|streaming similarity search",
    "visual": r"对象幻觉|视觉幻觉|视觉证据|模态冲突|多模态安全|object hallucination|visual hallucination|modality conflict|multimodal safety|vision.language safety|visual grounding",
}
RULES = {k: re.compile(v, re.IGNORECASE) for k, v in MATCH.items()}


def local_rules(conn):
    """Extend built-in subject matchers with literal phrases, scoped to this site."""
    rules = RULES.copy()
    for slug, terms in json.loads(db.get(conn, "reading_terms", "{}")).items():
        terms = [re.escape(t) for t in terms if t]
        if slug in MATCH:
            terms.append(MATCH[slug])
        if terms:
            rules[slug] = re.compile("|".join(terms), re.IGNORECASE)
    return rules


def recent(conn, slug, track, limit=3):
    matcher = local_rules(conn).get(slug)
    if not matcher:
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
        if matcher.search(text):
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
