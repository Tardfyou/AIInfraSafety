"""Precision-first bilingual routing. Keep a subject AND a security signal."""

from __future__ import annotations

import re
import unicodedata


def pattern(*parts):
    return re.compile("|".join(parts), re.I)


AGENT = pattern(
    r"智能体|(?<![A-Za-z])(?:agents?|agentic|mcp|claude code|codex|copilot|openclaw|opencode|cursor|agent skills?)(?![A-Za-z])|Pydantic AI|智能代理|代理式|代理型|代理人式|AI\s*代理|多代理|编程助手|代码助手|工具调用|工具使用|函数调用|电脑操作助手|浏览器助手|智能助手",
    r"\b(?:agents?|agentic|multi[\s-]?agents?|agent[s']?[- ]based|agentbench|agentdojo|agentforce|agentcore|agent2agent|ai assistants?|coding assistants?|ai browsers?|computer[- ]use|tool[- ](?:use|using|calling|calls?)|function calling|agentic workflows?|ai copilots?)\b",
    r"\b(?:mcp|a2a|model context protocol|openclaw|clawdbot|langchain|langgraph|autogen|crewai|claude code|claude cowork|copilot|codex(?: cli)?|cursor|openai agents sdk|cline|opencode|gemini cli|windsurf|roo code|agent skills?)\b|模型上下文协议|智能体间协议",
    r"间接提示(?:词)?注入|indirect prompt injection|tool poisoning|工具投毒|工具污染",
)
INFRA = pattern(
    r"(?<![A-Za-z])(?:vllm|sglang|ollama|litellm|triton inference|pytorch|gguf|safetensors|mlflow|llama\.cpp|kv[ -]?cache|rag)(?![A-Za-z])|推理供应商|推理提供商|模型供应商|AI 服务栈|跨 GPU|AI 推理|AI\s*(?:Infra|基础(?:设施|架构)|算力|集群|云平台|供应链|基础平台|训练环境|推理|网关)|大模型(?:平台|训练|服务|部署|供应链|推理|基础设施|网关)",
    r"(?:模型|权重|训练|推理|机器学习|LLM|ML|MLOps|(?<![a-z])AI)[ -]?(?:托管|镜像|仓库|注册表|部署|文件|格式|工件|服务|路由|推理平台|供应链|加载|反序列化|分发|训练集群|制品|网关|API|运行时|完整性|算子|缓存|加速器|窃取|盗取|权重)",
    r"(?:共享|多租户|外包|机密|隐私|分布式|云端|联邦|协同|可信)(?:大模型|模型|LLM)?(?:推理|训练|学习)|安全推理|训练数据(?:投毒|污染)|模型投毒|模型后门|向量数据库|检索增强生成|GPU\s*(?:共享|集群|虚拟化|侧信道|隔离)|提示词缓存|前缀缓存|键值缓存|反序列化模型",
    r"\b(?:ai|ml|llm|genai|model|machine learning|inference|training|agentic ai)[ /-](?:infra(?:structure)?|factories|clusters?|supply[- ]chain|pipelines?|gateways?|deployments?|artifacts?|endpoints?|platforms?|routers?|servers?|stacks?|serving|hosting|runtimes?|registr(?:y|ies)|containers?|sandboxes|files?|hubs?|hubs|weights?|theft|loaders?|loading|integrity|poisoning|checkpoints?|workloads?|apis?|data centers?)\b",
    r"\b(?:distributed|federated|outsourced|confidential|private|verifiable|collaborative|multi-tenant|cloud|llm|secure|sharing|privacy[- ]preserving)[- ](?:(?:dnn|llm|ml|model|ai|deep learning)[- ])?(?:training|inference|learning|serving)\b",
    r"\b(?:openrouter|cross-gpu|gpu[- ](?:sharing|clusters?|memory|isolation|side[- ]channels?|virtualization|kernels?|multi[- ]tenancy)|cuda|nvidia container|kv[- ]?cache|prefix cach\w*|prompt cach\w*|safetensors?|gguf|vllm|sglang|ollama|litellm|llama\.cpp|triton inference|tensorrt|onnx|pytorch|torchserve|tensorflow|kubeflow|mlflow|kserve|ray serve|nvidia nim|hugging face hub|open webui|weaviate|qdrant|milvus|vector (?:databases?|stores?)|rag|retrieval[- ]augmented generation|mlops)\b",
    r"(?:lora|适配器|量化部署|模型文件|hf hub|hugging face|pickle|模型水印).{0,30}(?:backdoor|malicious|unsafe|后门|投毒|完整性|供应链|恶意|反序列化|安全|漏洞)|(?:backdoor|malicious|poisoning|后门|投毒|恶意).{0,24}(?:lora|模型权重|模型文件|hugging face|量化部署)",
)
SEC = pattern(
    r"训练故障|容错训练|故障恢复|静默错误|静默数据损坏|资源隔离|缓存隔离|服务雪崩|评测污染|评估污染|跨租户干扰",
    r"\b(?:silent data corruption|fault.toleran(?:ce|t)|failure (?:diagnosis|recovery|detection)|resource exhaustion|cross.tenant interference|policy compliance|over.refusal|overrefusal)\b",
    r"虚假授权|混淆代理|拒绝服务|违规操作|安全隐患|跨进程|机密性|令牌泄露|误绑定|失控|走私|窃密|隐藏指令|资源耗尽|耗尽内存|过度消耗资源|时序信道|绕开|串谋|合谋|管控|伪造|信息流控制|依赖混淆|恢复 token|耗尽资源|拒绝服务|安全(?:性|风险|问题|边界|隔离|防护|策略|设计|控制|架构|框架|漏洞|事件|威胁|隐患|机制|测试|评估|评测|审计|防御|保障|工程|挑战|研究|实践|指南|性分析|和隐私|防线|标准|解决方案)|安全$|不安全|安全地|加固|补丁|信任边界|零信任|受信任|可信执行|数据保护|完整性|防篡改|最小权限|审批|授权|越权|权限|沙箱|访问控制|身份验证|认证绕过|身份治理|机密计算|机密推理|安全计算|审计|监控器|隐藏副任务|护栏|间接注入|提示(?:词)?注入|工具投毒|数据投毒|中毒|投毒|后门|漏洞|恶意|入侵|泄露|泄漏|外泄|窃取|滥用|劫持|胁迫|未授权|未经授权|隐私|数据外传|渗漏|跨租户|侧信道|隔离|逃逸|破坏性|秘密外传|攻击|防护|防御|篡改|绕过|密钥|凭据|凭证|远程代码执行|删(?:除|库).{0,10}(?:文件|数据|生产)|勒索|供应链污染|仿冒|破坏行为|欺骗行为",
    r"\b(?:secur(?:e|ing|ed|ely|ity)|unsafe|safety|risks?|threats?|mitigat\w*|hardening|hardened|safeguard\w*|guardrails?|defen[cs]\w*|protect(?:s|ing|ion)?|prevention|preventing|audit\w*|access controls?|zero trust|least privilege|permissions?|identity|authorization|authentication|oauth|consent|approvals?|sandbox\w*|trust boundar\w+|untrusted|containment|isolation|confidential(?:ity)?|integrity|attestation|prompt[- ]injections?|jailbreak\w*|poison\w*|backdoors?|malicious|malware|incidents?|breaches?|exfiltrat\w*|leak\w*|side[- ]channels?|cross[- ]tenant|privacy|abuse|unauthori[sz]ed|manipulation|misuse|hijack\w*|tampering|exploits?|exploited|exploitation|vulnerab\w*|attack\w*|adversarial|compromis\w*|escalation|privileg\w*|accountability|smuggling|covert channel|impersonation|spoofing|intrusion|credentials?|secrets?|rce|cve-\d+|bypass\w*|theft|stealing|data loss|dangerous actions?|rogue|sabotage|unintended actions?|harmful actions?)\b",
    r"(?:智能体|代理|推理|模型部署|供应链|训练环境|agent|mcp|ai infra|LLM 服务|权重|GPU)\s*安全",
)
STRONG = pattern(
    r"越权|防护|恶意|盗取|不安全|权限|沙箱|隔离|护栏|安全边界|安全控制|监控器|隐藏副任务|投毒|注入|后门|劫持|防御|外泄|泄漏|泄露|机密|入侵|未授权|未经授权|漏洞|侧信道|篡改|访问控制|身份验证|安全漏洞|勒索|凭据|跨租户|供应链安全",
    r"\b(?:privileges?|permissions?|guardrails?|audit\w*|securing|malicious|sandbox\w*|isolation|access control|vulnerab\w*|least privilege|side[- ]channel\w*|cross[- ]tenant|exfiltrat\w*|credential\w*|poison\w*|backdoor\w*|prompt[- ]injection\w*|hijack\w*|unauthori[sz]ed|threat model|adversarial attacks?|untrusted|data leak\w*|privacy[- ]preserving|abuse)\b",
)
IRRELEVANT = pattern(
    r"由智能体实施的网络攻击|智能体式攻击框架|智能体攻击框架|以AI智能体窃密|以反向利用|反向入侵|有组织网络攻击|用.{0,8}智能体.{0,8}发动|安全审查.{0,6}立法|监管新草案|脱衣AI|脱衣 AI|出口管制|反垄断|竞争与市场|儿童保护|就业|供应链金融|代理商|旅行社|代理律师|药物|抗肿瘤|生物制剂|智能驾驶|自动驾驶|临床|刑事诉讼|地缘政治",
    r"\b(?:immune|therapeutic|treatment|chemical|causal|disease|clinical|biomedical|autonomous driving|self-driving|law enforcement|real estate|insurance) (?:ai )?(?:agents?|inference)\b|patient safety",
)
OFF_TOPIC = pattern(
    r"\b(?:cyber defense agents?|vulnerability (?:analysis|detection|locali[zs]ation|repair|mining|scanning|identification)|automated penetration testing)\b",
    r"评测网络安全智能体|黑客利用.{0,8}智能体工具|智能体几乎自主利用|网络攻击、检测与调查|用于入侵|网络攻击入侵|发现逻辑漏洞|漏洞发现|漏洞挖掘|漏洞检测|可链式利用|漏洞利用中的能力|自动化发现|发现.{0,8}零日|基于.{0,9}协同智能体|攻击型.{0,5}智能体|防御网攻|黑客用AI|智能体入侵.{0,6}SSO|用 Codex 扩大|自动化审计|外部监督|泛化性评测|智能体(?:辅助|发现|挖掘|攻破|自动检测)|(?:使用|借助|利用|通过|基于)(?:ai|智能体|大模型|代理).{0,12}(?:发现漏洞|找漏洞|挖掘漏洞|入侵|发动攻击|攻破|渗透测试)|漏洞(?:挖掘|发现)智能体|用于(?:渗透测试|模糊测试|漏洞挖掘)|漏洞赏金|模糊测试|红队智能体",
    r"coordinated response to critical vulnerabilities|vulnerability discovery|agents? (?:exploit[s]? |uncover|found|detects?|investigates?|fix )|cybersecurity agents?|agentic (?:remediation|red-teaming for cyber)|security (?:architect )?agent (?:for|from)|code scanning agent|backporting security fixes|without an agent|blue agent pov|remediate risks|security plugin|defense factories|attackers ran on|agent reasons through an attack|cyber fraud defense|baseline identity|agentic attacks:|in the age of|security benchmark with|named a leader|introducing .{0,20}security agent|forrester wave|(?:agent\w*|copilot|codex|claude code) (?:for |in |to |automates? |finds? |found |discovers? ).{0,28}(?:cyber(?:security|attacks?)|exploit\w*|vulnerab\w*|penetration testing|fuzzing|malware detection|bug finding|threat hunting|patching)|\b(?:pentesting|pentest|agentic fuzzing|ctf|offensive frameworks?|proof.of.concept|poc exploit)\b",
)
HARD_BOUNDARY = pattern(
    r"提示(?:词)?注入|劫持|越权|沙箱|权限提升|跨租户|工具投毒|权限绕过|供应链攻击|智能体(?:自身|安全)|agent safety|agent security|sandbox|prompt[- ]injection|cross[- ]tenant|tool poisoning",
)
LABELS = [
    (
        "运行可靠性",
        r"容错|训练故障|故障恢复|静默错误|静默数据损坏|silent data corruption|fault.toleran|failure (?:diagnosis|recovery|detection)|resource exhaustion",
    ),
    (
        "评测可信度",
        r"基准泄漏|评测污染|评估污染|误拒|benchmark contamination|over.?refusal|judge bias|evaluation audit",
    ),
    ("MCP 协议", r"\bmcp\b|model context protocol|模型上下文协议"),
    (
        "提示注入",
        r"提示(?:词)?注入|prompt[- ]injection|间接注入|工具投毒|tool poisoning",
    ),
    (
        "缓存与侧信道",
        r"侧信道|侧通道|(?:前缀|KV|提示词|共享|键值)\s*缓存|side[- ]channel|timing leakage|cache[- ]aware|(?:prompt|prefix|kv)[ -]?cach",
    ),
    (
        "身份与权限",
        r"权限|审批|越权|凭证|授权|身份|认证|凭据|最小特权|访问控制|oauth|least privilege|identity|authenticat|authori[sz]|privilege|unauthorized|access control|permissions?|credentials?|approval",
    ),
    (
        "沙箱隔离",
        r"沙箱|隔离|逃逸|多租户|跨租户|sandbox|isolati|tenant|containment|escape",
    ),
    (
        "模型供应链",
        r"供应链|后门|反序列化|恶意包|第三方依赖|模型权重|模型文件|投毒|supply[- ]chain|weights?|backdoor|poisoning|deserializ|unsafe loading|artifacts?|safetensors|gguf",
    ),
    (
        "推理服务",
        r"推理服务|推理引擎|推理框架|模型部署|模型服务|模型路由|大模型网关|serving|inference|router|vllm|sglang|ollama|litellm|llama\.cpp|gateway|triton|open webui|tensorrt",
    ),
    (
        "代码助手",
        r"编程智能体|编码智能体|代码智能体|编程助手|代码助手|编码代理|claude code|codex|cursor|code agent|coding agent|copilot|cline|opencode|windsurf|gemini cli",
    ),
    (
        "记忆与检索",
        r"记忆|检索增强|向量(?:数据|存储)|\brag\b|memory poisoning|long[- ]term memory|retrieval[- ]augmented|vector (?:database|store)",
    ),
    (
        "训练安全",
        r"训练|分布式学习|联邦学习|training|federated learning|pytorch|transformers|cuda|tensorflow|mlflow",
    ),
    (
        "数据保护",
        r"数据保护|隐私|机密|泄漏|泄露|外泄|窃取|数据外传|敏感数据|数据安全|secrets?|leak|exfiltrat|data protection|privacy|confidential|theft|stealing",
    ),
    (
        "工具调用",
        r"工具调用|工具使用|函数调用|技能|agent skills?|plugins?|function call|tool[- ](?:use|using|calls?|calling|access)",
    ),
    (
        "行为监控",
        r"监控|审计|可观测|护栏|异常行为|可追溯|audit|monitor|observability|guardrail|oversight|control protocol|safeguard",
    ),
    ("多智能体", r"多智能体|多代理|multi[- ]?agent|\ba2a\b|agent2agent"),
]
LABELS = [(label, pattern(rx)) for label, rx in LABELS]


def route(item):
    headline = unicodedata.normalize("NFKC", f"{item.title} {item.original}").strip()
    headline = re.sub(r"\buser-agent\b", "", headline, flags=re.I)
    intro = unicodedata.normalize("NFKC", item.summary[:350])
    full = headline + " " + intro
    if item.kind == "advisory":
        full = item.source + " " + headline
        item.priority = {"critical": 10, "high": 8, "moderate": 5, "medium": 5}.get(
            item.severity, 3
        )
    else:
        if IRRELEVANT.search(headline) or (
            OFF_TOPIC.search(headline) and not HARD_BOUNDARY.search(headline)
        ):
            return False
        # An incidental reference to security in a long blurb is insufficient.
        if not SEC.search(headline) and not STRONG.search(intro[:135]):
            return False
        subject = headline
        if not (AGENT.search(subject) or INFRA.search(subject)):
            if not (
                STRONG.search(headline)
                and (HARD_BOUNDARY.search(full[:250]) or STRONG.search(intro[:140]))
            ):
                return False
            subject = headline + " " + intro[:110]
        agent, infra = bool(AGENT.search(subject)), bool(INFRA.search(subject))
        if (
            infra
            and not agent
            and not SEC.search(headline)
            and re.search(r"federated learning|联邦学习", headline, re.I)
        ):
            return False
        if not (agent or infra):
            return False
        item.track = "both" if agent and infra else "agent" if agent else "infra"
        item.priority = (
            3
            + 2 * bool(STRONG.search(headline))
            + bool(SEC.search(headline))
            + bool(item.credit)
        )
    if item.url.startswith("https://github.com/") and "/advisories/GHSA-" in item.url:
        item.kind = "advisory"
    item.tags = [k for k, rx in LABELS if rx.search(full)]
    if not item.tags:
        item.tags = ["智能体防护" if item.track == "agent" else "平台安全"]
    item.tags = item.tags[:5]
    return True
