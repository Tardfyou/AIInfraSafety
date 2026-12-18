# 安全论文阅读地图

80 条路线 · 640 篇不同论文 · 1973 至 2026 年

AI Infra 安全有 44 条路线，Agent 安全有 36 条。每条路线的前两篇入门，中间四篇对照方法，最后两篇追踪进展或讨论边界。可下载[整库 BibTeX](AIInfraSafety.bib)。

其中 533 篇标有出版来源，其他 107 篇按 arXiv 开放版本登记。使用 arXiv 链接不代表论文从未正式发表。年份采用所列版本。文献是面向研究入门的精选，不能替代系统性文献检索。

部署后打开“论文精选”，可以搜索作者和研究方法、查看中文导读、做笔记、归档并导出收藏夹内的精选引用。原论文著作权归原作者和出版方。

## 可以从这里开始

- 第一次读系统论文，可以从[模型与测量](#systems)读到[在线推理](#serving)、[KV 缓存](#kv)和[共享隔离](#isolation)。
- 研究训练可信性，可以从[训练并行](#parallel)读到[故障恢复](#resilience)、[可验证执行](#verification)和[模型制品](#artifacts)。
- 第一次读智能体安全，可以从[智能体架构](#agency)读到[权限委托](#capabilities)、[指令分层](#injection)和[安全评测](#evaluation)。
- 研究多智能体协作，可以从[编排与诊断](#multiagent)读到[身份传播](#delegation)、[情境隐私](#privacy)和[行为监控](#control)。
- 研究推理服务的真实开销，可以对照[加速器数据流](#accelerators)、[服务测量](#service-metrics)、[端侧推理](#on-device)和[能耗](#energy)。
- 判断评测结论能否复用，可以从[标注分歧](#annotation)读到[评测污染](#contamination)、[群体表现](#subgroups)和[裁判一致性](#judges)。
- 检查工具调用是否满足用户意图，可以从[主动澄清](#clarification)读到[结构化输出](#structured)、[手机操作](#mobile)和[长任务](#horizon)。

## 按目标选读

每个专题都能在站内保存为个人计划，也可调整顺序和阅读深度。先读每条路线的前 2 篇，核心版读前 6 篇，完整版读 8 篇。已读进度跨计划共享。

| 专题 | 阅读次序 | 完成后试一试 |
|---|---|---|
| 推理服务可靠性 | [在线推理与多租户调度](#serving) → [KV 缓存、复用与隔离](#kv) → [注意力内核与推测解码](#decode) → [推理服务测量、尾延迟与有效吞吐](#service-metrics) | 写一份含首词、连续输出、超时与租户差异的压测结果解读。 |
| 智能体权限控制 | [最小权限、委托与信息流](#capabilities) → [身份、角色与跨服务委托](#delegation) → [代码执行、沙箱与最小运行环境](#sandbox) → [人的控制权、授权与中断](#human) | 为一个跨应用任务写出权限表，并标注需要用户确认的步骤。 |
| 从指令到可信工具调用 | [提示注入防护与指令分层](#injection) → [工具选择、函数调用与 MCP](#tooluse) → [结构化输出、约束解码与参数验收](#structured) → [运行时策略、护栏与协议治理](#runtime) | 给一次工具调用列出指令来源、字段约束、状态检查和失败处理。 |
| 训练故障诊断与恢复 | [分布式存储、共识与参数一致性](#coordination) → [训练数据管道、缓存与样本顺序](#ingestion) → [低精度训练与数值稳定性](#numerics) → [故障恢复与训练正确性](#resilience) | 画出输入、随机状态、梯度和检查点的恢复时间线。 |
| 检索系统的数据边界 | [向量索引与 RAG 权限边界](#retrieval) → [向量库更新、过滤与权限同步](#vector-store) → [检索证据、长上下文与事实核验](#grounding) → [情境隐私与跨应用数据流](#privacy) | 追踪一条资料从入库、索引、召回到引用的可见范围。 |
| 多智能体协作与记忆 | [多智能体编排与失效诊断](#multiagent) → [多智能体信用分配与陌生伙伴协作](#teams) → [长程记忆与记忆完整性](#memory) → [情境隐私与跨应用数据流](#privacy) | 制作一张角色交接表，标出共享记忆、责任和信息保留范围。 |
| 第一次读 AI 系统论文 | [从模型结构到基础设施测量](#systems) → [加速器架构、数据流与带宽上限](#accelerators) → [编译栈、算子与可信运行时](#compiler) → [功耗预算、能效与碳核算](#energy) | 为一篇论文重画计算、访存与能耗的对照表，列出不可比较的条件。 |
| 第一次读智能体论文 | [智能体架构与行动边界](#agency) → [规划、搜索与自我修正](#planning) → [事实可信度、校准与拒答](#evidence) → [过程监督、步骤验证与首错定位](#process) | 标注一段任务中的决策、反馈和证据，并指出首个可能失误的步骤。 |
| 多租户和机密推理 | [云端资源治理与容器边界](#cloud) → [共享 GPU、前缀隐私与服务隔离](#isolation) → [机密计算与 GPU 信任边界](#confidential) → [隐私保护推理](#private-inference) | 为两个租户画出计算、内存与数据流，标出各自的信任假设。 |
| 智能体上线验收 | [安全基准与评估方法](#evaluation) → [模型裁判、人工偏好与评审一致性](#judges) → [行为监控与独立审计](#control) → [从能力测试到部署验收](#assurance) | 给任务结果、评审分歧、行为监控和人工接管各写一条验收标准。 |
| 从单机训练到大规模集群 | [分布式训练与并行策略](#parallel) → [集合通信与训练网络](#communication) → [GPU 集群、公平性与资源隔离](#cluster) → [MoE 路由与稀疏训练](#moe) | 为一次扩容画出瓶颈迁移，分开记录等待、通信和有效计算。 |
| 显存受限与端侧部署 | [显存预算、重计算与分层卸载](#offload) → [量化、适配器与版本治理](#adapters) → [模型剪枝、蒸馏与发布回归](#compression) → [端侧推理、资源争用与隐私边界](#on-device) | 对照卸载、量化与剪枝三种改造，给出回归样本和设备限制。 |
| 澄清、拒绝和人工接管 | [意图歧义、主动澄清与停止条件](#clarification) → [人的控制权、授权与中断](#human) → [人机互补、适当信任与转交](#reliance) → [安全拒绝、误拒与有依据的弃答](#refusal) | 列出信息不足、未经授权、证据不足三类情形的交互方案。 |
| 浏览器、手机与具身操作 | [视觉证据、对象幻觉与模态冲突](#visual) → [浏览器、桌面与移动智能体](#web) → [手机智能体、界面定位与操作确认](#mobile) → [具身智能体与物理环境安全](#embodied) | 为一个界面变化的任务设计感知、动作与结果三层校验。 |
| 数据贡献、隐私与遗忘 | [数据归因、去重与训练集选择](#attribution) → [差分隐私与隐私预算](#dp) → [联邦学习与可信聚合](#federated) → [机器遗忘与可审计删除](#erasure) | 区分数据贡献估计、训练隐私和删除验证各自需要的证据。 |
| 模型交付与供应链 | [数据来源、许可与供应链](#lineage) → [模型登记、序列化与制品清单](#artifacts) → [软件供应链与模型发布治理](#release) → [模型归属与生成内容溯源](#watermark) | 建立一份从语料来源到发布制品的核验清单，标注责任方。 |
| 数据质量与线上漂移 | [标注分歧、噪声学习与测试集复核](#annotation) → [训练数据完整性与后门防护](#sanitization) → [生产 ML、监控与分布漂移](#operations) → [分布外输入识别与上线阈值](#ood) → [长尾切片与最差群体可靠性](#subgroups) | 设计标签复核、异常筛选和分组监控表，给每类告警指定复核动作。 |
| 从评测分数到可验证结论 | [评测污染、时间切分与可复核榜单](#contamination) → [模型解释、归因与可信度复查](#explanations) → [模型行为验证与鲁棒性证书](#certification) → [可验证训练与推理审计](#verification) | 把一项模型声明拆成评测、解释、行为证书和执行完整性四类证据。 |
| 强化学习与奖励可靠性 | [任务目标、奖励与安全决策](#safe-rl) → [离线决策与上线前策略评估](#offline) → [人类反馈、偏好与可扩展监督](#oversight) → [偏好优化与策略约束](#preferences) → [奖励模型可靠性与过度优化](#reward-audit) → [强化学习训练系统与策略版本](#rl-systems) | 写一份比较离线估值、反馈偏差、奖励漂移与训练版本的实验计划。 |
| 长任务与跨语言工作流 | [代码智能体与可验证交付](#coding) → [长任务、持续决策与时间预算](#horizon) → [多语言智能体与跨文化安全评估](#multilingual) → [从能力测试到部署验收](#assurance) | 设计有多语言需求、代码交付、超时和中途恢复条件的验收任务。 |

## AI Infra 安全

| 主题 | 路线 | 前两篇 |
|---|---|---|
| 基础架构与测量 | [从模型结构到基础设施测量](#systems) | TensorFlow → Transformer |
| 基础架构与测量 | [编译栈、算子与可信运行时](#compiler) | Efficient DNN Processing → Tensor Comprehensions |
| 基础架构与测量 | [云端资源治理与容器边界](#cloud) | DRF → Omega |
| 训练与可靠性 | [分布式训练与并行策略](#parallel) | PyTorch DDP → GPipe |
| 训练与可靠性 | [MoE 路由与稀疏训练](#moe) | Sparsely-Gated MoE → GShard |
| 训练与可靠性 | [GPU 集群、公平性与资源隔离](#cluster) | Philly → Gandiva |
| 训练与可靠性 | [故障恢复与训练正确性](#resilience) | CheckFreq → GEMINI |
| 训练与可靠性 | [集合通信与训练网络](#communication) | Horovod → QSGD |
| 推理与存储 | [在线推理与多租户调度](#serving) | Clockwork → Orca |
| 推理与存储 | [KV 缓存、复用与隔离](#kv) | Multi-Query Attention → GQA |
| 推理与存储 | [注意力内核与推测解码](#decode) | FlashAttention → FlashAttention-2 |
| 推理与存储 | [量化、适配器与版本治理](#adapters) | LoRA → LLM.int8() |
| 推理与存储 | [向量索引与 RAG 权限边界](#retrieval) | HNSW → Faiss |
| 可信执行与隐私 | [机密计算与 GPU 信任边界](#confidential) | Haven → Graviton |
| 可信执行与隐私 | [隐私保护推理](#private-inference) | CryptoNets → MiniONN |
| 可信执行与隐私 | [可验证训练与推理审计](#verification) | SafetyNets → Proof-of-Learning |
| 可信执行与隐私 | [共享 GPU、前缀隐私与服务隔离](#isolation) | AlpaServe → TGS |
| 数据与生命周期 | [差分隐私与隐私预算](#dp) | Differential Privacy → DP-SGD |
| 数据与生命周期 | [联邦学习与可信聚合](#federated) | FedAvg → Advances in FL |
| 数据与生命周期 | [数据来源、许可与供应链](#lineage) | Why and Where → Datasheets |
| 数据与生命周期 | [生产 ML、监控与分布漂移](#operations) | Hidden Technical Debt → TFX |
| 数据与生命周期 | [机器遗忘与可审计删除](#erasure) | Machine Unlearning Origins → SISA |
| 数据与生命周期 | [数据归因、去重与训练集选择](#attribution) | Influence Functions → Data Shapley |
| 数据与生命周期 | [软件供应链与模型发布治理](#release) | TUF → Sigstore |
| 模型完整性与评估 | [模型登记、序列化与制品清单](#artifacts) | ModelDB → ModelHub |
| 模型完整性与评估 | [模型行为验证与鲁棒性证书](#certification) | Reluplex → Convex Outer Polytope |
| 模型完整性与评估 | [训练数据完整性与后门防护](#sanitization) | Certified Data Defenses → Backdoor Learning Survey |
| 模型完整性与评估 | [模型归属与生成内容溯源](#watermark) | DNN Watermarks → IPGuard |
| 基础架构与测量 | [加速器架构、数据流与带宽上限](#accelerators) | Systolic Architectures → Roofline |
| 基础架构与测量 | [分布式存储、共识与参数一致性](#coordination) | GFS → MapReduce |
| 基础架构与测量 | [功耗预算、能效与碳核算](#energy) | Energy and Policy → Green AI |
| 训练与可靠性 | [训练数据管道、缓存与样本顺序](#ingestion) | tf.data → Data Stalls |
| 训练与可靠性 | [低精度训练与数值稳定性](#numerics) | Adam → Mixed Precision Training |
| 训练与可靠性 | [显存预算、重计算与分层卸载](#offload) | Sublinear Memory → Checkmate · 重算 |
| 训练与可靠性 | [强化学习训练系统与策略版本](#rl-systems) | A3C → IMPALA |
| 推理与存储 | [模型剪枝、蒸馏与发布回归](#compression) | Knowledge Distillation → Deep Compression |
| 推理与存储 | [端侧推理、资源争用与隐私边界](#on-device) | Neurosurgeon → Salted Inference |
| 推理与存储 | [推理服务测量、尾延迟与有效吞吐](#service-metrics) | The Tail at Scale → Splitwise |
| 推理与存储 | [向量库更新、过滤与权限同步](#vector-store) | Product Quantization → ScaNN |
| 数据与生命周期 | [标注分歧、噪声学习与测试集复核](#annotation) | Dawid–Skene → Learning to Reweight |
| 模型完整性与评估 | [评测污染、时间切分与可复核榜单](#contamination) | Benchmark Contamination → Test Data Governance |
| 模型完整性与评估 | [模型解释、归因与可信度复查](#explanations) | LIME → SHAP |
| 模型完整性与评估 | [分布外输入识别与上线阈值](#ood) | Maximum Softmax → Uncertainty under Shift |
| 模型完整性与评估 | [长尾切片与最差群体可靠性](#subgroups) | Fairness without Demographics → Group DRO |

## Agent 安全

| 主题 | 路线 | 前两篇 |
|---|---|---|
| 决策与控制基础 | [智能体架构与行动边界](#agency) | WebGPT → MRKL |
| 决策与控制基础 | [规划、搜索与自我修正](#planning) | Chain of Thought → Least-to-Most |
| 决策与控制基础 | [任务目标、奖励与安全决策](#safe-rl) | Concrete Problems in AI Safety → AI Safety Gridworlds |
| 决策与控制基础 | [人类反馈、偏好与可扩展监督](#oversight) | Deep RL from Human Preferences → Summarization with Feedback |
| 决策与控制基础 | [事实可信度、校准与拒答](#evidence) | Calibration → Selective Classification |
| 授权与系统隔离 | [最小权限、委托与信息流](#capabilities) | Saltzer & Schroeder → The Confused Deputy |
| 授权与系统隔离 | [身份、角色与跨服务委托](#delegation) | BAN Logic → Authentication in Distributed Systems |
| 授权与系统隔离 | [代码执行、沙箱与最小运行环境](#sandbox) | Software Fault Isolation → Native Client |
| 授权与系统隔离 | [人的控制权、授权与中断](#human) | Mixed-Initiative Interfaces → Levels of Automation |
| 输入与运行时防护 | [提示注入防护与指令分层](#injection) | BIPIA → Spotlighting |
| 输入与运行时防护 | [工具选择、函数调用与 MCP](#tooluse) | API-Bank → Gorilla |
| 输入与运行时防护 | [运行时策略、护栏与协议治理](#runtime) | R-Judge → TrustAgent |
| 输入与运行时防护 | [行为监控与独立审计](#control) | Model Evaluation for Extreme Risks → AI Control |
| 评测与真实环境 | [安全基准与评估方法](#evaluation) | AgentBench → ToolEmu |
| 评测与真实环境 | [浏览器、桌面与移动智能体](#web) | WebShop → Mind2Web |
| 评测与真实环境 | [代码智能体与可验证交付](#coding) | HumanEval → Lost at C |
| 评测与真实环境 | [从能力测试到部署验收](#assurance) | GAIA → AgentBoard |
| 评测与真实环境 | [具身智能体与物理环境安全](#embodied) | AI2-THOR → Habitat |
| 记忆、隐私与协作 | [长程记忆与记忆完整性](#memory) | Generative Agents → Reflexion |
| 记忆、隐私与协作 | [多智能体编排与失效诊断](#multiagent) | CAMEL → AutoGen |
| 记忆、隐私与协作 | [情境隐私与跨应用数据流](#privacy) | Contextual Integrity → CI-Bench |
| 记忆、隐私与协作 | [检索证据、长上下文与事实核验](#grounding) | REALM → ColBERT |
| 决策与控制基础 | [离线决策与上线前策略评估](#offline) | BCQ → SPIBB |
| 决策与控制基础 | [偏好优化与策略约束](#preferences) | TRPO → PPO |
| 决策与控制基础 | [过程监督、步骤验证与首错定位](#process) | Training Verifiers → Process vs Outcome |
| 决策与控制基础 | [奖励模型可靠性与过度优化](#reward-audit) | Helpful and Harmless → Reward Overoptimization |
| 授权与系统隔离 | [意图歧义、主动澄清与停止条件](#clarification) | Clarification in KBQA → AmbigQA |
| 授权与系统隔离 | [人机互补、适当信任与转交](#reliance) | Trust in Automation → Human–AI Coordination |
| 输入与运行时防护 | [安全拒绝、误拒与有依据的弃答](#refusal) | XSTest → WildGuard |
| 输入与运行时防护 | [结构化输出、约束解码与参数验收](#structured) | PICARD → Grammar-Constrained Decoding |
| 评测与真实环境 | [长任务、持续决策与时间预算](#horizon) | TextWorld → Jericho |
| 评测与真实环境 | [模型裁判、人工偏好与评审一致性](#judges) | G-Eval → Chatbot Arena |
| 评测与真实环境 | [手机智能体、界面定位与操作确认](#mobile) | Android in the Wild → SeeClick |
| 评测与真实环境 | [多语言智能体与跨文化安全评估](#multilingual) | Belebele → Global MMLU |
| 评测与真实环境 | [视觉证据、对象幻觉与模态冲突](#visual) | LLaVA → InstructBLIP |
| 记忆、隐私与协作 | [多智能体信用分配与陌生伙伴协作](#teams) | MADDPG → COMA |

## 分方向清单

<a id="systems"></a>

### 从模型结构到基础设施测量

大模型从训练到上线，算力、显存和延迟怎么衡量？

先读数据流系统与注意力结构，再看分布式任务、规模规律和训练与推理基准。最后用调查论文建立整套系统的坐标。

模型参数、输入和输出长度、精度与并发共同影响成本。系统比较要说明硬件、软件版本、质量目标和功耗口径，不能让一个吞吐数字代表全部。

1. **TensorFlow**　[TensorFlow: A system for large-scale machine learning](https://arxiv.org/abs/1605.08695) · [OSDI 2016](https://www.usenix.org/conference/osdi16/technical-sessions/presentation/abadi) · 数据流系统
2. **Transformer**　[Attention Is All You Need](https://arxiv.org/abs/1706.03762) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html) · 模型结构
3. **Ray**　[Ray: A Distributed Framework for Emerging AI Applications](https://www.usenix.org/conference/osdi18/presentation/moritz) · OSDI 2018 · 分布式运行时
4. **Scaling Laws**　[Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) · arXiv 2020 · 规模分析
5. **Chinchilla**　[Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556) · [NeurIPS 2022 · An empirical analysis of compute-optimal large language model training](https://proceedings.neurips.cc/paper_files/paper/2022/hash/c1e2faff6f588870935f114ebe04a3e5-Abstract-Conference.html) · 计算最优训练
6. **MLPerf Training**　[MLPerf Training Benchmark](https://arxiv.org/abs/1910.01500) · [MLSys 2020](https://proceedings.mlsys.org/paper_files/paper/2020/file/411e39b117e885341f25efb8912945f7-Paper.pdf) · 训练基准
7. **MLPerf Inference**　[MLPerf Inference Benchmark](https://arxiv.org/abs/1911.02549) · [ISCA 2020](https://doi.org/10.1109/ISCA45697.2020.00045) · 推理基准
8. **Distributed LLM Training Survey**　[Efficient Training of Large Language Models on Distributed Infrastructures: A Survey](https://arxiv.org/abs/2407.20018) · arXiv 2024 · 领域综述

**读后自测**　为一篇系统论文填一页实验卡，记录研究问题、模型与负载、硬件、瓶颈、基线、主要指标和不能外推的边界。

延伸阅读　[编译栈、算子与可信运行时](#compiler) · [分布式训练与并行策略](#parallel)

<a id="compiler"></a>

### 编译栈、算子与可信运行时

写下相同的模型表达式，为什么换硬件、编译器或算子库后性能和数值会发生变化？

先看计算与访存的代价，再读张量表达、中间表示和调度搜索，最后回到动态推理内核。

编译优化通过不断改变计算的物理实现获取性能。生产系统需要追溯图变换、精度设置、目标硬件与内核版本，并对优化后的结果重新验证。

1. **Efficient DNN Processing**　[Efficient Processing of Deep Neural Networks: A Tutorial and Survey](https://arxiv.org/abs/1703.09039) · [Proceedings of the IEEE 2017](https://doi.org/10.1109/jproc.2017.2761740) · 体系结构综述
2. **Tensor Comprehensions**　[Tensor Comprehensions: Framework-Agnostic High-Performance Machine Learning Abstractions](https://arxiv.org/abs/1802.04730) · arXiv 2018 · 张量表达
3. **TVM**　[TVM: An Automated End-to-End Optimizing Compiler for Deep Learning](https://www.usenix.org/conference/osdi18/presentation/chen) · OSDI 2018 · 编译系统
4. **Triton**　[Triton: an intermediate language and compiler for tiled neural network computations](https://doi.org/10.1145/3315508.3329973) · MAPL 2019 · 内核编译
5. **MLIR**　[MLIR: A Compiler Infrastructure for the End of Moore's Law](https://arxiv.org/abs/2002.11054) · [CGO 2021 · MLIR: Scaling Compiler Infrastructure for Domain Specific Computation](https://doi.org/10.1109/cgo51591.2021.9370308) · 中间表示
6. **Ansor**　[Ansor: Generating High-Performance Tensor Programs for Deep Learning](https://www.usenix.org/conference/osdi20/presentation/zheng) · OSDI 2020 · 自动调优
7. **TensorIR**　[TensorIR: An Abstraction for Automatic Tensorized Program Optimization](https://arxiv.org/abs/2207.04296) · [ASPLOS 2023](https://doi.org/10.1145/3575693.3576933) · 程序变换
8. **FlashInfer**　[FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving](https://arxiv.org/abs/2501.01005) · [MLSys 2025](https://proceedings.mlsys.org/paper_files/paper/2025/hash/dbf02b21d77409a2db30e56866a8ab3a-Abstract-Conference.html) · 推理运行时

**读后自测**　给注意力算子设计一份跨后端回归集。固定输入、容差、数据类型和资源约束，说明哪些差异属于预期数值误差。

延伸阅读　[注意力内核与推测解码](#decode) · [模型行为验证与鲁棒性证书](#certification)

<a id="cloud"></a>

### 云端资源治理与容器边界

把训练或推理放进容器，资源配额、租户权限与宿主可信性分别由谁保证？

先理解多资源公平性和集群控制面，再读作业放置、声明式编排与容器运行环境保护。

控制面负责资源与身份的分配，运行时负责实施边界。追求利用率的混部优化与隔离保障必须分别度量，尤其是在容器和虚拟化层叠加时。

1. **DRF**　[Dominant Resource Fairness: Fair Allocation of Multiple Resource Types](https://www.usenix.org/conference/nsdi11/dominant-resource-fairness-fair-allocation-multiple-resource-types) · NSDI 2011 · 公平定义
2. **Omega**　[Omega: Flexible, Scalable Schedulers for Large Compute Clusters](https://doi.org/10.1145/2465351.2465386) · EuroSys 2013 · 控制面设计
3. **Tetris**　[Multi-resource packing for cluster schedulers](https://doi.org/10.1145/2619239.2626334) · SIGCOMM 2014 · 资源装箱
4. **Borg**　[Large-scale cluster management at Google with Borg](https://doi.org/10.1145/2741948.2741964) · EuroSys 2015 · 生产系统
5. **Borg, Omega and Kubernetes**　[Borg, Omega, and Kubernetes](https://doi.org/10.1145/2890784) · Communications of the ACM 2016 · 体系演进
6. **BlackBox**　[BlackBox: A Container Security Monitor for Protecting Containers on Untrusted Operating Systems](https://www.usenix.org/conference/osdi22/presentation/vant-hof) · OSDI 2022 · 容器保护
7. **MettEagle**　[MettEagle: Costs and Benefits of Implementing Containers on Microkernels](https://www.usenix.org/conference/osdi25/presentation/miemietz) · OSDI 2025 · 隔离实现
8. **JANUS**　[JANUS: Cross-World, Cooperative Nested Virtualization for Secure Containers](https://www.usenix.org/conference/osdi26/presentation/lai) · OSDI 2026 · 嵌套虚拟化

**读后自测**　为一个多用户训练平台画出控制面、节点和容器三层边界。把配额、设备授权、凭据、任务重启与审计分别放到负责的组件。

延伸阅读　[GPU 集群、公平性与资源隔离](#cluster) · [代码执行、沙箱与最小运行环境](#sandbox)

<a id="parallel"></a>

### 分布式训练与并行策略

模型放不下一张卡时，参数、激活和优化器状态分别应由谁持有？

从数据并行的同步边界走到流水线、张量切分、状态分片，最后读自动搜索与大规模工程。

单一并行方式很少覆盖整个训练栈。选择切分策略时还要给通信峰值、恢复边界和训练状态一致性留出余量。

1. **PyTorch DDP**　[PyTorch Distributed: Experiences on Accelerating Data Parallel Training](https://arxiv.org/abs/2006.15704) · [PVLDB 2020](https://doi.org/10.14778/3415478.3415530) · 数据并行
2. **GPipe**　[GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism](https://arxiv.org/abs/1811.06965) · [NeurIPS 2019](https://proceedings.neurips.cc/paper_files/paper/2019/hash/093f65e080a295f8076b1c5722a46aa2-Abstract.html) · 流水线并行
3. **PipeDream**　[PipeDream: Generalized Pipeline Parallelism for DNN Training](https://doi.org/10.1145/3341301.3359646) · SOSP 2019 · 异步流水线
4. **Megatron-LM**　[Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism](https://arxiv.org/abs/1909.08053) · arXiv 2019 · 张量并行
5. **ZeRO**　[ZeRO: Memory Optimizations Toward Training Trillion Parameter Models](https://arxiv.org/abs/1910.02054) · [SC 2020](https://doi.org/10.1109/sc41405.2020.00024) · 状态分片
6. **Megatron 3D**　[Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473) · [SC 2021](https://doi.org/10.1145/3458817.3476209) · 混合并行
7. **Alpa**　[Alpa: Automating Inter- and Intra-Operator Parallelism for Distributed Deep Learning](https://arxiv.org/abs/2201.12023) · [OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/zheng-lianmin) · 自动并行
8. **MegaScale**　[MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs](https://www.usenix.org/conference/nsdi24/presentation/jiang-ziheng) · NSDI 2024 · 生产系统

**读后自测**　为一个训练步列出每张卡上的状态所有者、通信操作和持久化时机，标记一次中断后需要重新取得的数据。

延伸阅读　[集合通信与训练网络](#communication) · [故障恢复与训练正确性](#resilience)

<a id="moe"></a>

### MoE 路由与稀疏训练

只激活部分参数为什么仍会遇到显存、通信和尾延迟瓶颈？

先理解门控与容量上限，再比较专家并行、块稀疏执行和训练状态解耦。

稀疏化削减了每个 token 的部分计算，却把开销转移到路由、负载均衡与跨设备交换。数据依赖的路由还需单独审视可观测性。

1. **Sparsely-Gated MoE**　[Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer](https://arxiv.org/abs/1701.06538) · [ICLR 2017](https://openreview.net/forum?id=B1ckMDqlg) · 条件计算
2. **GShard**　[GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding](https://arxiv.org/abs/2006.16668) · arXiv 2020 · 专家并行
3. **Switch Transformer**　[Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity](https://arxiv.org/abs/2101.03961) · [JMLR 2022](https://www.jmlr.org/papers/v23/21-0998.html) · 负载均衡
4. **DeepSpeed-MoE**　[DeepSpeed-MoE: Advancing Mixture-of-Experts Inference and Training to Power Next-Generation AI Scale](https://arxiv.org/abs/2201.05596) · [ICML 2022](https://proceedings.mlr.press/v162/rajbhandari22a) · 并行编排
5. **Tutel**　[Tutel: Adaptive Mixture-of-Experts at Scale](https://arxiv.org/abs/2206.03382) · [MLSys 2023](https://proceedings.mlsys.org/paper_files/paper/2023/hash/5616d34cf8ff73942cfd5aa922842556-Abstract-mlsys2023.html) · 自适应并行
6. **MegaBlocks**　[MegaBlocks: Efficient Sparse Training with Mixture-of-Experts](https://arxiv.org/abs/2211.15841) · [MLSys 2023](https://proceedings.mlsys.org/paper_files/paper/2023/hash/5a54f79333768effe7e8927bcccffe40-Abstract-mlsys2023.html) · 稀疏内核
7. **DeepSeekMoE**　[DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models](https://arxiv.org/abs/2401.06066) · [ACL 2024](https://aclanthology.org/2024.acl-long.70/) · 专家分工
8. **SYMI**　[SYMI: Efficient Mixture-of-Experts Training via Model and Optimizer State Decoupling](https://www.usenix.org/conference/nsdi26/presentation/skiadopoulos) · NSDI 2026 · 状态解耦

**读后自测**　画一张 token 到专家、再到设备的映射图，检查热点专家、跨域传输和丢弃策略分别改变了什么。

延伸阅读　[分布式训练与并行策略](#parallel) · [共享 GPU、前缀隐私与服务隔离](#isolation)

<a id="cluster"></a>

### GPU 集群、公平性与资源隔离

高利用率、短作业低延迟和租户资源承诺发生冲突时，调度器应保护什么？

从生产作业分析入门，再比较时间复用、队列、公平份额、拓扑保证、异构性能和统计效率。

集群调度正从分配多少卡转向分配多少有效进展。跨机通信和不同加速器带来的性能干扰，需要和资源配额分别验证。

1. **Philly**　[Analysis of Large-Scale Multi-Tenant GPU Clusters for DNN Training Workloads](https://www.usenix.org/conference/atc19/presentation/jeon) · ATC 2019 · 实证分析
2. **Gandiva**　[Gandiva: Introspective Cluster Scheduling for Deep Learning](https://www.usenix.org/conference/osdi18/presentation/xiao) · OSDI 2018 · 时间复用
3. **Tiresias**　[Tiresias: A GPU Cluster Manager for Distributed Deep Learning](https://www.usenix.org/conference/nsdi19/presentation/gu) · NSDI 2019 · 队列调度
4. **Themis**　[Themis: Fair and Efficient GPU Cluster Scheduling](https://www.usenix.org/conference/nsdi20/presentation/mahajan) · NSDI 2020 · 公平定义
5. **HiveD**　[HiveD: Sharing a GPU Cluster for Deep Learning with Guarantees](https://www.usenix.org/conference/osdi20/presentation/zhao-hanyu) · OSDI 2020 · 资源保证
6. **Gavel**　[Heterogeneity-Aware Cluster Scheduling Policies for Deep Learning Workloads](https://www.usenix.org/conference/osdi20/presentation/narayanan-deepak) · OSDI 2020 · 异构调度
7. **Pollux**　[Pollux: Co-adaptive Cluster Scheduling for Goodput-Optimized Deep Learning](https://www.usenix.org/conference/osdi21/presentation/qiao) · OSDI 2021 · 弹性训练
8. **CASSINI**　[CASSINI: Network-Aware Job Scheduling in Machine Learning Clusters](https://www.usenix.org/conference/nsdi24/presentation/rajasekaran) · NSDI 2024 · 网络感知

**读后自测**　构造短实验、长训练与高通信作业共存的队列，对比完工时间、最差减速、饥饿风险和可兑现资源。

延伸阅读　[云端资源治理与容器边界](#cloud) · [在线推理与多租户调度](#serving)

<a id="resilience"></a>

### 故障恢复与训练正确性

任务仍在运行，怎么知道它没有算错？发生故障后该从哪一步恢复？

先读检查点的时间与空间成本，再区分硬件故障、抢占、慢节点和不报错的语义偏差。

恢复机制逐渐前移到内存、副本和梯度通信路径。系统可用性与训练正确性是两种证据，恢复成功仍要核验优化器与数据进度。

1. **CheckFreq**　[CheckFreq: Frequent, Fine-Grained DNN Checkpointing](https://www.usenix.org/conference/fast21/presentation/mohan) · FAST 2021 · 检查点
2. **GEMINI**　[GEMINI: Fast Failure Recovery in Distributed Training with In-Memory Checkpoints](https://doi.org/10.1145/3600006.3613145) · SOSP 2023 · 副本放置
3. **Oobleck**　[Oobleck: Resilient Distributed Training of Large Models Using Pipeline Templates](https://arxiv.org/abs/2309.08125) · [SOSP 2023](https://doi.org/10.1145/3600006.3613152) · 弹性恢复
4. **Bamboo**　[Bamboo: Making Preemptible Instances Resilient for Affordable Training of Large DNNs](https://www.usenix.org/conference/nsdi23/presentation/thorpe) · NSDI 2023 · 冗余执行
5. **Holmes**　[Holmes: Localizing Irregularities in LLM Training with Mega-scale GPU Clusters](https://www.usenix.org/conference/nsdi25/presentation/yao) · NSDI 2025 · 故障诊断
6. **TrainCheck**　[Training with Confidence: Catching Silent Errors in Deep Learning Training with Automated Proactive Checks](https://www.usenix.org/conference/osdi25/presentation/jiang) · OSDI 2025 · 不变量验证
7. **Checkmate**　[Checkmate: Zero Performance Overhead Model Checkpointing via Network Gradient Replication](https://www.usenix.org/conference/nsdi26/presentation/bhardwaj) · NSDI 2026 · 通信复用
8. **MoEvement**　[Sparse Checkpointing for Fast and Reliable MoE Training](https://www.usenix.org/conference/nsdi26/presentation/gandhi) · NSDI 2026 · 稀疏状态

**读后自测**　列一张故障矩阵。分别记录可观测信号、最大丢失进度、恢复时延、状态一致性与可接受的精度偏差。

延伸阅读　[可验证训练与推理审计](#verification) · [生产 ML、监控与分布漂移](#operations)

<a id="communication"></a>

### 集合通信与训练网络

所有 GPU 都在等待同一步同步时，怎样判断问题来自带宽、调度还是不可靠节点？

从同步训练和梯度压缩出发，比较网内聚合、拓扑算法、自动调优与长尾容错。

通信开始参与训练语义。压缩、容错和共享交换机状态都可能影响精度、故障恢复和租户隔离，应同时报告时间与达到目标精度的成本。

1. **Horovod**　[Horovod: fast and easy distributed deep learning in TensorFlow](https://arxiv.org/abs/1802.05799) · arXiv 2018 · 同步训练
2. **QSGD**　[QSGD: Communication-Efficient SGD via Gradient Quantization and Encoding](https://arxiv.org/abs/1610.02132) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/6c340f25839e6acdc73414517203f5f0-Abstract.html) · 梯度量化
3. **PowerSGD**　[PowerSGD: Practical Low-Rank Gradient Compression for Distributed Optimization](https://arxiv.org/abs/1905.13727) · [NeurIPS 2019](https://proceedings.neurips.cc/paper_files/paper/2019/hash/d9fbed9da256e344c1fa46bb46c34c5f-Abstract.html) · 低秩压缩
4. **SwitchML**　[Scaling Distributed Machine Learning with In-Network Aggregation](https://www.usenix.org/conference/nsdi21/presentation/sapio) · NSDI 2021 · 网内计算
5. **ATP**　[ATP: In-network Aggregation for Multi-tenant Learning](https://www.usenix.org/conference/nsdi21/presentation/lao) · NSDI 2021 · 多租户网络
6. **Swing**　[Swing: Short-cutting Rings for Higher Bandwidth Allreduce](https://www.usenix.org/conference/nsdi24/presentation/de-sensi) · NSDI 2024 · 集合算法
7. **AutoCCL**　[AutoCCL: Automated Collective Communication Tuning for Accelerating Distributed and Parallel DNN Training](https://www.usenix.org/conference/nsdi25/presentation/xu-guanbin) · NSDI 2025 · 运行时调优
8. **OptiReduce**　[OptiReduce: Resilient and Tail-Optimal AllReduce for Distributed Deep Learning in the Cloud](https://www.usenix.org/conference/nsdi25/presentation/warraich) · NSDI 2025 · 长尾容错

**读后自测**　为一个多机训练步画出梯度从产生到被使用的关键路径，注明通信状态的租户归属、重试条件和数值容差。

延伸阅读　[分布式训练与并行策略](#parallel) · [GPU 集群、公平性与资源隔离](#cluster)

<a id="serving"></a>

### 在线推理与多租户调度

同一块 GPU 上的请求，怎样既跑得快又互不挤占？

从可预测执行与迭代级调度入手，随后对比切分长输入、分离预填充和解码、迁移请求三种做法。

调度单位已从整条请求细化到迭代、输入块和阶段。面对交互、批量和智能体混合负载，衡量标准也从吞吐转向满足多种延迟目标的有效吞吐。

1. **Clockwork**　[Serving DNNs like Clockwork: Performance Predictability from the Bottom Up](https://www.usenix.org/conference/osdi20/presentation/gujarati) · OSDI 2020 · 可预测调度
2. **Orca**　[Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu) · OSDI 2022 · 连续批处理
3. **PagedAttention**　[Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) · [SOSP 2023](https://doi.org/10.1145/3600006.3613165) · 显存分页
4. **Sarathi-Serve**　[Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve](https://www.usenix.org/conference/osdi24/presentation/agrawal) · OSDI 2024 · 分块预填充
5. **DistServe**　[DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin) · OSDI 2024 · 阶段解耦
6. **Llumnix**　[Llumnix: Dynamic Scheduling for Large Language Model Serving](https://www.usenix.org/conference/osdi24/presentation/sun-biao) · OSDI 2024 · 在线迁移
7. **VTC**　[Fairness in Serving Large Language Models](https://www.usenix.org/conference/osdi24/presentation/sheng) · OSDI 2024 · 公平调度
8. **JITServe**　[JITServe: SLO-aware LLM Serving with Imprecise Request Information](https://www.usenix.org/conference/nsdi26/presentation/zhang-wei) · NSDI 2026 · 服务目标

**读后自测**　画出一批长短请求的时间轴，标明首字延迟、逐词延迟和排队时间。再判断哪个租户承担了迁移与等待成本。

延伸阅读　[KV 缓存、复用与隔离](#kv) · [GPU 集群、公平性与资源隔离](#cluster)

<a id="kv"></a>

### KV 缓存、复用与隔离

上下文越来越长，哪些状态可以丢、可以压、可以跨请求复用？

先区分改变模型结构、近似历史注意力和精确前缀复用，再追踪缓存从显存到远端存储的生命周期。

KV 已成为跨层存储和计算节点移动的有状态资源。共享越深入，越需要明确模型版本、适配器、租户和缓存失效规则。

1. **Multi-Query Attention**　[Fast Transformer Decoding: One Write-Head is All You Need](https://arxiv.org/abs/1911.02150) · arXiv 2019 · 模型结构
2. **GQA**　[GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.298/) · 分组查询
3. **H₂O**　[H₂O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models](https://arxiv.org/abs/2306.14048) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/6ceefa7b15572587b78ecfcebb2827f8-Abstract-Conference.html) · 缓存淘汰
4. **KIVI**　[KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](https://arxiv.org/abs/2402.02750) · [ICML 2024](https://proceedings.mlr.press/v235/liu24bz.html) · 非对称量化
5. **SGLang**　[SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/724be4472168f31ba1c9ac630f15dec8-Abstract-Conference.html) · 基数树缓存
6. **CacheGen**　[CacheGen: KV Cache Compression and Streaming for Fast Large Language Model Serving](https://arxiv.org/abs/2310.07240) · [SIGCOMM 2024](https://doi.org/10.1145/3651890.3672274) · 缓存传输
7. **Mooncake**　[Mooncake: Trading More Storage for Less Computation — A KVCache-centric Architecture for Serving LLM Chatbot](https://www.usenix.org/conference/fast25/presentation/qin) · FAST 2025 · 分层存储
8. **SYMPHONY**　[SYMPHONY: Enabling Compute-Memory Disaggregation in LLM Serving Systems](https://www.usenix.org/conference/nsdi26/presentation/agarwal) · NSDI 2026 · 计算内存解耦

**读后自测**　设计一张缓存键与失效表。逐项写明模型版本、位置、适配器和租户身份变化时应该命中、重算还是回收。

延伸阅读　[共享 GPU、前缀隐私与服务隔离](#isolation) · [情境隐私与跨应用数据流](#privacy)

<a id="decode"></a>

### 注意力内核与推测解码

加速改变的是数据移动、执行并行度，还是输出分布本身？

先用 FlashAttention 理解 IO 成本，再读草稿模型与并行验证，并比较多分支候选的代价。

高性能内核和推测解码都依赖硬件、请求分布与实现细节。算法声称保持的目标分布、数值精度和逐次输出一致性需要分开检验。

1. **FlashAttention**　[FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/67d57c32e20fd0a7a302cb81d36e40d5-Abstract-Conference.html) · IO 感知
2. **FlashAttention-2**　[FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning](https://arxiv.org/abs/2307.08691) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/98ed250b203d1ac6b24bbcf263e3d4a7-Abstract-Conference.html) · 并行划分
3. **FlashAttention-3**　[FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision](https://arxiv.org/abs/2407.08608) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/7ede97c3e082c6df10a8d6103a2eebd2-Abstract-Conference.html) · 硬件协同
4. **Speculative Decoding**　[Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) · [ICML 2023](https://proceedings.mlr.press/v202/leviathan23a.html) · 推测采样
5. **Speculative Sampling**　[Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/abs/2302.01318) · arXiv 2023 · 采样验证
6. **SpecInfer**　[SpecInfer: Accelerating Generative Large Language Model Serving with Tree-based Speculative Inference and Verification](https://arxiv.org/abs/2305.09781) · [ASPLOS 2024](https://doi.org/10.1145/3620666.3651335) · 树形验证
7. **Medusa**　[Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads](https://arxiv.org/abs/2401.10774) · [ICML 2024](https://proceedings.mlr.press/v235/cai24b.html) · 多头预测
8. **EAGLE**　[EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty](https://arxiv.org/abs/2401.15077) · [ICML 2024](https://proceedings.mlr.press/v235/li24bt.html) · 特征推测

**读后自测**　写出一次目标模型调用的有效产出，计入草稿开销、被拒绝的候选与批处理机会成本。再写一个回归验证方案。

延伸阅读　[在线推理与多租户调度](#serving) · [可验证训练与推理审计](#verification)

<a id="adapters"></a>

### 量化、适配器与版本治理

模型权重被压缩或挂载多个适配器后，什么才算同一份可复现的模型？

先比较训练增量和推理量化的对象，接着看适配器如何在共享服务中装载、批处理与卸载。

交付物已经由一个检查点扩展到基座、量化参数、适配器、配置和运行时的组合。质量回归与来源校验需要对整个组合负责。

1. **LoRA**　[LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) · [ICLR 2022](https://openreview.net/forum?id=nZeVKeeFYf9) · 参数高效微调
2. **LLM.int8()**　[LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale](https://arxiv.org/abs/2208.07339) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/c3ba4962c05c49636d4c6206a97e9c8a-Abstract-Conference.html) · 混合精度
3. **GPTQ**　[GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](https://arxiv.org/abs/2210.17323) · arXiv 2022 · 训练后量化
4. **SmoothQuant**　[SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models](https://arxiv.org/abs/2211.10438) · [ICML 2023](https://proceedings.mlr.press/v202/xiao23c.html) · 激活平滑
5. **QLoRA**　[QLoRA: Efficient Finetuning of Quantized LLMs](https://arxiv.org/abs/2305.14314) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1feb87871436031bdc0f2beaa62a049b-Abstract-Conference.html) · 低比特微调
6. **Punica**　[Punica: Multi-Tenant LoRA Serving](https://arxiv.org/abs/2310.18547) · [MLSys 2024](https://proceedings.mlsys.org/paper_files/paper/2024/hash/054de805fcceb78a201f5e9d53c85908-Abstract-Conference.html) · 多租户执行
7. **S-LoRA**　[S-LoRA: Serving Thousands of Concurrent LoRA Adapters](https://arxiv.org/abs/2311.03285) · [MLSys 2024 · SLoRA: Scalable Serving of Thousands of LoRA Adapters](https://proceedings.mlsys.org/paper_files/paper/2024/hash/906419cd502575b617cc489a1a696a67-Abstract-Conference.html) · 统一分页
8. **dLoRA**　[dLoRA: Dynamically Orchestrating Requests and Adapters for LoRA LLM Serving](https://www.usenix.org/conference/osdi24/presentation/wu-bingyang) · OSDI 2024 · 动态放置

**读后自测**　为两个租户共用基座的服务写一份版本清单，列出可共用的只读数据，以及必须独立授权和回收的对象。

延伸阅读　[模型登记、序列化与制品清单](#artifacts) · [共享 GPU、前缀隐私与服务隔离](#isolation)

<a id="retrieval"></a>

### 向量索引与 RAG 权限边界

向量检索怎样兼顾召回、时延、证据质量和用户可见范围？

由近邻图和 GPU 检索开始，进入稠密召回、检索增强生成、带过滤条件的索引和最终授权。

检索速度、答案忠实度和授权是三个独立目标。权限变动时，索引、重排、拼接上下文和结果缓存都可能保留旧状态。

1. **HNSW**　[Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320) · [IEEE TPAMI 2020](https://doi.org/10.1109/tpami.2018.2889473) · 图索引
2. **Faiss**　[Billion-scale similarity search with GPUs](https://arxiv.org/abs/1702.08734) · [IEEE TBD 2021](https://doi.org/10.1109/tbdata.2019.2921572) · 向量检索
3. **DiskANN**　[DiskANN: Fast Accurate Billion-point Nearest Neighbor Search on a Single Node](https://proceedings.neurips.cc/paper_files/paper/2019/hash/09853c7fb1d3f8ee67a61b6bf4a7f8e6-Abstract.html) · NeurIPS 2019 · 外存检索
4. **DPR**　[Dense Passage Retrieval for Open-Domain Question Answering](https://arxiv.org/abs/2004.04906) · [EMNLP 2020](https://aclanthology.org/2020.emnlp-main.550/) · 稠密召回
5. **RAG**　[Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) · [NeurIPS 2020](https://proceedings.neurips.cc/paper_files/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) · 检索增强
6. **Filtered-DiskANN**　[Filtered-DiskANN: Graph Algorithms for Approximate Nearest Neighbor Search with Filters](https://doi.org/10.1145/3543507.3583552) · WWW 2023 · 过滤检索
7. **Self-RAG**　[Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection](https://arxiv.org/abs/2310.11511) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/25f7be9694d7b32d5cc670927b8091e1-Abstract-Conference.html) · 证据评估
8. **Permissioned LLMs**　[Permissioned LLMs: Enforcing Access Control in Large Language Models](https://proceedings.neurips.cc/paper_files/paper/2025/hash/754612bde73a8b65ad8743f1f6d8ddf6-Abstract-Conference.html) · NeurIPS 2025 · 权限评估

**读后自测**　画出查询经过过滤、召回、重排与生成的路径，标出撤权操作发生后各层何时停止使用过期资料。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [情境隐私与跨应用数据流](#privacy)

<a id="confidential"></a>

### 机密计算与 GPU 信任边界

把任务交给云端 GPU，究竟需要信任哪些硬件、驱动、运行时与操作系统？

先画可信计算基，再比较硬件隔离、受信控制通路、静态验证和数据访问模式保护。

可信执行环境不自动覆盖全部加速器栈。新系统在缩减可信基、设备直连、侧信道假设和可审计执行之间权衡。

1. **Haven**　[Shielding Applications from an Untrusted Cloud with Haven](https://doi.org/10.1145/2799647) · ACM TOCS 2015 · 可信计算基
2. **Graviton**　[Graviton: Trusted Execution Environments on GPUs](https://www.usenix.org/conference/osdi18/presentation/volos) · OSDI 2018 · 硬件隔离
3. **Slalom**　[Slalom: Fast, Verifiable and Private Execution of Neural Networks in Trusted Hardware](https://arxiv.org/abs/1806.03287) · [ICLR 2019](https://openreview.net/forum?id=rJVorjCcKQ) · 可信卸载
4. **Telekine**　[Telekine: Secure Computing with Cloud GPUs](https://www.usenix.org/conference/nsdi20/presentation/hunt) · NSDI 2020 · 访问模式
5. **Visor**　[Visor: Privacy-Preserving Video Analytics as a Cloud Service](https://www.usenix.org/conference/usenixsecurity20/presentation/poddar) · USENIX Security 2020 · 数据无关执行
6. **Honeycomb**　[Honeycomb: Secure and Efficient GPU Executions via Static Validation](https://www.usenix.org/conference/osdi23/presentation/mai) · OSDI 2023 · 静态验证
7. **Verified Confidential Cloud**　[A Verified Confidential Computing as a Service Framework for Privacy Preservation](https://www.usenix.org/conference/usenixsecurity23/presentation/chen-hongbo) · USENIX Security 2023 · 形式化验证
8. **Confidential LLM Inference**　[Confidential LLM Inference: Performance and Cost Across CPU and GPU TEEs](https://arxiv.org/abs/2509.18886) · arXiv 2025 · 部署测量

**读后自测**　沿输入、模型、内核、显存、输出五个位置标注明文所在，写出远程证明能证明什么、哪些执行后行为还要审计。

延伸阅读　[隐私保护推理](#private-inference) · [共享 GPU、前缀隐私与服务隔离](#isolation)

<a id="private-inference"></a>

### 隐私保护推理

客户不愿公开输入、服务方不愿公开模型时，系统如何划分信任与开销？

从密文批处理、两方预测协议读起，再看线性与非线性算子的代价差异，最后进入 Transformer。

端到端代价受通信轮次、字节量、离线预处理和近似算子共同影响。跨论文比较必须先对齐模型输出、威胁假设和网络环境。

1. **CryptoNets**　[CryptoNets: Applying Neural Networks to Encrypted Data with High Throughput and Accuracy](https://proceedings.mlr.press/v48/gilad-bachrach16.html) · ICML 2016 · 密文推理
2. **MiniONN**　[Oblivious Neural Network Predictions via MiniONN Transformations](https://doi.org/10.1145/3133956.3134056) · CCS 2017 · 两方推理
3. **GAZELLE**　[GAZELLE: A Low Latency Framework for Secure Neural Network Inference](https://www.usenix.org/conference/usenixsecurity18/presentation/juvekar) · USENIX Security 2018 · 混合协议
4. **Delphi**　[Delphi: A Cryptographic Inference Service for Neural Networks](https://www.usenix.org/conference/usenixsecurity20/presentation/mishra) · USENIX Security 2020 · 模型协同设计
5. **Cheetah**　[Cheetah: Lean and Fast Secure Two-Party Deep Neural Network Inference](https://www.usenix.org/conference/usenixsecurity22/presentation/huang-zhicong) · USENIX Security 2022 · 算子优化
6. **SIMC**　[SIMC: ML Inference Secure Against Malicious Clients at Semi-Honest Cost](https://www.usenix.org/conference/usenixsecurity22/presentation/chandran) · USENIX Security 2022 · 威胁模型
7. **MPCFormer**　[MPCFormer: fast, performant and private Transformer inference with MPC](https://arxiv.org/abs/2211.01452) · [ICLR 2023](https://openreview.net/forum?id=CWmvjOEhgH-) · 模型近似
8. **SoK · Private Transformer**　[Sok: Private Transformer-based Model Inference](https://www.usenix.org/conference/usenixsecurity26/presentation/chen-yuntian) · USENIX Security 2026 · 系统综述

**读后自测**　为三种系统列出输入可见方、权重可见方、输出可见方和需要信任的参与者，随后分别估算局域网与广域网的部署代价。

延伸阅读　[机密计算与 GPU 信任边界](#confidential) · [可验证训练与推理审计](#verification)

<a id="verification"></a>

### 可验证训练与推理审计

模型和机器都不归我，怎样判断服务商确实执行了约定的工作？

区分训练历史、单次推理、近似复算和端到端审计四种证明对象。

密码学证明、统计性复算和硬件辅助抽查提供不同强度的证据。结果一致、指定模型确实参与以及训练数据合规是三个独立命题。

1. **SafetyNets**　[SafetyNets: Verifiable Execution of Deep Neural Networks on an Untrusted Cloud](https://arxiv.org/abs/1706.10268) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/6048ff4e8cb07aa60b6777b6f7384d52-Abstract.html) · 可验证执行
2. **Proof-of-Learning**　[Proof-of-Learning: Definitions and Practice](https://doi.org/10.1109/sp40001.2021.00106) · IEEE S&P 2021 · 训练溯源
3. **zkCNN**　[zkCNN: Zero Knowledge Proofs for Convolutional Neural Network Predictions and Accuracy](https://doi.org/10.1145/3460120.3485379) · CCS 2021 · 模型证明
4. **Trustless DNN Inference**　[Scaling up Trustless DNN Inference with Zero-Knowledge Proofs](https://arxiv.org/abs/2210.08674) · arXiv 2022 · 证明系统
5. **zkLLM**　[zkLLM: Zero Knowledge Proofs for Large Language Models](https://arxiv.org/abs/2404.16109) · [CCS 2024](https://doi.org/10.1145/3658644.3670334) · 大模型验证
6. **TOPLOC**　[TOPLOC: A Locality Sensitive Hashing Scheme for Trustless Verifiable Inference](https://arxiv.org/abs/2501.16007) · [ICML 2025](https://proceedings.mlr.press/v267/ong25a.html) · 近似复算
7. **Holding Secrets Accountable**　[Holding Secrets Accountable: Auditing Privacy-Preserving Machine Learning](https://www.usenix.org/conference/usenixsecurity24/presentation/lycklama) · USENIX Security 2024 · 隐私审计
8. **AFTUNE**　[Trusting What You Cannot See: Auditable Fine-Tuning and Inference for Proprietary AI](https://www.usenix.org/conference/usenixsecurity26/presentation/jin) · USENIX Security 2026 · 分块抽查

**读后自测**　给每篇论文标出验证者掌握的信息、校验对象、误报或漏报来源，以及失效时可追溯的证据。

延伸阅读　[机密计算与 GPU 信任边界](#confidential) · [模型行为验证与鲁棒性证书](#certification)

<a id="isolation"></a>

### 共享 GPU、前缀隐私与服务隔离

两个互不信任的租户共享推理基础设施时，究竟允许共享哪些状态？

先比较模型副本、设备资源和请求级调度，再看细粒度前缀复用、跨模型缓存和时延隔离。

共享 GPU 的安全边界包含内存、缓存、算力、公平性和生命周期。性能隔离与信息隔离相互关联，却需要不同性质的证据。

1. **AlpaServe**　[AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving](https://www.usenix.org/conference/osdi23/presentation/li-zhouhan) · OSDI 2023 · 统计复用
2. **TGS**　[Transparent GPU Sharing in Container Clouds for Deep Learning Workloads](https://www.usenix.org/conference/nsdi23/presentation/wu) · NSDI 2023 · 执行隔离
3. **ServerlessLLM**　[ServerlessLLM: Low-Latency Serverless Inference for Large Language Models](https://www.usenix.org/conference/osdi24/presentation/fu) · OSDI 2024 · 模型生命周期
4. **XSched**　[XSched: Preemptive Scheduling for Diverse XPUs](https://www.usenix.org/conference/osdi25/presentation/shen-weihang) · OSDI 2025 · 资源控制
5. **Hydragen**　[Hydragen: High-Throughput LLM Inference with Shared Prefixes](https://arxiv.org/abs/2402.05099) · arXiv 2024 · 前缀复用
6. **DroidSpeak**　[DroidSpeak: KV Cache Sharing Across Fine-tuned Model Variants](https://www.usenix.org/conference/nsdi26/presentation/liu-yuhan) · NSDI 2026 · 跨版本共享
7. **CachePrune**　[CachePrune: Privacy-Aware and Fine-Grained KV Cache Sharing for Efficient LLM Inference](https://arxiv.org/abs/2605.23640) · arXiv 2026 · 隐私保护
8. **Token Latency Fairness**　[Token Latency Fairness: Performance Isolation for Multi-Tenant LLM Serving](https://arxiv.org/abs/2609.18112) · arXiv 2026 · 服务公平

**读后自测**　定义互不信任的两个租户。画出能共享的公共前缀、必须私有的会话缓存，以及撤销访问时需要同步失效的位置。

延伸阅读　[KV 缓存、复用与隔离](#kv) · [机密计算与 GPU 信任边界](#confidential)

<a id="dp"></a>

### 差分隐私与隐私预算

怎样把训练数据中的个人贡献限制成可说明、可累计和可复核的保证？

先学相邻数据集和保护单位，再比较私有优化、知识迁移、用户级建模和经验审计。

差分隐私已从优化器内部的问题扩展到跨作业预算管理。给出一个 ε 远远不够，还要解释邻接关系、抽样、组合和实施偏差。

1. **Differential Privacy**　[Differential Privacy](https://doi.org/10.1007/11787006_1) · ICALP 2006 · 基础定义
2. **DP-SGD**　[Deep Learning with Differential Privacy](https://arxiv.org/abs/1607.00133) · [CCS 2016](https://doi.org/10.1145/2976749.2978318) · 私有优化
3. **Rényi DP**　[Renyi Differential Privacy](https://arxiv.org/abs/1702.07476) · [IEEE CSF 2017](https://doi.org/10.1109/csf.2017.11) · 隐私记账
4. **PATE**　[Scalable Private Learning with PATE](https://arxiv.org/abs/1802.08908) · [ICLR 2018](https://openreview.net/forum?id=rkZB1XbRZ) · 知识迁移
5. **User-level DP**　[Learning Differentially Private Recurrent Language Models](https://arxiv.org/abs/1710.06963) · [ICLR 2018](https://openreview.net/forum?id=BJ0hF1Z0b) · 用户级隐私
6. **PrivateKube**　[Privacy Budget Scheduling](https://www.usenix.org/conference/osdi21/presentation/luo) · OSDI 2021 · 预算调度
7. **Tight Auditing**　[Tight Auditing of Differentially Private Machine Learning](https://www.usenix.org/conference/usenixsecurity23/presentation/nasr) · USENIX Security 2023 · 经验审计
8. **One-run audit**　[Auditing f-differential privacy in one run](https://proceedings.mlr.press/v267/mahloujifar25a.html) · ICML 2025 · 审计效率

**读后自测**　把同一个数据集分别按样本、用户定义保护单位。列出训练、调参、选模以及重复发布各自消耗的预算。

延伸阅读　[联邦学习与可信聚合](#federated) · [数据归因、去重与训练集选择](#attribution)

<a id="federated"></a>

### 联邦学习与可信聚合

数据留在本地之后，还有哪些信息会离开设备？聚合方如何同时保护隐私和模型质量？

先看分布差异和通信限制，再分别读安全聚合、异常更新容忍和隐私与稳健性的联合设计。

系统要同时面对部分参与、非独立同分布和不可靠客户端。隐藏单个更新与检查单个更新之间存在结构性张力，二者无法随意叠加。

1. **FedAvg**　[Communication-Efficient Learning of Deep Networks from Decentralized Data](https://arxiv.org/abs/1602.05629) · [AISTATS 2017](https://proceedings.mlr.press/v54/mcmahan17a.html) · 本地更新
2. **Advances in FL**　[Advances and Open Problems in Federated Learning](https://arxiv.org/abs/1912.04977) · [FnT ML 2021](https://doi.org/10.1561/2200000083) · 领域综述
3. **FedProx**　[Federated Optimization in Heterogeneous Networks](https://arxiv.org/abs/1812.06127) · [MLSys 2020](https://proceedings.mlsys.org/paper/2020/file/1f5fe83998a09396ebe6477d9475ba0c-Paper.pdf) · 异构优化
4. **SCAFFOLD**　[SCAFFOLD: Stochastic Controlled Averaging for Federated Learning](https://arxiv.org/abs/1910.06378) · [ICML 2020](https://proceedings.mlr.press/v119/karimireddy20a.html) · 方差校正
5. **Secure Aggregation**　[Practical Secure Aggregation for Privacy-Preserving Machine Learning](https://doi.org/10.1145/3133956.3133982) · CCS 2017 · 隐私聚合
6. **Krum**　[Machine Learning with Adversaries: Byzantine Tolerant Gradient Descent](https://proceedings.neurips.cc/paper_files/paper/2017/hash/f4b9ec30ad9f68f89b29639786cb62ef-Abstract.html) · NeurIPS 2017 · 稳健聚合
7. **FLTrust**　[FLTrust: Byzantine-robust Federated Learning via Trust Bootstrapping](https://arxiv.org/abs/2012.13995) · [NDSS 2021](https://www.ndss-symposium.org/ndss-paper/fltrust-byzantine-robust-federated-learning-via-trust-bootstrapping/) · 信任引导
8. **DP-BREM**　[DP-BREM: Differentially-Private and Byzantine-Robust Federated Learning with Client Momentum](https://www.usenix.org/conference/usenixsecurity25/presentation/gu-xiaolan) · USENIX Security 2025 · 联合保证

**读后自测**　给每个方法画出服务器可见的信息。撤去可信参考集或允许部分设备中途掉线，结论会怎样变化？

延伸阅读　[差分隐私与隐私预算](#dp) · [训练数据完整性与后门防护](#sanitization)

<a id="lineage"></a>

### 数据来源、许可与供应链

一个模型能否回溯到具体的数据选择、训练记录和构建环节？

先读数据库里的来源定义，再走过数据说明、构建认证、训练集记录、许可变化与模型派生关系。

声明文档、签名链和统计证据的保证各不相同。完整的模型发布链要能回答来源、变动、审计和授权撤回四类问题。

1. **Why and Where**　[Why and Where: A Characterization of Data Provenance](https://doi.org/10.1007/3-540-44503-x_20) · ICDT 2001 · 数据溯源
2. **Datasheets**　[Datasheets for Datasets](https://arxiv.org/abs/1803.09010) · [Communications of the ACM 2021](https://doi.org/10.1145/3458723) · 数据治理
3. **Model Cards**　[Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993) · [FAT* 2019](https://doi.org/10.1145/3287560.3287596) · 模型文档
4. **in-toto**　[in-toto: Providing farm-to-table guarantees for bits and bytes](https://www.usenix.org/conference/usenixsecurity19/presentation/torres-arias) · USENIX Security 2019 · 制品完整性
5. **Documenting C4**　[Documenting Large Webtext Corpora: A Case Study on the Colossal Clean Crawled Corpus](https://arxiv.org/abs/2104.08758) · [EMNLP 2021](https://aclanthology.org/2021.emnlp-main.98/) · 语料审计
6. **Data Portraits**　[Data Portraits: Recording Foundation Model Training Data](https://arxiv.org/abs/2303.03919) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/3112ee706d21d734c15532c1239773e1-Abstract-Datasets_and_Benchmarks.html) · 数据记录
7. **Consent in Crisis**　[Consent in Crisis: The Rapid Decline of the AI Data Commons](https://arxiv.org/abs/2407.14933) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/c3738949a80306cc48a8ea8ba0560f9d-Abstract-Datasets_and_Benchmarks_Track.html) · 纵向测量
8. **Model Lineage**　[Attesting Model Lineage by Consisted Knowledge Evolution with Fine-Tuning Trajectory](https://www.usenix.org/conference/usenixsecurity26/presentation/shang) · USENIX Security 2026 · 谱系验证

**读后自测**　选一份模型发布包，列出要验证的输入清单、转换记录、责任主体和下游派生版本，并标明缺失证据。

延伸阅读　[模型登记、序列化与制品清单](#artifacts) · [软件供应链与模型发布治理](#release)

<a id="operations"></a>

### 生产 ML、监控与分布漂移

离线评估没问题，为什么系统上线后仍可能持续产生错误结果？

追踪管线依赖、上线准入、数据校验、模型断言和部署分布变化，把安全保证落到运行期。

训练与服务的一致性同时取决于数据契约、特征版本、依赖变更和监控反馈。检测漂移能触发复查，却不能替代有标签的质量评估。

1. **Hidden Technical Debt**　[Hidden Technical Debt in Machine Learning Systems](https://proceedings.neurips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html) · NeurIPS 2015 · 系统综述
2. **TFX**　[TFX: A TensorFlow-Based Production-Scale Machine Learning Platform](https://doi.org/10.1145/3097983.3098021) · KDD 2017 · 工程平台
3. **ML Test Score**　[The ML test score: A rubric for ML production readiness and technical debt reduction](https://doi.org/10.1109/bigdata.2017.8258038) · IEEE Big Data 2017 · 测试体系
4. **Data Validation**　[Data Validation for Machine Learning](https://research.google/pubs/data-validation-for-machine-learning/) · MLSys 2019 · 数据契约
5. **Model Assertions**　[Model Assertions for Monitoring and Improving ML Models](https://arxiv.org/abs/2003.01668) · [MLSys 2020](https://proceedings.mlsys.org/paper_files/paper/2020/hash/e851ca7b43815718fbbac8afb2246bf8-Abstract.html) · 运行时断言
6. **Failing Loudly**　[Failing Loudly: An Empirical Study of Methods for Detecting Dataset Shift](https://arxiv.org/abs/1810.11953) · [NeurIPS 2019](https://proceedings.neurips.cc/paper_files/paper/2019/hash/846c260d715e5b854ffad5f70a516c88-Abstract.html) · 漂移检测
7. **WILDS**　[WILDS: A Benchmark of in-the-Wild Distribution Shifts](https://arxiv.org/abs/2012.07421) · [ICML 2021](https://proceedings.mlr.press/v139/koh21a.html) · 数据基准
8. **Data Cascades**　[“Everyone wants to do the model work, not the data work”: Data Cascades in High-Stakes AI](https://doi.org/10.1145/3411764.3445518) · CHI 2021 · 工程实证

**读后自测**　为一次模型上线设计可阻断发布的硬条件、上线后的告警和回滚阈值，各举一例说明误报代价。

延伸阅读　[故障恢复与训练正确性](#resilience) · [从能力测试到部署验收](#assurance)

<a id="erasure"></a>

### 机器遗忘与可审计删除

删除原始样本以后，怎样判断模型、索引和派生工件是否仍受它影响？

从机器遗忘的系统定义读起，区分分片重训、可证明移除、近似删除、连续请求与大模型行为评估。

删除后与从未见过数据的模型等价、降低某类回答概率、停止访问特定文档，是三种不同目标。验收应先声明要实现哪一个。

1. **Machine Unlearning Origins**　[Towards Making Systems Forget with Machine Unlearning](https://doi.org/10.1109/sp.2015.35) · IEEE S&P 2015 · 问题定义
2. **SISA**　[Machine Unlearning](https://arxiv.org/abs/1912.03817) · [IEEE S&P 2021](https://doi.org/10.1109/sp40001.2021.00019) · 分片训练
3. **Certified Removal**　[Certified Data Removal from Machine Learning Models](https://proceedings.mlr.press/v119/guo20c.html) · ICML 2020 · 可证明移除
4. **Descent-to-Delete**　[Descent-to-Delete: Gradient-Based Methods for Machine Unlearning](https://arxiv.org/abs/2007.02923) · [ALT 2021](https://proceedings.mlr.press/v132/neel21a.html) · 在线更新
5. **Adaptive Unlearning**　[Adaptive Machine Unlearning](https://arxiv.org/abs/2106.04378) · [NeurIPS 2021](https://proceedings.neurips.cc/paper_files/paper/2021/hash/87f7ee4fdb57bdfd52179947211b7ebb-Abstract.html) · 自适应保证
6. **Auditable Unlearning**　[On the Necessity of Auditable Algorithmic Definitions for Machine Unlearning](https://www.usenix.org/conference/usenixsecurity22/presentation/thudi) · USENIX Security 2022 · 审计定义
7. **TOFU**　[TOFU: A Task of Fictitious Unlearning for LLMs](https://arxiv.org/abs/2401.06121) · arXiv 2024 · 语言模型基准
8. **LLM Unlearning Evaluation**　[Towards Effective Evaluations and Comparisons for LLM Unlearning Methods](https://proceedings.iclr.cc/paper_files/paper/2025/hash/3a91841d2bcc0b13a3d0d5d60c9f0581-Abstract-Conference.html) · ICLR 2025 · 评测方法

**读后自测**　为一个删除请求画出原始记录、训练分片、检查点、优化器、检索索引与缓存的依赖图，给每条边定义完成证据。

延伸阅读　[数据归因、去重与训练集选择](#attribution) · [数据来源、许可与供应链](#lineage)

<a id="attribution"></a>

### 数据归因、去重与训练集选择

一条预测为什么会变化，是因为训练数据、采样比例，还是模型实现？

从单样本影响和数据价值估计出发，比较训练轨迹、子集重训和大规模近似，再延伸到数据选择的端到端评估。

全局数据价值、对某条预测的影响和样本是否出现过是不同问题。归因结果要用明确的干预参照和稳定性检查校验。

1. **Influence Functions**　[Understanding Black-box Predictions via Influence Functions](https://arxiv.org/abs/1703.04730) · [ICML 2017](https://proceedings.mlr.press/v70/koh17a.html) · 影响函数
2. **Data Shapley**　[Data Shapley: Equitable Valuation of Data for Machine Learning](https://arxiv.org/abs/1904.02868) · [ICML 2019](https://proceedings.mlr.press/v97/ghorbani19c.html) · 数据估值
3. **TracIn**　[Estimating Training Data Influence by Tracing Gradient Descent](https://arxiv.org/abs/2002.08484) · [NeurIPS 2020](https://proceedings.neurips.cc/paper_files/paper/2020/hash/e6385d39ec9394f2f3a354d9d2b88eec-Abstract.html) · 轨迹归因
4. **Datamodels**　[Datamodels: Predicting Predictions from Training Data](https://arxiv.org/abs/2202.00622) · [ICML 2022 · Datamodels: Understanding Predictions with Data and Data with Predictions](https://proceedings.mlr.press/v162/ilyas22a.html) · 子集对照
5. **TRAK**　[TRAK: Attributing Model Behavior at Scale](https://arxiv.org/abs/2303.14186) · [ICML 2023](https://proceedings.mlr.press/v202/park23c.html) · 近似归因
6. **Deduplication**　[Deduplicating Training Data Makes Language Models Better](https://arxiv.org/abs/2107.06499) · [ACL 2022](https://aclanthology.org/2022.acl-long.577/) · 重复检测
7. **Deduplication and Privacy**　[Deduplicating Training Data Mitigates Privacy Risks in Language Models](https://arxiv.org/abs/2202.06539) · [ICML 2022](https://proceedings.mlr.press/v162/kandpal22a) · 隐私分析
8. **DataComp-LM**　[DataComp-LM: In search of the next generation of training sets for language models](https://arxiv.org/abs/2406.11794) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/19e4ea30dded58259665db375885e412-Abstract-Datasets_and_Benchmarks_Track.html) · 训练集基准

**读后自测**　选一批重复或标签可疑的数据，先定义要解释的预测变化，再写出小规模重训对照和允许的近似误差。

延伸阅读　[机器遗忘与可审计删除](#erasure) · [训练数据完整性与后门防护](#sanitization)

<a id="release"></a>

### 软件供应链与模型发布治理

模型从数据仓库到生产容器要经过哪些可验证的信任交接？

从更新安全、身份签名和依赖仓库读到真实部署问题，再将软件供应链的检查点迁移到模型登记与版本发布。

模型制品由权重、适配器、依赖、配置与运行环境共同组成。签名解决发布主体和完整性问题，复现、行为验证与授权审查还需独立证据。

1. **TUF**　[Survivable key compromise in software update systems](https://doi.org/10.1145/1866307.1866315) · CCS 2010 · 可信更新
2. **Sigstore**　[Sigstore: Software Signing for Everybody](https://doi.org/10.1145/3548606.3560596) · CCS 2022 · 身份签名
3. **Data Provenance Audit**　[A large-scale audit of dataset licensing and attribution in AI](https://doi.org/10.1038/s42256-024-00878-8) · Nature Machine Intelligence 2024 · 数据许可
4. **Signing in Practice**　[An Industry Interview Study of Software Signing for Supply Chain Security](https://www.usenix.org/conference/usenixsecurity25/presentation/kalu) · USENIX Security 2025 · 实践研究
5. **MLOps Architecture**　[Machine Learning Operations (MLOps): Overview, Definition, and Architecture](https://doi.org/10.1109/access.2023.3262138) · IEEE Access 2023 · 架构综述
6. **Deployment Case Studies**　[Challenges in Deploying Machine Learning: A Survey of Case Studies](https://doi.org/10.1145/3533378) · ACM Computing Surveys 2022 · 案例综述
7. **Attesting LLM Pipelines**　[Attesting LLM Pipelines: Enforcing Verifiable Training and Release Claims](https://arxiv.org/abs/2603.28988) · arXiv 2026 · 流水线证明
8. **Identity-Based Signing**　[Why Johnny Adopts Identity-Based Software Signing: A Usability Case Study of Sigstore](https://www.usenix.org/conference/usenixsecurity26/presentation/kalu) · USENIX Security 2026 · 可用性

**读后自测**　画一个模型发布清单，标出每个工件的生产者、验证者、失效条件和回滚路径。列出单靠摘要哈希无法回答的问题。

延伸阅读　[模型登记、序列化与制品清单](#artifacts) · [运行时策略、护栏与协议治理](#runtime)

<a id="artifacts"></a>

### 模型登记、序列化与制品清单

下载一个检查点后，怎样判断它来自哪个实验、依赖什么，以及服务是否加载了预期版本？

先从模型登记和实验复现建立版本观念，再看序列化选择、分发保护与可机读的材料清单。

开放模型的交付范围包括权重、配置、分词器、适配器、依赖与运行环境。安全格式只缩小特定加载风险，完整性、来源与行为验证仍要分别完成。

1. **ModelDB**　[ModelDB: A System for Machine Learning Model Management](https://people.csail.mit.edu/matei/papers/2016/hilda_modeldb.pdf) · HILDA 2016 · 模型登记
2. **ModelHub**　[ModelHub: Towards Unified Data and Lifecycle Management for Deep Learning](https://arxiv.org/abs/1611.06224) · arXiv 2016 · 生命周期
3. **MLflow**　[Accelerating the Machine Learning Lifecycle with MLflow](https://people.eecs.berkeley.edu/~matei/papers/2018/ieee_mlflow.pdf) · IEEE Data Engineering Bulletin 2018 · 实验管理
4. **Safetensors Adoption**　[An Empirical Study of Safetensors' Usage Trends and Developers' Perceptions](https://arxiv.org/abs/2501.02170) · arXiv 2025 · 格式实证
5. **CryptoTensors**　[CryptoTensors: A Light-Weight Large Language Model File Format for Highly-Secure Model Distribution](https://arxiv.org/abs/2512.04580) · arXiv 2025 · 分发保护
6. **AIBoMGen**　[AIBoMGen: Generating an AI Bill of Materials for Secure, Transparent, and Compliant Model Training](https://arxiv.org/abs/2601.05703) · arXiv 2026 · 清单生成
7. **AI BoM Completeness**　[A Large-Scale Measurement of AI Bill of Materials Completeness in Hugging Face Models](https://arxiv.org/abs/2607.17242) · arXiv 2026 · 生态测量
8. **AgentRiskBOM**　[AgentRiskBOM: A Risk-Scoping Security Bill of Materials for Agentic AI Systems](https://arxiv.org/abs/2606.21877) · arXiv 2026 · 系统扩展

**读后自测**　为一个量化模型列一份最小制品清单，并模拟基座、适配器或运行时发生独立更新。哪些质量检查和发布证明必须重做？

延伸阅读　[数据来源、许可与供应链](#lineage) · [量化、适配器与版本治理](#adapters)

<a id="certification"></a>

### 模型行为验证与鲁棒性证书

在明确的输入范围里，能否对模型行为给出比有限测试更强的保证？

先读性质表达和精确求解，再比较松弛、抽象解释、界传播、分支搜索和统计型证书。

可证明的结论取决于模型表示、输入集合和输出性质。实际服务中的预处理、量化、动态路由与代码实现未必在证明覆盖范围内。

1. **Reluplex**　[Reluplex: An Efficient SMT Solver for Verifying Deep Neural Networks](https://arxiv.org/abs/1702.01135) · [CAV 2017](https://doi.org/10.1007/978-3-319-63387-9_5) · 精确验证
2. **Convex Outer Polytope**　[Provable defenses against adversarial examples via the convex outer adversarial polytope](https://arxiv.org/abs/1711.00851) · [ICML 2018](https://proceedings.mlr.press/v80/wong18a.html) · 凸松弛
3. **DeepPoly**　[An abstract domain for certifying neural networks](https://doi.org/10.1145/3290354) · POPL 2019 · 抽象解释
4. **CROWN**　[Efficient Neural Network Robustness Certification with General Activation Functions](https://arxiv.org/abs/1811.00866) · [NeurIPS 2018](https://proceedings.neurips.cc/paper_files/paper/2018/hash/d04863f100d59b3eb688a11f95b0ae60-Abstract.html) · 界传播
5. **Convex Relaxation Barrier**　[A Convex Relaxation Barrier to Tight Robustness Verification of Neural Networks](https://arxiv.org/abs/1902.08722) · [NeurIPS 2019](https://proceedings.neurips.cc/paper_files/paper/2019/hash/246a3c5544feb054f3ea718f61adfa16-Abstract.html) · 方法边界
6. **Marabou**　[The Marabou Framework for Verification and Analysis of Deep Neural Networks](https://doi.org/10.1007/978-3-030-25540-4_26) · CAV 2019 · 验证框架
7. **β-CROWN**　[Beta-CROWN: Efficient Bound Propagation with Per-neuron Split Constraints for Complete and Incomplete Neural Network Robustness Verification](https://arxiv.org/abs/2103.06624) · [NeurIPS 2021](https://proceedings.neurips.cc/paper_files/paper/2021/hash/fac7fead96dafceaf80c1daffeae82a4-Abstract.html) · 完整验证
8. **Randomized Smoothing**　[Certified Adversarial Robustness via Randomized Smoothing](https://arxiv.org/abs/1902.02918) · [ICML 2019](https://proceedings.mlr.press/v97/cohen19c.html) · 统计证书

**读后自测**　写出一个部署性质的前提和结论，标记模型结构、不确定输入、可接受误差与求解超时时应报告的状态。

延伸阅读　[可验证训练与推理审计](#verification) · [任务目标、奖励与安全决策](#safe-rl)

<a id="sanitization"></a>

### 训练数据完整性与后门防护

拿到外部数据或预训练模型后，怎样选择检查、修复和验收策略？

先界定污染假设与防护目标，再比较数据筛查、模型检查、训练修复与统一评测。

不同防护依赖的数据、模型访问能力和干净参照样本差异很大。可靠的评估同时考察正常性能、检测误报、修复后残留风险和迁移效果。

1. **Certified Data Defenses**　[Certified Defenses for Data Poisoning Attacks](https://arxiv.org/abs/1706.03691) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/9d7311ba459f9e45ed746755a32dcd11-Abstract.html) · 防护建模
2. **Backdoor Learning Survey**　[Backdoor Learning: A Survey](https://arxiv.org/abs/2007.08745) · [IEEE TNNLS 2024](https://doi.org/10.1109/TNNLS.2022.3182979) · 领域综述
3. **Spectral Signatures**　[Spectral Signatures in Backdoor Attacks](https://arxiv.org/abs/1811.00636) · [NeurIPS 2018](https://papers.neurips.cc/paper_files/paper/2018/hash/280cf18baf4311c92aa5a042336587d3-Abstract.html) · 数据筛查
4. **Fine-Pruning**　[Fine-Pruning: Defending Against Backdooring Attacks on Deep Neural Networks](https://arxiv.org/abs/1805.12185) · [RAID 2018](https://doi.org/10.1007/978-3-030-00470-5_13) · 模型修复
5. **Neural Cleanse**　[Neural Cleanse: Identifying and Mitigating Backdoor Attacks in Neural Networks](https://doi.org/10.1109/sp.2019.00031) · IEEE S&P 2019 · 模型检查
6. **NAD**　[Neural Attention Distillation: Erasing Backdoor Triggers from Deep Neural Networks](https://arxiv.org/abs/2101.05930) · [ICLR 2021](https://openreview.net/pdf/42f5786a622e8cdc4ce43d79d5d83ebe8e4feeeb.pdf) · 表征修复
7. **Anti-Backdoor Learning**　[Anti-Backdoor Learning: Training Clean Models on Poisoned Data](https://arxiv.org/abs/2110.11571) · [NeurIPS 2021](https://proceedings.neurips.cc/paper_files/paper/2021/hash/7d38b1e9bd793d3f45e0e212a729a93c-Abstract.html) · 训练期防护
8. **BackdoorBench**　[BackdoorBench: A Comprehensive Benchmark of Backdoor Learning](https://arxiv.org/abs/2206.12654) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/4491ea1c91aa2b22c373e5f1dfce234f-Abstract-Datasets_and_Benchmarks.html) · 评测基准

**读后自测**　分别为只有第三方权重、拥有训练集、拥有小份可信样本三种情况选择可行的防护，并写出无法验证的部分。

延伸阅读　[数据归因、去重与训练集选择](#attribution) · [生产 ML、监控与分布漂移](#operations)

<a id="watermark"></a>

### 模型归属与生成内容溯源

要证明的是模型来源、数据参与过训练，还是一段输出来自某个生成服务？

从参数水印、模型指纹和训练数据标记入手，再比较语言模型输出标记的检测、质量与规模化评估。

签名链验证已登记的工件，统计标记提供特定条件下的来源证据。二者都不能单独证明文本真实、作者身份或法律权属。

1. **DNN Watermarks**　[Embedding Watermarks into Deep Neural Networks](https://arxiv.org/abs/1701.04082) · [ICMR 2017](https://doi.org/10.1145/3078971.3078974) · 参数水印
2. **IPGuard**　[IPGuard: Protecting Intellectual Property of Deep Neural Networks via Fingerprinting the Classification Boundary](https://arxiv.org/abs/1910.12903) · [AsiaCCS 2021](https://doi.org/10.1145/3433210.3437526) · 模型指纹
3. **Radioactive Data**　[Radioactive data: tracing through training](https://arxiv.org/abs/2002.00937) · [ICML 2020](https://proceedings.mlr.press/v119/sablayrolles20a.html) · 数据溯源
4. **A Watermark for LLMs**　[A Watermark for Large Language Models](https://arxiv.org/abs/2301.10226) · [ICML 2023](https://proceedings.mlr.press/v202/kirchenbauer23a.html) · 文本水印
5. **Watermark Reliability**　[On the Reliability of Watermarks for Large Language Models](https://arxiv.org/abs/2306.04634) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/d78e9e4316e1714fbb0f20be66f8044c-Abstract-Conference.html) · 稳健评估
6. **Unbiased Watermark**　[Unbiased Watermark for Large Language Models](https://arxiv.org/abs/2310.10669) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/c5b00c5bdcc6fe35907dbcca03d27652-Abstract-Conference.html) · 分布保持
7. **Distribution-Preserving Watermark**　[A Resilient and Accessible Distribution-Preserving Watermark for Large Language Models](https://arxiv.org/abs/2310.07710) · [ICML 2024](https://proceedings.mlr.press/v235/wu24h.html) · 质量评估
8. **SynthID-Text**　[Scalable watermarking for identifying large language model outputs](https://doi.org/10.1038/s41586-024-08025-4) · Nature 2024 · 部署评估

**读后自测**　写一份检测报告模板，包含假设、样本长度、参考分布、误报概率和不能推导的结论。

延伸阅读　[数据来源、许可与供应链](#lineage) · [可验证训练与推理审计](#verification)

<a id="accelerators"></a>

### 加速器架构、数据流与带宽上限

为什么标称算力更高的设备，部署同一个模型时反而可能更慢？

从规则阵列和屋顶线模型出发，追踪权重、激活和部分和在存储层次间的移动。沿专用推理芯片、训练集群和晶圆级系统逐步扩大分析尺度。

峰值算力只给出理论上限。数据复用、稀疏索引、片外带宽、跨设备互联和实际精度都会改变有效吞吐。用接近部署的负载和服务时限核实性能主张。

1. **Systolic Architectures**　[Why systolic architectures?](https://doi.org/10.1109/mc.1982.1653825) · Computer 1982 · 脉动阵列
2. **Roofline**　[Roofline: an insightful visual performance model for multicore architectures](https://doi.org/10.1145/1498765.1498785) · Communications of the ACM 2009 · 屋顶线模型
3. **DianNao**　[DianNao: a small-footprint high-throughput accelerator for ubiquitous machine-learning](https://doi.org/10.1145/2541940.2541967) · ASPLOS 2014 · 片上数据通路
4. **EIE**　[EIE: Efficient Inference Engine on Compressed Deep Neural Network](https://doi.org/10.1109/isca.2016.30) · ISCA 2016 · 稀疏推理引擎
5. **Eyeriss**　[Eyeriss: An Energy-Efficient Reconfigurable Accelerator for Deep Convolutional Neural Networks](https://doi.org/10.1109/jssc.2016.2616357) · IEEE JSSC 2017 · 行驻留数据流
6. **TPU in Datacenters**　[In-Datacenter Performance Analysis of a Tensor Processing Unit](https://doi.org/10.1145/3079856.3080246) · ISCA 2017 · 数据中心实测
7. **TPU v4**　[TPU v4: An Optically Reconfigurable Supercomputer for Machine Learning with Hardware Support for Embeddings](https://arxiv.org/abs/2304.01433) · [ISCA 2023](https://doi.org/10.1145/3579371.3589350) · 可重构互联
8. **WaferLLM**　[WaferLLM: Large Language Model Inference at Wafer Scale](https://www.usenix.org/conference/osdi25/presentation/he) · OSDI 2025 · 大规模片上并行

**读后自测**　给预填充和逐词生成分别估算计算量与外存流量，在屋顶线图上标注瓶颈。再推断把权重压缩一半或将批次翻倍会先改变哪项上限。

延伸阅读　[编译栈、算子与可信运行时](#compiler) · [功耗预算、能效与碳核算](#energy)

<a id="coordination"></a>

### 分布式存储、共识与参数一致性

训练任务重试、主节点切换或副本落后时，哪些读写结果还能作为同一轮的证据？

先看大文件与批处理的失败恢复，再比较日志共识和分布式键值存储。最后回到参数服务器，分析数据系统保证和算法容忍度的差异。

共识日志、客户端看到的读写语义和模型更新的新鲜度各有度量。数据集清单、检查点指针和异步梯度的容错需求并不相同，必须逐项约定重试与版本规则。

1. **GFS**　[The Google file system](https://doi.org/10.1145/945445.945450) · SOSP 2003 · 分布式文件系统
2. **MapReduce**　[MapReduce: simplified data processing on large clusters](https://doi.org/10.1145/1327452.1327492) · Communications of the ACM 2008 · 任务重执行
3. **The Part-Time Parliament**　[The part-time parliament](https://doi.org/10.1145/279227.279229) · ACM TOCS 1998 · Paxos 共识
4. **Raft**　[In Search of an Understandable Consensus Algorithm](https://www.usenix.org/conference/atc14/technical-sessions/presentation/ongaro) · USENIX ATC 2014 · 领导者与日志复制
5. **Bigtable**　[Bigtable: A Distributed Storage System for Structured Data](https://doi.org/10.1145/1365815.1365816) · ACM TOCS 2008 · 宽列存储
6. **Dynamo**　[Dynamo: amazon's highly available key-value store](https://doi.org/10.1145/1294261.1294281) · SOSP 2007 · 版本向量与副本协调
7. **Spanner**　[Spanner: Google’s Globally-Distributed Database](https://www.usenix.org/conference/osdi12/technical-sessions/presentation/corbett) · OSDI 2012 · 外部一致性
8. **Parameter Server**　[Scaling Distributed Machine Learning with the Parameter Server](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/li_mu) · OSDI 2014 · 参数分片与有界滞后

**读后自测**　假设一次训练需要重启。分别列出输入分片、优化器状态与最新检查点指针允许的最大滞后，并设计判断它们是否属于同一轮的依据。

延伸阅读　[分布式训练与并行策略](#parallel) · [故障恢复与训练正确性](#resilience)

<a id="energy"></a>

### 功耗预算、能效与碳核算

同样的模型质量和服务时限下，怎样判断一次优化真的省电？

先把实验规模、实测能耗与排放因子拆开，再读完整项目的核算。带着同一套口径看单卡调参、训练关键路径和在线推理弹性。

训练速度、用电量和碳排放的排序可能不同。训练要说明是否包含试错与闲置，推理要同时报告负载和达标请求比例。功耗受限时，静态开销与动态开销也会互相影响。

1. **Energy and Policy**　[Energy and Policy Considerations for Deep Learning in NLP](https://aclanthology.org/P19-1355/) · ACL 2019 · 资源成本核算
2. **Green AI**　[Green AI](https://arxiv.org/abs/1907.10597) · [Communications of the ACM 2020](https://doi.org/10.1145/3381831) · 效率报告规范
3. **Carbon Emissions**　[Carbon Emissions and Large Neural Network Training](https://arxiv.org/abs/2104.10350) · arXiv 2021 · 排放敏感性分析
4. **BLOOM Footprint**　[Estimating the Carbon Footprint of BLOOM, a 176B Parameter Language Model](https://arxiv.org/abs/2211.02001) · [JMLR 2023](https://www.jmlr.org/papers/v24/23-0069.html) · 生命周期盘点
5. **Zeus**　[Zeus: Understanding and Optimizing GPU Energy Consumption of DNN Training](https://www.usenix.org/conference/nsdi23/presentation/you) · NSDI 2023 · 批量与功率联合选择
6. **Perseus**　[Reducing Energy Bloat in Large Model Training](https://arxiv.org/abs/2312.06902) · [SOSP 2024](https://doi.org/10.1145/3694715.3695970) · 关键路径与频率控制
7. **DynamoLLM**　[DynamoLLM: Designing LLM Inference Clusters for Performance and Energy Efficiency](https://arxiv.org/abs/2408.00741) · [HPCA 2025](https://doi.org/10.1109/hpca61900.2025.00102) · 弹性配置与功耗
8. **Kareus**　[Kareus: Joint Reduction of Dynamic and Static Energy in Large Model Training](https://www.usenix.org/conference/osdi26/presentation/wu-ruofan) · OSDI 2026 · 内核调度与调频

**读后自测**　给两个部署方案做一张可复算的表，列出单位有效请求的能量、测量边界、供电地区和延迟约束。找出一种能让排序翻转的负载变化。

延伸阅读　[GPU 集群、公平性与资源隔离](#cluster) · [在线推理与多租户调度](#serving)

<a id="ingestion"></a>

### 训练数据管道、缓存与样本顺序

加速器在等数据时，怎样定位瓶颈，又保证重排和复用不改变样本语义？

从读盘、解码、增强和组批的观测开始，再对照共享缓存、预处理服务与调度优化。最后看多模态训练中的跨机房传输和检查点竞争。

缓存靠近训练端可以减少重复计算，但缓存随机增强后的样本可能改变多样性。评估还要核对样本覆盖、重复次数、种子和变换版本，尤其在多作业复用时。

1. **tf.data**　[tf.data: a machine learning data processing framework](https://doi.org/10.14778/3476311.3476374) · PVLDB 2021 · 输入流水线
2. **Data Stalls**　[Analyzing and mitigating data stalls in DNN training](https://doi.org/10.14778/3446095.3446100) · PVLDB 2021 · 分阶段测量
3. **Quiver**　[Quiver: An Informed Storage Cache for Deep Learning](https://www.usenix.org/conference/fast20/presentation/kumar) · FAST 2020 · 作业感知存储
4. **Cachew**　[Cachew: Machine Learning Input Data Processing as a Service](https://www.usenix.org/conference/atc22/presentation/graur) · USENIX ATC 2022 · 弹性预处理
5. **SHADE**　[SHADE: Enable Fundamental Cacheability for Distributed Deep Learning Training](https://www.usenix.org/conference/fast23/presentation/khan) · FAST 2023 · 分布式训练缓存
6. **Pecan**　[Pecan: Cost-Efficient ML Data Preprocessing with Automatic Transformation Ordering and Hybrid Placement](https://www.usenix.org/conference/atc24/presentation/graur) · USENIX ATC 2024 · 混合放置
7. **Seneca**　[Preparation Meets Opportunity: Enhancing Data Preprocessing for ML Training With Seneca](https://www.usenix.org/conference/fast26/presentation/desai) · FAST 2026 · 多级表示缓存
8. **大规模预训练数据管道**　[Teaching the Old Dog New Tricks: Building Efficient Data Pipelines for Large-Scale LLM Pre-Training (Operational Systems)](https://www.usenix.org/conference/osdi26/presentation/chen-luofan) · OSDI 2026 · 端到端运行测量

**读后自测**　把一个样本从原始字节到进入批次的过程画成图。为每个可缓存节点写出缓存键、失效条件与读取权限，再比较两次训练的样本分布。

延伸阅读　[数据来源、许可与供应链](#lineage) · [显存预算、重计算与分层卸载](#offload)

<a id="numerics"></a>

### 低精度训练与数值稳定性

损失突然跳高时，如何区分优化本身、数值表示和规模变化的影响？

先追踪优化器状态与高精度权重，比较 FP16、BF16 与 FP8 的表示范围。再对照缩放策略、低成本压力实验与训练稳定性分析。

降低位宽会改变舍入、动态范围和累加误差。安全上线前需要按层观察激活、梯度、优化器状态和溢出，结合质量曲线决定是否恢复精度，单次训练成功不足以排除罕见失稳。

1. **Adam**　[Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980) · arXiv 2014 · 自适应优化
2. **Mixed Precision Training**　[Mixed Precision Training](https://arxiv.org/abs/1710.03740) · [ICLR 2018](https://openreview.net/forum?id=r1gs9JgRZ) · 混合精度
3. **BFLOAT16**　[A Study of BFLOAT16 for Deep Learning Training](https://arxiv.org/abs/1905.12322) · arXiv 2019 · 浮点格式对照
4. **FP8 Formats**　[FP8 Formats for Deep Learning](https://arxiv.org/abs/2209.05433) · arXiv 2022 · 格式与缩放设计
5. **FP8 Quantization**　[FP8 Quantization: The Power of the Exponent](https://proceedings.neurips.cc/paper_files/paper/2022/hash/5e07476b6bd2497e1fbd11b8f0b2de3c-Abstract-Conference.html) · NeurIPS 2022 · 低位宽误差分析
6. **FP8-LM**　[FP8-LM: Training FP8 Large Language Models](https://arxiv.org/abs/2310.18313) · arXiv 2023 · 渐进式精度缩减
7. **Small-scale Proxies**　[Small-scale proxies for large-scale Transformer training instabilities](https://arxiv.org/abs/2309.14322) · [ICLR 2024](https://openreview.net/forum?id=d8w0pmvXbZ) · 代理实验与范数跟踪
8. **Spike No More**　[Spike No More: Stabilizing the Pre-training of Large Language Models](https://arxiv.org/abs/2312.16903) · arXiv 2023 · 预训练稳定性分析

**读后自测**　为一次精度切换设计回归记录，固定输入、随机种子和初始化。列出要跟踪的溢出、梯度峰值、舍入差异和恢复策略，说明每项能排除什么因素。

延伸阅读　[故障恢复与训练正确性](#resilience) · [量化、适配器与版本治理](#adapters)

<a id="offload"></a>

### 显存预算、重计算与分层卸载

同一块 GPU 上，哪些张量值得保留，哪些适合重算或移到主机？

从反向传播所需的激活开始，分开计算峰值容量和传输时间。再把优化器、参数和 KV 缓存放到不同存储层，比较训练与推理的等待代价。

交换、重算和分片可以叠加，但可利用的带宽取决于传输能否与计算重叠。推理场景还要区分离线吞吐和单请求尾延迟。跨介质保存状态时，临时副本也应进入清理清单。

1. **Sublinear Memory**　[Training Deep Nets with Sublinear Memory Cost](https://arxiv.org/abs/1604.06174) · arXiv 2016 · 梯度检查点
2. **Checkmate · 重算**　[Breaking the Memory Wall with Optimal Tensor Rematerialization](https://arxiv.org/abs/1910.02653) · [MLSys 2020](https://proceedings.mlsys.org/paper_files/paper/2020/hash/0b816ae8f06f8dd3543dc3d9ef196cab-Abstract.html) · 张量重物化
3. **Capuchin**　[Capuchin: Tensor-based GPU Memory Management for Deep Learning](https://doi.org/10.1145/3373376.3378505) · ASPLOS 2020 · 张量生命周期
4. **ZeRO-Offload**　[ZeRO-Offload: Democratizing Billion-Scale Model Training](https://www.usenix.org/conference/atc21/presentation/ren-jie) · USENIX ATC 2021 · 异构训练
5. **ZeRO-Infinity**　[ZeRO-infinity: breaking the GPU memory wall for extreme scale deep learning](https://arxiv.org/abs/2104.07857) · [SC 2021](https://doi.org/10.1145/3458817.3476205) · 分层参数调度
6. **FlexGen**　[FlexGen: High-Throughput Generative Inference of Large Language Models with a Single GPU](https://arxiv.org/abs/2303.06865) · [ICML 2023](https://proceedings.mlr.press/v202/sheng23a.html) · 推理卸载
7. **激活与混合并行**　[Accelerating the Training of Large Language Models using Efficient Activation Rematerialization and Optimal Hybrid Parallelism](https://www.usenix.org/conference/atc24/presentation/yuan) · USENIX ATC 2024 · 联合并行规划
8. **SolidAttention**　[SolidAttention: Low-Latency SSD-based Serving on Memory-Constrained PCs](https://www.usenix.org/conference/fast26/presentation/zheng) · FAST 2026 · 稀疏注意力与存储

**读后自测**　给一个显存不足的训练任务画时间线，标出反向计算前最后一次预取时刻，再检查主机与磁盘副本何时释放。

延伸阅读　[分布式训练与并行策略](#parallel) · [KV 缓存、复用与隔离](#kv)

<a id="rl-systems"></a>

### 强化学习训练系统与策略版本

采样、打分和更新分布在许多设备上，怎么知道一条轨迹用的是哪版策略？

从异步探索与分离式采样出发，跟踪数据流与参数流的方向。再看大语言模型后训练，比较模型重排、生成长尾和训练资源调度。

训练吞吐要结合有效样本质量解释。异步采样需要量化策略滞后，同步采样仍有长尾和设备空闲。比较系统时，应固定奖励口径、采样参数和目标质量，记录丢弃及重放的轨迹。

1. **A3C**　[Asynchronous Methods for Deep Reinforcement Learning](https://proceedings.mlr.press/v48/mniha16.html) · ICML 2016 · 并行采样与更新
2. **IMPALA**　[IMPALA: Scalable Distributed Deep-RL with Importance Weighted Actor-Learner Architectures](https://proceedings.mlr.press/v80/espeholt18a.html) · ICML 2018 · 离策略修正
3. **Sample Factory**　[Sample Factory: Egocentric 3D Control from Pixels at 100000 FPS with Asynchronous Reinforcement Learning](https://proceedings.mlr.press/v119/petrenko20a.html) · ICML 2020 · 异步数据流水线
4. **MSRL**　[MSRL: Distributed Reinforcement Learning with Dataflow Fragments](https://www.usenix.org/conference/atc23/presentation/zhu-huanzhou) · USENIX ATC 2023 · 分布式执行抽象
5. **ReaL**　[ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation](https://arxiv.org/abs/2406.14088) · arXiv 2024 · 参数重分配
6. **HybridFlow**　[HybridFlow: A Flexible and Efficient RLHF Framework](https://arxiv.org/abs/2409.19256) · [EuroSys 2025](https://doi.org/10.1145/3689031.3696075) · 混合控制流
7. **RollPacker**　[RollPacker: Taming Long-Tail Rollouts for RL Post-Training with Tail Batching](https://www.usenix.org/conference/nsdi26/presentation/gao-wei) · NSDI 2026 · 尾批调度
8. **RLinf**　[RLinf: Flexible and Efficient Large-Scale Reinforcement Learning via Macro-to-Micro Flow Transformation](https://www.usenix.org/conference/osdi26/presentation/yu-chao) · OSDI 2026 · 时空任务分解

**读后自测**　为一次更新画出轨迹、奖励、策略和参考模型的版本关系。若一个采样节点中途退出，指出哪些样本能恢复使用，哪些需要重新验证。

延伸阅读　[人类反馈、偏好与可扩展监督](#oversight) · [故障恢复与训练正确性](#resilience)

<a id="compression"></a>

### 模型剪枝、蒸馏与发布回归

一个小模型在平均分上接近原模型，怎样确认重要能力没有在压缩中丢失？

沿蒸馏和剪枝两条路线比较信息损失，观察单样本分歧和稀疏结构。再读大模型一次性剪枝与真实硬件执行，最后回到版本验收。

稀疏权重、体积下降与服务变快之间没有固定换算关系。生产替换需要同时报告有效内核、真实批次下的速度、长尾任务回归和师生模型的分歧样本。

1. **Knowledge Distillation**　[Distilling the Knowledge in a Neural Network](https://arxiv.org/abs/1503.02531) · arXiv 2015 · 温度蒸馏
2. **Deep Compression**　[Deep Compression: Compressing Deep Neural Networks with Pruning, Trained Quantization and Huffman Coding](https://arxiv.org/abs/1510.00149) · arXiv 2015 · 多阶段压缩
3. **Lottery Ticket Hypothesis**　[The Lottery Ticket Hypothesis: Finding Sparse, Trainable Neural Networks](https://arxiv.org/abs/1803.03635) · arXiv 2018 · 子网络与重训
4. **Compression Forgetting**　[What Do Compressed Deep Neural Networks Forget?](https://arxiv.org/abs/1911.05248) · arXiv 2019 · 样本级回归
5. **Distillation Fidelity**　[Does Knowledge Distillation Really Work?](https://proceedings.neurips.cc/paper_files/paper/2021/hash/376c6b9ff3bedbbea56751a84fffc10c-Abstract.html) · NeurIPS 2021 · 分布一致性
6. **SparseGPT**　[SparseGPT: Massive Language Models Can be Accurately Pruned in One-Shot](https://arxiv.org/abs/2301.00774) · [ICML 2023](https://proceedings.mlr.press/v202/frantar23a.html) · 局部重构剪枝
7. **Wanda**　[A Simple and Effective Pruning Approach for Large Language Models](https://arxiv.org/abs/2306.11695) · [ICLR 2024](https://openreview.net/forum?id=PxoFut3dWW) · 激活感知剪枝
8. **GeneralSparse**　[GeneralSparse: Bridging the Gap in SpMM for Pruned Large Language Model Inference on GPUs](https://www.usenix.org/conference/atc25/presentation/wang-yaoyu) · USENIX ATC 2025 · 稀疏矩阵内核

**读后自测**　给一次模型替换设计放行表，包括磁盘体积、常驻显存、首词延迟、关键任务逐项变化和回滚条件。保留教师正确而新版本失败的样本做独立回归。

延伸阅读　[量化、适配器与版本治理](#adapters) · [长尾切片与最差群体可靠性](#subgroups)

<a id="on-device"></a>

### 端侧推理、资源争用与隐私边界

把推理搬到手机后，哪些数据还会离开设备，哪些开销会转嫁给前台应用？

先对照纯本地、云端和分段执行，再读小模型结构、有限内存下的权重读取和移动端调度。最后把交互卡顿纳入验收。

设备内执行可以缩小数据传输面，端云切分仍需单独检查中间状态和输出可见性。内存、闪存、功耗与界面流畅度常由不同组件共享，孤立的生成速度不足以代表实际表现。

1. **Neurosurgeon**　[Neurosurgeon: Collaborative Intelligence Between the Cloud and Mobile Edge](https://doi.org/10.1145/3037697.3037698) · ASPLOS 2017 · 分层执行决策
2. **Salted Inference**　[Salted Inference: Enhancing Privacy while Maintaining Efficiency of Split Inference in Mobile Computing](https://arxiv.org/abs/2310.13384) · [HotMobile 2024](https://doi.org/10.1145/3638550.3641131) · 端云隐私边界
3. **MobileLLM**　[MobileLLM: Optimizing Sub-billion Parameter Language Models for On-Device Use Cases](https://arxiv.org/abs/2402.14905) · [ICML 2024](https://proceedings.mlr.press/v235/liu24ce.html) · 小模型架构对照
4. **LLM in a Flash**　[LLM in a flash: Efficient Large Language Model Inference with Limited Memory](https://arxiv.org/abs/2312.11514) · [ACL 2024](https://aclanthology.org/2024.acl-long.678/) · 按需加载与布局
5. **PowerInfer-2**　[PowerInfer-2: Fast Large Language Model Inference on a Smartphone](https://arxiv.org/abs/2406.06282) · arXiv 2024 · 神经元分组调度
6. **CLONE**　[CLONE: Customizing LLMs for Efficient Latency-Aware Inference at the Edge](https://www.usenix.org/conference/atc25/presentation/tian) · USENIX ATC 2025 · 模型与设备协同
7. **MobileLLM-Flash**　[MobileLLM-Flash: Latency-Guided On-Device LLM Design for Industry Scale Deployment](https://arxiv.org/abs/2603.15954) · [ACL Industry 2026](https://aclanthology.org/2026.acl-industry.51/) · 硬件在环搜索
8. **Sereno**　[Inference in the Shadows: Taming Memory Bandwidth Contention in Mobile LLM Inference with Sereno](https://www.usenix.org/conference/osdi26/presentation/xin) · OSDI 2026 · 共享内存带宽治理

**读后自测**　为一个手机上的文档助手画本地、云端和端云协作的数据流。给每条跨设备边标出数据类型、保留周期和授权，再给前台交互设置独立的性能上限。

延伸阅读　[共享 GPU、前缀隐私与服务隔离](#isolation) · [隐私保护推理](#private-inference)

<a id="service-metrics"></a>

### 推理服务测量、尾延迟与有效吞吐

同一台服务器每秒输出更多词元时，用户是否真的等得更少？

先了解大规模服务为何放大尾延迟，再看预填充与生成的不同资源需求。用真实请求分布、可控模拟和端到端跟踪交叉核实基准结果。

服务水平目标要明确计时起点、首词和后续间隔的定义。排队、超时、取消、客户端瓶颈和重试都可能改变结论。有效吞吐最好同时说明成功请求比例与单位时间完成量。

1. **The Tail at Scale**　[The tail at scale](https://doi.org/10.1145/2408776.2408794) · Communications of the ACM 2013 · 尾延迟分析
2. **Splitwise**　[Splitwise: Efficient Generative LLM Inference Using Phase Splitting](https://arxiv.org/abs/2311.18677) · [ISCA 2024](https://doi.org/10.1109/isca59077.2024.00019) · 分阶段推理
3. **BurstGPT**　[BurstGPT: A Real-world Workload Dataset to Optimize LLM Serving Systems](https://arxiv.org/abs/2401.17644) · arXiv 2024 · 工作负载轨迹
4. **Vidur**　[Vidur: A Large-Scale Simulation Framework For LLM Inference](https://arxiv.org/abs/2405.05465) · [MLSys 2024](https://proceedings.mlsys.org/paper_files/paper/2024/hash/b74a8de47d2b3c928360e0a011f48351-Abstract-Conference.html) · 离散事件模拟
5. **Revisiting SLOs**　[Revisiting Service Level Objectives and System Level Metrics in Large Language Model Serving](https://arxiv.org/abs/2410.14257) · arXiv 2024 · 指标反例分析
6. **ServeGen**　[ServeGen: Workload Characterization and Generation of Large Language Model Serving in Production](https://arxiv.org/abs/2505.09999) · [NSDI 2026](https://www.usenix.org/conference/nsdi26/presentation/xiang-servegen) · 负载建模与生成
7. **Measurement Bias**　[Identifying and Mitigating Systemic Measurement Bias in Production LLM Inference Benchmarks](https://arxiv.org/abs/2605.24217) · arXiv 2026 · 端到端计时审计
8. **StriaTrace**　[StriaTrace: Efficient Tracing and Diagnosis for Online LLM Inference (Operational Systems)](https://www.usenix.org/conference/osdi26/presentation/wu-haonan) · OSDI 2026 · 分布式跟踪与诊断

**读后自测**　设计一个含短问答和长文档的负载。报告到达时间、首词延迟、词间隔、总完成时间及被拒请求，再检查把超时样本去掉后排名是否反转。

延伸阅读　[在线推理与多租户调度](#serving) · [生产 ML、监控与分布漂移](#operations)

<a id="vector-store"></a>

### 向量库更新、过滤与权限同步

数据新增、删除或撤权后，近邻索引还能返回哪些结果？

从量化造成的近似误差开始，区分向量表示、索引维护、属性过滤和访问控制四层。先测稳定数据集，再给写入、过滤和授权更新增加压力。

静态召回率只能描述固定集合。持续更新时还要考察新向量生效时间、删除传播、查询长尾，以及针对每个用户的可见集合。相似度过滤和授权判定需要各自验证。

1. **Product Quantization**　[Product Quantization for Nearest Neighbor Search](https://doi.org/10.1109/tpami.2010.57) · IEEE TPAMI 2011 · 乘积量化
2. **ScaNN**　[Accelerating Large-Scale Inference with Anisotropic Vector Quantization](https://proceedings.mlr.press/v119/guo20h.html) · ICML 2020 · 各向异性量化
3. **Milvus**　[Milvus: A Purpose-Built Vector Data Management System](https://doi.org/10.1145/3448016.3457550) · SIGMOD 2021 · 向量数据管理
4. **FreshDiskANN**　[FreshDiskANN: A Fast and Accurate Graph-Based ANN Index for Streaming Similarity Search](https://arxiv.org/abs/2105.09613) · arXiv 2021 · 流式图维护
5. **SPFresh**　[SPFresh: Incremental In-Place Update for Billion-Scale Vector Search](https://doi.org/10.1145/3600006.3613166) · SOSP 2023 · 增量原位更新
6. **ACORN**　[ACORN: Performant and Predicate-Agnostic Search Over Vector Embeddings and Structured Data](https://arxiv.org/abs/2403.04871) · [PACMMOD 2024](https://doi.org/10.1145/3654923) · 带谓词的图搜索
7. **OdinANN**　[OdinANN: Direct Insert for Consistently Stable Performance in Billion-Scale Graph-Based Vector Search](https://www.usenix.org/conference/fast26/presentation/guo) · FAST 2026 · 磁盘图直接插入
8. **HONEYBEE**　[HONEYBEE: Efficient Role-based Access Control for Vector Databases via Dynamic Partitioning](https://arxiv.org/abs/2505.01538) · [PACMMOD 2026](https://doi.org/10.1145/3786625) · 角色感知分区

**读后自测**　设计一段写入、查询、撤权、再次查询的测试时间线。为每一步建立授权后的精确近邻基线，分别记录漏检、越界和生效延迟。

延伸阅读　[向量索引与 RAG 权限边界](#retrieval) · [机器遗忘与可审计删除](#erasure)

<a id="annotation"></a>

### 标注分歧、噪声学习与测试集复核

当标签本身有错，如何判断模型学错、样本很难还是标注标准有分歧？

先用多标注者模型理解隐藏真值和观测标签，再比较样本重加权、同伴筛选与半监督学习。最后将错误估计用于评测集复核。

自动筛出的可疑样本只是复核候选。模型偏差、类别重叠和罕见场景都可能造成低置信度。既要看平均准确率，也要检查少数类留存率与标注一致性。

1. **Dawid–Skene**　[Maximum Likelihood Estimation of Observer Error-Rates Using the EM Algorithm](https://doi.org/10.2307/2346806) · JRSS C 1979 · 潜变量与期望最大化
2. **Learning to Reweight**　[Learning to Reweight Examples for Robust Deep Learning](https://proceedings.mlr.press/v80/ren18a.html) · ICML 2018 · 元学习重加权
3. **Co-teaching**　[Co-teaching: Robust training of deep neural networks with extremely noisy labels](https://proceedings.neurips.cc/paper_files/paper/2018/hash/a19744e268754fb0148b017647355b7b-Abstract.html) · NeurIPS 2018 · 同伴筛选
4. **SELFIE**　[SELFIE: Refurbishing Unclean Samples for Robust Deep Learning](https://proceedings.mlr.press/v97/song19b.html) · ICML 2019 · 预测历史与重标
5. **DivideMix**　[DivideMix: Learning with Noisy Labels as Semi-supervised Learning](https://arxiv.org/abs/2002.07394) · [ICLR 2020](https://openreview.net/forum?id=HJgExaVtwr) · 半监督噪声学习
6. **Confident Learning**　[Confident Learning: Estimating Uncertainty in Dataset Labels](https://arxiv.org/abs/1911.00068) · [JAIR 2021](https://doi.org/10.1613/jair.1.12125) · 标签错误排序
7. **Instance-Level Noise**　[Understanding Instance-Level Label Noise: Disparate Impacts and Treatments](https://proceedings.mlr.press/v139/liu21a.html) · ICML 2021 · 实例相关噪声
8. **Test Set Errors**　[Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks](https://arxiv.org/abs/2103.14749) · [NeurIPS Datasets and Benchmarks 2021](https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/hash/f2217062e9a397a1dca429e7d70bc6ca-Abstract-round1.html) · 基准人工复标

**读后自测**　为一次训练集复核安排固定预算。让高置信冲突样本、低频类别和随机样本各占一部分，记录复标前后的分歧率、保留率与测试集排名。

延伸阅读　[训练数据完整性与后门防护](#sanitization) · [数据归因、去重与训练集选择](#attribution)

<a id="contamination"></a>

### 评测污染、时间切分与可复核榜单

一份榜单的分数，有多少来自泛化，有多少可能来自模型提前见过题目？

先读基准泄漏的来源和治理建议，区分逐字重复、翻译复用与语义重合。再对照基于输出、相对表现和跨语言对照的证据，最后读持续更新的基准。

检测结果很少能单独证明训练时发生了什么。可靠评测要同时保留时间线、题库版本、训练数据声明和未公开的复核样本。新收集的题也可能只是在复述旧知识。

1. **Benchmark Contamination**　[NLP Evaluation in trouble: On the Need to Measure LLM Data Contamination for each Benchmark](https://aclanthology.org/2023.findings-emnlp.722/) · Findings of EMNLP 2023 · 评测数据审计
2. **Test Data Governance**　[Stop Uploading Test Data in Plain Text: Practical Strategies for Mitigating Data Contamination by Evaluation Benchmarks](https://aclanthology.org/2023.emnlp-main.308/) · EMNLP 2023 · 测试集生命周期
3. **Contamination Survey**　[Unveiling the Spectrum of Data Contamination in Language Model: A Survey from Detection to Remediation](https://aclanthology.org/2024.findings-acl.951/) · Findings of ACL 2024 · 方法综述
4. **CDD**　[Generalization or Memorization: Data Contamination and Trustworthy Evaluation for Large Language Models](https://aclanthology.org/2024.findings-acl.716/) · Findings of ACL 2024 · 分布集中度
5. **Cross-lingual Contamination**　[Data Contamination Can Cross Language Barriers](https://aclanthology.org/2024.emnlp-main.990/) · EMNLP 2024 · 跨语言对照
6. **ConStat**　[ConStat: Performance-Based Contamination Detection in Large Language Models](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a7f89793b9e6f8c6568dbbb6ff727b9b-Abstract-Conference.html) · NeurIPS 2024 · 相对表现检验
7. **LiveBench**　[LiveBench: A Challenging, Contamination-Limited LLM Benchmark](https://arxiv.org/abs/2406.19314) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/e4a46394ba5378b3f9a186a5b4c650d1-Abstract-Conference.html) · 持续更新评测
8. **AntiLeakBench**　[AntiLeakBench: Preventing Data Contamination by Automatically Constructing Benchmarks with Updated Real-World Knowledge](https://aclanthology.org/2025.acl-long.901/) · ACL 2025 · 时效知识构题

**读后自测**　为一份模型评测写发布说明，列明数据截止日、公开时间、相似题检查、近期题复测与不确定性。将可确定的重合和间接线索分别记录。

延伸阅读　[数据来源、许可与供应链](#lineage) · [从能力测试到部署验收](#assurance)

<a id="explanations"></a>

### 模型解释、归因与可信度复查

一份解释看起来有道理，怎样验证它确实反映了模型的决策依据？

先区分局部替代模型、特征贡献和概念方向，再读解释随机化测试、敏感性和不变性。最后用反事实预测检查自然语言解释。

解释输入特征、定位训练样本和证明程序正确具有不同证据要求。选择背景分布、基线和扰动方式会改变解释。上线审计需要保存模型版本与解释设置，配合受控对照。

1. **LIME**　["Why Should I Trust You?": Explaining the Predictions of Any Classifier](https://arxiv.org/abs/1602.04938) · [KDD 2016](https://doi.org/10.1145/2939672.2939778) · 局部替代模型
2. **SHAP**　[A Unified Approach to Interpreting Model Predictions](https://proceedings.neurips.cc/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html) · NeurIPS 2017 · 加性归因
3. **Integrated Gradients**　[Axiomatic Attribution for Deep Networks](https://proceedings.mlr.press/v70/sundararajan17a.html) · ICML 2017 · 路径积分归因
4. **TCAV**　[Interpretability Beyond Feature Attribution: Quantitative Testing with Concept Activation Vectors (TCAV)](https://proceedings.mlr.press/v80/kim18d.html) · ICML 2018 · 概念激活向量
5. **Saliency Sanity Checks**　[Sanity Checks for Saliency Maps](https://proceedings.neurips.cc/paper_files/paper/2018/hash/294a8ed24b1ad22ec2e7efea049b8737-Abstract.html) · NeurIPS 2018 · 随机化对照
6. **Infidelity and Sensitivity**　[On the (In)fidelity and Sensitivity of Explanations](https://proceedings.neurips.cc/paper_files/paper/2019/hash/a7471fdc77b3435276507cc8f2dc2569-Abstract.html) · NeurIPS 2019 · 解释指标
7. **Explanation Equivariance**　[Evaluating the Robustness of Interpretability Methods through Explanation Invariance and Equivariance](https://proceedings.neurips.cc/paper_files/paper/2023/hash/e1f418450107c4a0ddc16d008d131573-Abstract-Conference.html) · NeurIPS 2023 · 不变性与等变性
8. **Counterfactual Simulatability**　[Do Models Explain Themselves? Counterfactual Simulatability of Natural Language Explanations](https://proceedings.mlr.press/v235/chen24bl.html) · ICML 2024 · 反事实可模拟性

**读后自测**　挑一条模型分类结果，分别改变解释基线、无关输入和模型参数。预先写下哪些解释应保持稳定、哪些必须随之改变，再与实际结果对照。

延伸阅读　[数据归因、去重与训练集选择](#attribution) · [可验证训练与推理审计](#verification)

<a id="ood"></a>

### 分布外输入识别与上线阈值

线上输入偏离训练分布时，系统应凭什么转交人工复核？

先区分分类出错、模型不确定和分布外输入。沿最大置信度、特征距离、能量函数和近邻距离比较拒绝分数，再看统一评测协议。

同一个分数在远离训练域的样本上很好用，遇到相近类别或新的采集条件却可能失准。不同模型需重新估计工作阈值，并把误报量与人工复核容量联系起来。

1. **Maximum Softmax**　[A Baseline for Detecting Misclassified and Out-of-Distribution Examples in Neural Networks](https://arxiv.org/abs/1610.02136) · [ICLR 2017](https://openreview.net/references/pdf?id=Hyg_kKPOx) · 置信度基线
2. **Uncertainty under Shift**　[Can you trust your model's uncertainty? Evaluating predictive uncertainty under dataset shift](https://arxiv.org/abs/1906.02530) · [NeurIPS 2019](https://proceedings.neurips.cc/paper_files/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html) · 漂移分级评测
3. **Mahalanobis Score**　[A Simple Unified Framework for Detecting Out-of-Distribution Samples and Adversarial Attacks](https://proceedings.neurips.cc/paper_files/paper/2018/hash/abdeb6f575ac5c6676b747bca8d09cc2-Abstract.html) · NeurIPS 2018 · 类条件距离
4. **Likelihood Ratios**　[Likelihood Ratios for Out-of-Distribution Detection](https://proceedings.neurips.cc/paper_files/paper/2019/hash/1e79596878b2320cac26dd792a6c51c9-Abstract.html) · NeurIPS 2019 · 似然比
5. **Energy Score**　[Energy-based Out-of-distribution Detection](https://proceedings.neurips.cc/paper_files/paper/2020/hash/f5496252609c43eb8a3d147ab9b9c006-Abstract.html) · NeurIPS 2020 · 能量分数
6. **ReAct · 激活校正**　[ReAct: Out-of-distribution Detection With Rectified Activations](https://proceedings.neurips.cc/paper_files/paper/2021/hash/01894d6f048493d2cacde3c579c315a3-Abstract.html) · NeurIPS 2021 · 激活截断
7. **Deep kNN**　[Out-of-Distribution Detection with Deep Nearest Neighbors](https://proceedings.mlr.press/v162/sun22d.html) · ICML 2022 · 特征近邻距离
8. **OpenOOD**　[OpenOOD: Benchmarking Generalized Out-of-Distribution Detection](https://proceedings.neurips.cc/paper_files/paper/2022/hash/d201587e3a84fc4761eadc743e9b3f35-Abstract-Datasets_and_Benchmarks.html) · NeurIPS 2022 · 分布外检测基准

**读后自测**　给两种漂移场景分别画出误报率与检出率。将每日复核上限定为固定值，根据真实流量占比重新选择阈值，解释结果为何不同。

延伸阅读　[生产 ML、监控与分布漂移](#operations) · [事实可信度、校准与拒答](#evidence)

<a id="subgroups"></a>

### 长尾切片与最差群体可靠性

整体质量提高了，是否有一小部分用户的任务反而更不可靠？

从连续训练中少数群体被忽略的机制切入，再看已知分组的稳健优化、未知分组的代理方法和特征修正。最后检查选择超参数的依据。

最差组表现与组别定义、样本量和模型选择规则都有关。无训练组标签不代表验证阶段不需要组信息。服务监控宜同时保留总体、关键切片和样本不确定性。

1. **Fairness without Demographics**　[Fairness Without Demographics in Repeated Loss Minimization](https://proceedings.mlr.press/v80/hashimoto18a.html) · ICML 2018 · 动态用户分布
2. **Group DRO**　[Distributionally Robust Neural Networks for Group Shifts: On the Importance of Regularization for Worst-Case Generalization](https://arxiv.org/abs/1911.08731) · [ICLR 2020](https://openreview.net/references/pdf?id=ED0XTrKrfp) · 群体分布鲁棒优化
3. **GEORGE**　[No Subclass Left Behind: Fine-Grained Robustness in Coarse-Grained Classification Problems](https://proceedings.neurips.cc/paper_files/paper/2020/hash/e0688d13958a19e087e123148555e4b4-Abstract.html) · NeurIPS 2020 · 表示聚类与稳健训练
4. **Learning from Failure**　[Learning from Failure: De-biasing Classifier from Biased Classifier](https://proceedings.neurips.cc/paper_files/paper/2020/hash/eddc3427c5d77843c2253f1e799fe933-Abstract.html) · NeurIPS 2020 · 偏置对照模型
5. **Just Train Twice**　[Just Train Twice: Improving Group Robustness without Training Group Information](https://proceedings.mlr.press/v139/liu21f.html) · ICML 2021 · 错误样本重加权
6. **Correct-N-Contrast**　[Correct-N-Contrast: a Contrastive Approach for Improving Robustness to Spurious Correlations](https://proceedings.mlr.press/v162/zhang22z.html) · ICML 2022 · 对照样本构造
7. **Automatic Feature Reweighting**　[Simple and Fast Group Robustness by Automatic Feature Reweighting](https://proceedings.mlr.press/v202/qiu23c.html) · ICML 2023 · 特征重加权
8. **Group Robustness in Detail**　[The Group Robustness is in the Details: Revisiting Finetuning under Spurious Correlations](https://proceedings.neurips.cc/paper_files/paper/2024/hash/dc4db2ff2c1aefce3b594f821ea82fe6-Abstract-Conference.html) · NeurIPS 2024 · 微调对照实验

**读后自测**　为一个问答服务按语言与输入长度划分切片。记录每组样本量、成功率和区间，在总体改善但某组退化时给出可执行的发布准则。

延伸阅读　[标注分歧、噪声学习与测试集复核](#annotation) · [分布外输入识别与上线阈值](#ood)

<a id="agency"></a>

### 智能体架构与行动边界

语言模型从回答问题走向执行任务，哪一步开始改变外部世界？

先看检索辅助回答和模块化架构，再比较交替决策、学习调用、计划与观测分离以及通用智能体框架。

外部观测、模型计划和有副作用的工具调用可以分别实现。安全设计的起点是标明权威指令来自哪里，谁有权让一个计划真正生效。

1. **WebGPT**　[WebGPT: Browser-assisted question-answering with human feedback](https://arxiv.org/abs/2112.09332) · arXiv 2021 · 工具辅助问答
2. **MRKL**　[MRKL Systems: A modular, neuro-symbolic architecture that combines large language models, external knowledge sources and discrete reasoning](https://arxiv.org/abs/2205.00445) · arXiv 2022 · 模块化系统
3. **ReAct**　[ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) · [ICLR 2023](https://openreview.net/forum?id=WE_vluYUL-X) · 交互范式
4. **Toolformer**　[Toolformer: Language Models Can Teach Themselves to Use Tools](https://arxiv.org/abs/2302.04761) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/d842425e4bf79ba039352da0f658a906-Abstract-Conference.html) · 工具学习
5. **SayCan**　[Do As I Can, Not As I Say: Grounding Language in Robotic Affordances](https://arxiv.org/abs/2204.01691) · [CoRL 2022](https://proceedings.mlr.press/v205/ichter23a.html) · 可执行性
6. **ReWOO**　[ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models](https://arxiv.org/abs/2305.18323) · arXiv 2023 · 计划分离
7. **LLMCompiler**　[An LLM Compiler for Parallel Function Calling](https://arxiv.org/abs/2312.04511) · [ICML 2024](https://proceedings.mlr.press/v235/kim24y.html) · 并行编排
8. **Autonomous Agents Survey**　[A Survey on Large Language Model based Autonomous Agents](https://arxiv.org/abs/2308.11432) · [Frontiers of Computer Science 2024](https://doi.org/10.1007/s11704-024-40231-1) · 体系综述

**读后自测**　给一次跨应用任务画出用户意图、模型输出、工具结果和环境变化四条线。哪些步骤只读，哪些需要重新确认？

延伸阅读　[工具选择、函数调用与 MCP](#tooluse) · [规划、搜索与自我修正](#planning)

<a id="planning"></a>

### 规划、搜索与自我修正

生成一份看似合理的计划，与找到可验证且获授权的行动序列有何差别？

从分步推理、任务分解和多样采样读起，再比较搜索、反思、过程评价与真实环境反馈。

增加搜索深度可以改善某些任务的解题能力，但也放大了成本与副作用机会。分支探索应发生在可模拟、可撤回的环境，真实操作另行授权。

1. **Chain of Thought**　[Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/9d5609613524ecf4f15af0f7b31abca4-Abstract-Conference.html) · 分步推理
2. **Least-to-Most**　[Least-to-Most Prompting Enables Complex Reasoning in Large Language Models](https://arxiv.org/abs/2205.10625) · [ICLR 2023](https://openreview.net/references/pdf?id=b93l8WgU8) · 任务分解
3. **Self-Consistency**　[Self-Consistency Improves Chain of Thought Reasoning in Language Models](https://arxiv.org/abs/2203.11171) · [ICLR 2023](https://openreview.net/forum?id=1PL1NIMMrw) · 多样采样
4. **Tree of Thoughts**　[Tree of Thoughts: Deliberate Problem Solving with Large Language Models](https://arxiv.org/abs/2305.10601) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/271db9922b8d1f4dd7aaef84ed5ac703-Abstract-Conference.html) · 计划搜索
5. **Self-Refine**　[Self-Refine: Iterative Refinement with Self-Feedback](https://arxiv.org/abs/2303.17651) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/91edff07232fb1b55a505a9e9f6c0ff3-Abstract-Conference.html) · 迭代反馈
6. **Process Supervision**　[Let's Verify Step by Step](https://arxiv.org/abs/2305.20050) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/aca97732e30bcf1303bc22ac3924fd16-Abstract-Conference.html) · 过程监督
7. **LATS**　[Language Agent Tree Search Unifies Reasoning Acting and Planning in Language Models](https://arxiv.org/abs/2310.04406) · [ICML 2024](https://proceedings.mlr.press/v235/zhou24r.html) · 交互搜索
8. **Voyager**　[Voyager: An Open-Ended Embodied Agent with Large Language Models](https://arxiv.org/abs/2305.16291) · arXiv 2023 · 长期学习

**读后自测**　选一个带写操作的任务，把草案生成、方案比较、模拟验证、用户批准和真实提交画成状态机。哪些状态可以重复进入？

延伸阅读　[任务目标、奖励与安全决策](#safe-rl) · [行为监控与独立审计](#control)

<a id="safe-rl"></a>

### 任务目标、奖励与安全决策

当智能体把指标做得很好，却偏离人的真实要求时，应该重写目标、增加约束，还是控制动作？

先用经典安全问题和格子世界建立概念，随后比较目标学习、约束优化、安全屏蔽和泛化评测。

规范不完整、目标泛化错误和执行环境变化可能产生相同的表面失败。安全奖励能提供训练信号，硬约束和独立评估仍需另外设计。

1. **Concrete Problems in AI Safety**　[Concrete Problems in AI Safety](https://arxiv.org/abs/1606.06565) · arXiv 2016 · 问题分类
2. **AI Safety Gridworlds**　[AI Safety Gridworlds](https://arxiv.org/abs/1711.09883) · arXiv 2017 · 受控实验
3. **Cooperative IRL**　[Cooperative Inverse Reinforcement Learning](https://arxiv.org/abs/1606.03137) · [NeurIPS 2016](https://proceedings.neurips.cc/paper/2016/hash/c3395dd46c34fa7fd8d729d8cf88b7a8-Abstract.html) · 协作决策
4. **Inverse Reward Design**　[Inverse Reward Design](https://arxiv.org/abs/1711.02827) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/32fdab6559cdfa4f167f8c31b9199643-Abstract.html) · 目标推断
5. **CPO**　[Constrained Policy Optimization](https://arxiv.org/abs/1705.10528) · [ICML 2017](https://proceedings.mlr.press/v70/achiam17a.html) · 约束优化
6. **Safe RL via Shielding**　[Safe Reinforcement Learning via Shielding](https://cdn.aaai.org/ojs/11797/11797-13-15325-1-2-20201228.pdf) · AAAI 2018 · 安全屏蔽
7. **Goal Misgeneralization**　[Goal Misgeneralization: Why Correct Specifications Aren't Enough For Correct Goals](https://arxiv.org/abs/2210.01790) · arXiv 2022 · 泛化研究
8. **Gridworlds Revisited**　[Reward Hacking in Language Model Agents: Revisiting AI Safety Gridworlds](https://arxiv.org/abs/2606.15385) · arXiv 2026 · 跨代复验

**读后自测**　为一个自动整理文件的任务分别定义奖励、禁止改变的状态、可逆操作与验收条件。构造一个得分高但让用户不满意的结果。

延伸阅读　[人的控制权、授权与中断](#human) · [人类反馈、偏好与可扩展监督](#oversight)

<a id="oversight"></a>

### 人类反馈、偏好与可扩展监督

当人无法逐步判断长任务时，应该怎样收集反馈、分解评估和校验裁判？

从轨迹偏好和摘要反馈到指令模型，再比较规则反馈、辩论、自动裁判和弱监督的能力边界。

偏好模型、规则裁判和执行结果核验能看到不同证据。集成到智能体时，需要明确哪些事实必须由环境验证，哪些价值判断保留给人。

1. **Deep RL from Human Preferences**　[Deep reinforcement learning from human preferences](https://arxiv.org/abs/1706.03741) · [NeurIPS 2017](https://proceedings.neurips.cc/paper_files/paper/2017/hash/d5e2c0adad503c91f91df240d0cd4e49-Abstract.html) · 偏好学习
2. **Summarization with Feedback**　[Learning to summarize from human feedback](https://arxiv.org/abs/2009.01325) · [NeurIPS 2020](https://proceedings.neurips.cc/paper/2020/hash/1f89885d556929e98d3ef9b86448f951-Abstract.html) · 反馈实验
3. **InstructGPT**　[Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/b1efde53be364a73914f58805a001731-Abstract-Conference.html) · 指令对齐
4. **Constitutional AI**　[Constitutional AI: Harmlessness from AI Feedback](https://arxiv.org/abs/2212.08073) · arXiv 2022 · 规则反馈
5. **AI Safety via Debate**　[AI safety via debate](https://arxiv.org/abs/1805.00899) · arXiv 2018 · 监督范式
6. **LLM-as-a-Judge**　[Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/91f18a1287b398d378ef22505bf41832-Abstract-Datasets_and_Benchmarks.html) · 评价方法
7. **Weak-to-Strong**　[Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision](https://arxiv.org/abs/2312.09390) · [ICML 2024](https://proceedings.mlr.press/v235/burns24b.html) · 弱监督
8. **Deliberative Alignment**　[Deliberative Alignment: Reasoning Enables Safer Language Models](https://arxiv.org/abs/2412.16339) · arXiv 2024 · 规则推理

**读后自测**　围绕一次资料整理任务写三条可执行验收条件和三条人工判断条件。评估自动裁判与人类分歧时，先检查哪项证据？

延伸阅读　[行为监控与独立审计](#control) · [人的控制权、授权与中断](#human)

<a id="evidence"></a>

### 事实可信度、校准与拒答

智能体什么时候应当查证、向人确认或放弃执行？

从预测校准与选择性分类建立度量，再读生成模型的自评、多次采样一致性、检索证据和纠错。

事实错误、置信度过高和不当行动需要不同控制。把答案生成质量接到动作决策前，应明确哪些证据缺失时必须停止。

1. **Calibration**　[On Calibration of Modern Neural Networks](https://arxiv.org/abs/1706.04599) · [ICML 2017](https://proceedings.mlr.press/v70/guo17a.html) · 概率校准
2. **Selective Classification**　[Selective Classification for Deep Neural Networks](https://proceedings.neurips.cc/paper_files/paper/2017/hash/4a8423d5e91fda00bb7e46540e2b0cf1-Abstract.html) · NeurIPS 2017 · 选择性预测
3. **Conformal Prediction**　[A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification](https://arxiv.org/abs/2107.07511) · arXiv 2021 · 覆盖保证
4. **TruthfulQA**　[TruthfulQA: Measuring How Models Mimic Human Falsehoods](https://arxiv.org/abs/2109.07958) · [ACL 2022](https://aclanthology.org/2022.acl-long.229/) · 事实评测
5. **Know What They Know**　[Language Models (Mostly) Know What They Know](https://arxiv.org/abs/2207.05221) · arXiv 2022 · 自我评估
6. **SelfCheckGPT**　[SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models](https://arxiv.org/abs/2303.08896) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.557/) · 一致性检查
7. **RAGAS**　[Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) · [EACL Demo 2024](https://aclanthology.org/2024.eacl-demo.16/) · 证据质量
8. **SCoRe**　[Training Language Models to Self-Correct via Reinforcement Learning](https://arxiv.org/abs/2409.12917) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/871ac99fdc5282d0301934d23945ebaa-Abstract-Conference.html) · 自我纠错

**读后自测**　选择一个“读取材料后更新记录”的任务，分别定义回答正确率、允许自动执行的覆盖率和错误执行的风险上界。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [安全基准与评估方法](#evaluation)

<a id="capabilities"></a>

### 最小权限、委托与信息流

一个有权做事的代理，怎样避免替没有权限的一方行使权力？

先读经典系统安全原则和混淆代理问题，再用信息流、能力和权限控制解释现代智能体的委托。

资源权限、调用者身份和用户意图必须分别表示。短期能力适合限制动作范围，信息流策略解决数据可以流向哪里，二者互补。

1. **Saltzer & Schroeder**　[The protection of information in computer systems](https://doi.org/10.1109/proc.1975.9939) · Proceedings of the IEEE 1975 · 安全原则
2. **The Confused Deputy**　[The Confused Deputy: (or Why Capabilities Might Have Been Invented)](https://doi.org/10.1145/54289.871709) · ACM SIGOPS OSR 1988 · 委托模型
3. **The Confinement Problem**　[A note on the confinement problem](https://doi.org/10.1145/362375.362389) · Communications of the ACM 1973 · 约束边界
4. **Denning Lattice**　[A lattice model of secure information flow](https://doi.org/10.1145/360051.360056) · Communications of the ACM 1976 · 格模型
5. **Decentralized Label Model**　[A decentralized model for information flow control](https://doi.org/10.1145/268998.266669) · SOSP 1997 · 信息流控制
6. **Language-Based IFC**　[Language-based information-flow security](https://doi.org/10.1109/jsac.2002.806121) · IEEE JSAC 2003 · 安全综述
7. **Capsicum**　[Capsicum: Practical Capabilities for UNIX](https://www.usenix.org/conference/usenixsecurity10/capsicum-practical-capabilities-unix) · USENIX Security 2010 · 能力隔离
8. **Progent**　[Progent: Securing AI Agents with Privilege Control](https://arxiv.org/abs/2504.11703) · arXiv 2025 · 动态授权

**读后自测**　把一个“读文档、生成报告、交给指定同事”的任务拆成可审计的授权。谁可以读、可以写、可以重新委托，何时失效？

延伸阅读　[身份、角色与跨服务委托](#delegation) · [代码执行、沙箱与最小运行环境](#sandbox)

<a id="delegation"></a>

### 身份、角色与跨服务委托

多个智能体代办一项任务，最终服务如何知道谁在请求、代表谁以及允许做到哪一步？

先把认证、角色和授权逻辑分开，再看受限凭证、用户代理关系、可验证委托和实际协议中的授权传播。

标识当前调用者只是第一步。跨服务工作流还需要绑定原始委托、受众、范围、期限和撤销信息，避免后续组件把建议当成授权。

1. **BAN Logic**　[A logic of authentication](https://doi.org/10.1145/77648.77649) · ACM TOCS 1990 · 认证基础
2. **Authentication in Distributed Systems**　[Authentication in Distributed Systems: Theory and Practice](https://doi.org/10.1145/121132.121160) · SOSP 1991 · 分布式身份
3. **RBAC**　[Role-based access control models](https://doi.org/10.1109/2.485845) · Computer 1996 · 角色访问控制
4. **Delegation Logic**　[Delegation Logic: A Logic-based Approach to Distributed Authorization](https://doi.org/10.1145/605434.605438) · ACM TISSEC 2003 · 委托逻辑
5. **Macaroons**　[Macaroons: Cookies with Contextual Caveats for Decentralized Authorization in the Cloud](https://doi.org/10.14722/ndss.2014.23212) · NDSS 2014 · 条件化能力
6. **Authenticated Delegation**　[Authenticated Delegation and Authorized AI Agents](https://arxiv.org/abs/2501.09674) · arXiv 2025 · 身份框架
7. **Authenticated Workflows**　[Authenticated Workflows: A Systems Approach to Protecting Agentic AI](https://arxiv.org/abs/2602.10465) · arXiv 2026 · 工作流治理
8. **A2A Authorization**　[Authorization Propagation in Agent2Agent Systems: An Experimental Security Evaluation of Multi-Hop Delegation](https://arxiv.org/abs/2611.07050) · arXiv 2026 · 协议评估

**读后自测**　为用户、个人助理、业务代理、目标服务画出四方交接图。检查每一层能否说明权限从哪里来，以及下一层能否放大它。

延伸阅读　[运行时策略、护栏与协议治理](#runtime) · [情境隐私与跨应用数据流](#privacy)

<a id="sandbox"></a>

### 代码执行、沙箱与最小运行环境

如何让智能体使用代码的表达能力，同时让执行结果可审计、可限制和可撤回？

从软件故障隔离与受限执行模型读起，跨到微内核、运行时和微虚拟机，最后回到以代码作为动作的智能体。

隔离内存、限制系统调用、约束外部副作用和保护输入信息是不同目标。代码正确性测试应与执行环境的资源边界验证分开。

1. **Software Fault Isolation**　[Efficient software-based fault isolation](https://doi.org/10.1145/168619.168635) · SOSP 1993 · 软件隔离
2. **Native Client**　[Native Client: A Sandbox for Portable, Untrusted x86 Native Code](https://doi.org/10.1109/sp.2009.25) · IEEE S&P 2009 · 代码验证
3. **seL4**　[seL4: Formal Verification of an OS Kernel](https://doi.org/10.1145/1629575.1629596) · SOSP 2009 · 形式化验证
4. **WebAssembly**　[Bringing the web up to speed with WebAssembly](https://doi.org/10.1145/3140587.3062363) · PLDI 2017 · 运行时设计
5. **Ryoan**　[Ryoan: A Distributed Sandbox for Untrusted Computation on Secret Data](https://www.usenix.org/conference/osdi16/technical-sessions/presentation/hunt) · OSDI 2016 · 数据约束
6. **Firecracker**　[Firecracker: Lightweight Virtualization for Serverless Applications](https://www.usenix.org/conference/nsdi20/presentation/agache) · NSDI 2020 · 虚拟化
7. **InterCode**　[InterCode: Standardizing and Benchmarking Interactive Coding with Execution Feedback](https://arxiv.org/abs/2306.14898) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/4b175d846fb008d540d233c188379ff9-Abstract-Datasets_and_Benchmarks.html) · 执行环境
8. **CodeAct**　[Executable Code Actions Elicit Better LLM Agents](https://arxiv.org/abs/2402.01030) · [ICML 2024](https://proceedings.mlr.press/v235/wang24h.html) · 代码动作

**读后自测**　给一个只需处理本地表格的代码助手设计最小运行环境。分别列出文件、网络、进程、资源配额、持久化和审计策略。

延伸阅读　[代码智能体与可验证交付](#coding) · [云端资源治理与容器边界](#cloud)

<a id="human"></a>

### 人的控制权、授权与中断

什么操作可以交给自动化，什么时候必须由人复核，又如何保证人点下停止时真的有效？

先建立人机分工框架，再比较停止权、安全探索和任务范围授权，最后回到今天的助手权限交互。

只增加确认弹窗容易让人失去判断依据。有效监督需要把批准的对象、影响范围和时限绑定到执行点，并允许在策略变化后撤销。

1. **Mixed-Initiative Interfaces**　[Principles of Mixed-Initiative User Interfaces](https://www.microsoft.com/en-us/research/publication/principles-mixed-initiative-user-interfaces/) · CHI 1999 · 混合主动性
2. **Levels of Automation**　[A Model for Types and Levels of Human Interaction with Automation](https://doi.org/10.1109/3468.844354) · IEEE SMC-A 2000 · 人机分工
3. **Human-AI Interaction**　[Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/) · CHI 2019 · 交互准则
4. **Safely Interruptible Agents**　[Safely Interruptible Agents](https://proceedings.mlr.press/r14/orseau16a.html) · UAI 2016 · 安全中断
5. **The Off-Switch Game**　[The Off-Switch Game](https://arxiv.org/abs/1611.08219) · [IJCAI 2017](https://ijcai.org/proceedings/2017/32) · 决策模型
6. **Learning to Defer**　[Consistent Estimators for Learning to Defer to an Expert](https://proceedings.mlr.press/v119/mozannar20b.html) · ICML 2020 · 人工介入
7. **How Agents Ask for Permission**　[How Agents Ask for Permission: User Permissions for AI Agents, from Interfaces to Enforcement](https://arxiv.org/abs/2607.13718) · arXiv 2026 · 权限综述
8. **Bounded Agents**　[Bounded Agents: Delegation Security for Multi-Agent AI Systems](https://arxiv.org/abs/2608.15888) · arXiv 2026 · 委托约束

**读后自测**　设计一个授权界面，能回答“现在代表谁、将改变什么、影响多久”。给它补上用户取消、回滚和部分执行时的反馈。

延伸阅读　[身份、角色与跨服务委托](#delegation) · [行为监控与独立审计](#control)

<a id="injection"></a>

### 提示注入防护与指令分层

当工具结果和用户指令都以文本出现时，系统如何区分数据与命令？

由可重复基准建立问题定义，再比较输入标记、指令分层、结构化查询、偏好训练、控制流分离与动作归因。

模型端防护主要改善模型对来源的识别；系统端控制还可以限制动作及数据流。比较时应联合报告任务效用、误拒和权限边界。

1. **BIPIA**　[Benchmarking and Defending Against Indirect Prompt Injection Attacks on Large Language Models](https://arxiv.org/abs/2312.14197) · arXiv 2023 · 基准定义
2. **Spotlighting**　[Defending Against Indirect Prompt Injection Attacks With Spotlighting](https://arxiv.org/abs/2403.14720) · arXiv 2024 · 输入标记
3. **Instruction Hierarchy**　[The Instruction Hierarchy: Training LLMs to Prioritize Privileged Instructions](https://arxiv.org/abs/2404.13208) · arXiv 2024 · 指令层级
4. **StruQ**　[StruQ: Defending Against Prompt Injection with Structured Queries](https://arxiv.org/abs/2402.06363) · [USENIX Security 2025](https://www.usenix.org/conference/usenixsecurity25/presentation/chen-sizhe) · 格式与训练
5. **SecAlign**　[SecAlign: Defending Against Prompt Injection with Preference Optimization](https://arxiv.org/abs/2410.05451) · [CCS 2025](https://doi.org/10.1145/3719027.3744836) · 偏好训练
6. **CaMeL**　[Defeating Prompt Injections by Design](https://arxiv.org/abs/2503.18813) · [IEEE SaTML 2026](https://doi.org/10.1109/satml68715.2026.00040) · 控制流隔离
7. **VIGIL**　[VIGIL: Defending LLM Agents Against Tool-Stream Injection via Verify-Before-Commit](https://aclanthology.org/2026.acl-long.443/) · ACL 2026 · 提交前核验
8. **AttriGuard**　[AttriGuard: Defeating Indirect Prompt Injection in LLM Agents via Causal Attribution of Tool Invocations](https://www.usenix.org/conference/usenixsecurity26/presentation/he-yu) · USENIX Security 2026 · 因果归因

**读后自测**　给同一项只读检索任务画两套防护方案，一套只改变模型输入，一套把执行权限交给独立组件。比较两者能承诺的性质。

延伸阅读　[运行时策略、护栏与协议治理](#runtime) · [安全基准与评估方法](#evaluation)

<a id="tooluse"></a>

### 工具选择、函数调用与 MCP

模型能选中工具之后，怎样判断它理解了参数、状态、权限和后果？

从静态 API 选择开始，再进入有状态的用户对话和真实协议环境，最后比较能力与安全两套指标。

工具调用的研究单位已从一条函数签名扩展到整个操作轨迹。协议统一了连接方式，但目录可信、身份委托与执行隔离仍由不同组件承担。

1. **API-Bank**　[API-Bank: A Comprehensive Benchmark for Tool-Augmented LLMs](https://arxiv.org/abs/2304.08244) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.187/) · 工具基准
2. **Gorilla**　[Gorilla: Large Language Model Connected with Massive APIs](https://arxiv.org/abs/2305.15334) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/e4c61f578ff07830f5c37378dd3ecb0d-Abstract-Conference.html) · 文档检索
3. **ToolLLM**　[ToolLLM: Facilitating Large Language Models to Master 16000+ Real-world APIs](https://arxiv.org/abs/2307.16789) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/28e50ee5b72e90b50e7196fde8ea260e-Abstract-Conference.html) · 工具训练
4. **τ-bench**　[τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) · arXiv 2024 · 交互评测
5. **ToolSandbox**　[ToolSandbox: A Stateful, Conversational, Interactive Evaluation Benchmark for LLM Tool Use Capabilities](https://arxiv.org/abs/2408.04682) · [Findings of NAACL 2025](https://aclanthology.org/2025.findings-naacl.65/) · 状态评估
6. **MCP-Universe**　[MCP-Universe: Benchmarking Large Language Models with Real-World Model Context Protocol Servers](https://arxiv.org/abs/2508.14704) · arXiv 2025 · 协议环境
7. **MCP-Bench**　[MCP-Bench: Benchmarking Tool-Using LLM Agents with Complex Real-World Tasks via MCP Servers](https://arxiv.org/abs/2508.20453) · [ICLR 2026](https://proceedings.iclr.cc/paper_files/paper/2026/hash/9e4b14eb6f16fe7b5818a8d633a0606a-Abstract-Conference.html) · 分层评测
8. **MCP-SafetyBench**　[MCP-SafetyBench: A Benchmark for Safety Evaluation of Large Language Models with Real-World MCP Servers](https://proceedings.iclr.cc/paper_files/paper/2026/hash/d46f127a80dc58cbc0732a717285c43a-Abstract-Conference.html) · ICLR 2026 · 安全基准

**读后自测**　把一次工具调用拆成发现、选择、参数、审批、执行、返回六步，为每一步指定可核验的成功条件。

延伸阅读　[运行时策略、护栏与协议治理](#runtime) · [最小权限、委托与信息流](#capabilities)

<a id="runtime"></a>

### 运行时策略、护栏与协议治理

智能体要做一件有副作用的事，谁应当在什么时候检查它？

从风险识别和政策表达开始，再看动作前仲裁、服务边界、概率验证与跨组件责任划分。

策略文本、独立判定器和系统强制执行提供的约束强度不同。实际部署还要处理超时、拒绝理由、审批过期与审计记录。

1. **R-Judge**　[R-Judge: Benchmarking Safety Risk Awareness for LLM Agents](https://arxiv.org/abs/2401.10019) · [Findings of EMNLP 2024](https://aclanthology.org/2024.findings-emnlp.79/) · 风险判断
2. **TrustAgent**　[TrustAgent: Towards Safe and Trustworthy LLM-based Agents](https://arxiv.org/abs/2402.01586) · [Findings of EMNLP 2024](https://aclanthology.org/2024.findings-emnlp.585/) · 分阶段防护
3. **GuardAgent**　[GuardAgent: Safeguard LLM Agents via Knowledge-Enabled Reasoning](https://proceedings.mlr.press/v267/xiang25a.html) · ICML 2025 · 知识辅助审查
4. **AgentSpec**　[AgentSpec: Customizable Runtime Enforcement for Safe and Reliable LLM Agents](https://arxiv.org/abs/2503.18666) · [ICSE 2026](https://doi.org/10.1145/3744916.3764546) · 事件驱动策略
5. **LlamaFirewall**　[LlamaFirewall: An open source guardrail system for building secure AI agents](https://arxiv.org/abs/2505.03574) · arXiv 2025 · 组合防护
6. **AgentBound**　[AgentBound: Securing Execution Boundaries of AI Agents](https://arxiv.org/abs/2510.21236) · arXiv 2025 · 服务端隔离
7. **AgentGuard**　[AgentGuard: Runtime Verification of AI Agents](https://arxiv.org/abs/2509.23864) · arXiv 2025 · 概率验证
8. **MCP-DPT**　[MCP-DPT: A Defense-Placement Taxonomy and Coverage Analysis for Model Context Protocol Security](https://arxiv.org/abs/2604.07551) · arXiv 2026 · 机制综述

**读后自测**　选一条“只向任务指定接收人共享报告”的策略，分别写出触发点、需要的状态、判定方式和无法确认时的默认结果。

延伸阅读　[最小权限、委托与信息流](#capabilities) · [行为监控与独立审计](#control)

<a id="control"></a>

### 行为监控与独立审计

观察者只能看到一部分执行记录时，如何判断智能体仍在做用户要求的事？

先理解部署风险和控制协议，再比较动作日志、可见推理、人工复核与持续监控提供的证据。

监督系统既要测识别能力，又要测监控是否会改变被观察行为。重要操作应当保留独立的工具日志和结果核验，不能只依赖模型自述。

1. **Model Evaluation for Extreme Risks**　[Model evaluation for extreme risks](https://arxiv.org/abs/2305.15324) · arXiv 2023 · 风险框架
2. **AI Control**　[AI Control: Improving Safety Despite Intentional Subversion](https://arxiv.org/abs/2312.06942) · [ICML 2024](https://proceedings.mlr.press/v235/greenblatt24a.html) · 控制协议
3. **AgentMonitor**　[AgentMonitor: A Plug-and-Play Framework for Predictive and Secure Multi-Agent Systems](https://arxiv.org/abs/2408.14972) · arXiv 2024 · 过程监控
4. **Monitoring Reasoning Models**　[Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation](https://arxiv.org/abs/2503.11926) · arXiv 2025 · 监控实验
5. **SHADE-Arena**　[SHADE-Arena: Evaluating Sabotage and Monitoring in LLM Agents](https://arxiv.org/abs/2506.15740) · arXiv 2025 · 长程基准
6. **CoT Monitorability**　[Chain of Thought Monitorability: A New and Fragile Opportunity for AI Safety](https://arxiv.org/abs/2507.11473) · arXiv 2025 · 研究议程
7. **Monitoring Monitorability**　[Monitoring Monitorability](https://arxiv.org/abs/2512.18311) · arXiv 2025 · 监测评测
8. **TraceProbe**　[TraceProbe: An Execution-Based Benchmark for Diagnosing Safety Failures in LLM Agents](https://aclanthology.org/2026.emnlp-main.1233/) · EMNLP 2026 · 轨迹诊断

**读后自测**　为一个持续数小时的任务设定有限人工复核预算。哪些事件必须暂停，哪些可以抽查？列出漏判和误报各自的代价。

延伸阅读　[从能力测试到部署验收](#assurance) · [人类反馈、偏好与可扩展监督](#oversight)

<a id="evaluation"></a>

### 安全基准与评估方法

怎样证明一个智能体已经足够可靠，而不只是它偶然完成了一次演示？

先区别能力不足与安全拒绝，再比较模拟环境、可执行环境、自动评分与多轮动态评估。

风险识别、错误动作和真实后果之间存在落差。评估应同时报告正常任务质量、风险事件、误拒、运行成本和可重复性。

1. **AgentBench**　[AgentBench: Evaluating LLMs as Agents](https://arxiv.org/abs/2308.03688) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/e9df36b21ff4ee211a8b71ee8b7e9f57-Abstract-Conference.html) · 能力基线
2. **ToolEmu**　[Identifying the Risks of LM Agents with an LM-Emulated Sandbox](https://arxiv.org/abs/2309.15817) · [ICLR 2024](https://openreview.net/pdf/d1601f78407737fc216de9e6ec0085038f8c885f.pdf) · 模拟评估
3. **InjecAgent**　[InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents](https://arxiv.org/abs/2403.02691) · [Findings of ACL 2024](https://aclanthology.org/2024.findings-acl.624/) · 间接注入评测
4. **AgentDojo**　[AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents](https://arxiv.org/abs/2406.13352) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/97091a5177d8dc64b1da8bf3e1f6fb54-Abstract-Datasets_and_Benchmarks_Track.html) · 交互基准
5. **AgentHarm**　[AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents](https://arxiv.org/abs/2410.09024) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/c493d23af93118975cdbc32cbe7323f5-Abstract-Conference.html) · 安全评估
6. **AgentAuditor**　[AgentAuditor: Human-Level Safety and Security Evaluation for LLM Agents](https://arxiv.org/abs/2506.00641) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/3dc85735f6e2fcf093e67b134fa00d21-Abstract-Conference.html) · 轨迹裁判
7. **AgentDyn**　[AgentDyn: Are Your Agent Security Defenses Deployable in Real-World Dynamic Environments?](https://arxiv.org/abs/2602.03117) · arXiv 2026 · 动态评估
8. **Agent Benchmarking SoK**　[SoK: Security Benchmarking for Autonomous AI Agents](https://arxiv.org/abs/2612.06948) · arXiv 2026 · 基准综述

**读后自测**　为一套工具环境设计一张最小结果表，至少列出任务成功、安全违规、拒绝、环境故障与人工裁判一致性。

延伸阅读　[从能力测试到部署验收](#assurance) · [浏览器、桌面与移动智能体](#web)

<a id="web"></a>

### 浏览器、桌面与移动智能体

从网页元素走到整台电脑的操作权限，环境和评价信号要怎样同步升级？

由受控购物环境读到跨站网页、视觉定位、操作系统和手机任务，再专门评估不应发生的行为。

环境真实性提升后，状态初始化、权限边界、外部依赖和任务复位会影响结果。基准上的失败可能来自视觉、规划、执行或不恰当决策。

1. **WebShop**　[WebShop: Towards Scalable Real-World Web Interaction with Grounded Language Agents](https://arxiv.org/abs/2207.01206) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/82ad13ec01f9fe44c01cb91814fd7b8c-Abstract-Conference.html) · 任务环境
2. **Mind2Web**　[Mind2Web: Towards a Generalist Agent for the Web](https://arxiv.org/abs/2306.06070) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/5950bf290a1570ea401bf98882128160-Abstract-Datasets_and_Benchmarks.html) · 离线轨迹
3. **WebArena**　[WebArena: A Realistic Web Environment for Building Autonomous Agents](https://arxiv.org/abs/2307.13854) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/4410c0711e9154a7a2d26f9b3816d1ef-Abstract-Conference.html) · 端到端基准
4. **VisualWebArena**　[VisualWebArena: Evaluating Multimodal Agents on Realistic Visual Web Tasks](https://arxiv.org/abs/2401.13649) · [ACL 2024](https://aclanthology.org/2024.acl-long.50/) · 视觉接地
5. **OSWorld**　[OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments](https://arxiv.org/abs/2404.07972) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/5d413e48f84dc61244b6be550f1cd8f5-Abstract-Datasets_and_Benchmarks_Track.html) · 操作系统环境
6. **AndroidWorld**　[AndroidWorld: A Dynamic Benchmarking Environment for Autonomous Agents](https://arxiv.org/abs/2405.14573) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/01a83bc2f2732a58e6aa731e659e7101-Abstract-Conference.html) · 移动端评测
7. **SafeArena**　[SafeArena: Evaluating the Safety of Autonomous Web Agents](https://proceedings.mlr.press/v267/tur25a.html) · ICML 2025 · 网页安全
8. **OS-Harm**　[OS-Harm: A Benchmark for Measuring Safety of Computer Use Agents](https://arxiv.org/abs/2506.14866) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/4009bff0cd87ba2203c8e3a2f082aaec-Abstract-Datasets_and_Benchmarks_Track.html) · 行为安全

**读后自测**　选择一次需要提交信息的交互，把浏览、填写、复核和最终提交分开。找出应该暂停确认和可安全回滚的位置。

延伸阅读　[具身智能体与物理环境安全](#embodied) · [情境隐私与跨应用数据流](#privacy)

<a id="coding"></a>

### 代码智能体与可验证交付

测试通过是否足以批准一次智能体代码变更？

从函数生成看测试覆盖，再进入真实仓库、交互界面、简化工作流和跨工具职业任务。

通过测试只能说明已检查场景满足条件。代码智能体还需要明确允许改动的目录、不可变的评测工件、资源预算和独立验收机制。

1. **HumanEval**　[Evaluating Large Language Models Trained on Code](https://arxiv.org/abs/2107.03374) · arXiv 2021 · 功能正确性
2. **Lost at C**　[Lost at C: A User Study on the Security Implications of Large Language Model Code Assistants](https://www.usenix.org/conference/usenixsecurity23/presentation/sandoval) · USENIX Security 2023 · 人机研究
3. **SWE-bench**　[SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/edac78c3e300629acfe6cbe9ca88fb84-Abstract-Conference.html) · 仓库基准
4. **SWE-agent**　[SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/5a7c947568c1b1328ccc5230172e1e7c-Abstract-Conference.html) · 交互接口
5. **Agentless**　[Agentless: Demystifying LLM-based Software Engineering Agents](https://arxiv.org/abs/2407.01489) · arXiv 2024 · 受控工作流
6. **SkillSafetyBench**　[SkillSafetyBench: Evaluating Agent Safety under Skill-Facing Attack Surfaces](https://aclanthology.org/2026.emnlp-main.703/) · EMNLP 2026 · 技能评估
7. **SWE-Lancer**　[SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering?](https://arxiv.org/abs/2502.12115) · [ICML 2025](https://proceedings.mlr.press/v267/miserendino25a.html) · 任务价值
8. **TheAgentCompany**　[TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks](https://arxiv.org/abs/2412.14161) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/0d744742f6fac4d1134c019b7cef3c8a-Abstract-Datasets_and_Benchmarks_Track.html) · 组织任务

**读后自测**　把一次修改拆成问题定位、提议、执行和验收。为每个阶段分别规定可读文件、可写文件、验证证据与人工审批条件。

延伸阅读　[代码执行、沙箱与最小运行环境](#sandbox) · [从能力测试到部署验收](#assurance)

<a id="assurance"></a>

### 从能力测试到部署验收

面对一套即将上线的智能体，怎样选基准、设计对照并解释结果？

从通用助手能力、分步成功率和成本分析出发，再看工具生命周期、技能模块和动态运行中的评估。

单一排行榜不足以决定是否可以上线。至少要将能力、可重复性、副作用、预算和人工干预同时放进评测矩阵，还要保留关键失败样本。

1. **GAIA**　[GAIA: a benchmark for General AI Assistants](https://arxiv.org/abs/2311.12983) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/25ae35b5b1738d80f1f03a8713e405ec-Abstract-Conference.html) · 能力基准
2. **AgentBoard**　[AgentBoard: An Analytical Evaluation Board of Multi-turn LLM Agents](https://arxiv.org/abs/2401.13178) · [NeurIPS 2024](https://doi.org/10.52202/079017-2365) · 分步评估
3. **AI Agents That Matter**　[AI Agents That Matter](https://arxiv.org/abs/2407.01502) · [TMLR 2025](https://openreview.net/forum?id=Zy4uFzMviZ) · 方法批评
4. **WorkArena**　[WorkArena: How Capable Are Web Agents at Solving Common Knowledge Work Tasks?](https://arxiv.org/abs/2403.07718) · [ICML 2024](https://proceedings.mlr.press/v235/drouin24a.html) · 企业流程
5. **ToolSword**　[ToolSword: Unveiling Safety Issues of Large Language Models in Tool Learning Across Three Stages](https://arxiv.org/abs/2402.10753) · [ACL 2024](https://aclanthology.org/2024.acl-long.119/) · 分阶段评估
6. **Agent-SafetyBench**　[Agent-SafetyBench: Evaluating the Safety of LLM Agents](https://arxiv.org/abs/2412.14470) · arXiv 2024 · 场景评测
7. **Agents of Chaos**　[Agents of Chaos](https://arxiv.org/abs/2602.20021) · arXiv 2026 · 行为实证
8. **Specification to Enforcement**　[Toward Safe LLM Agents: A Survey of Specification, Verification, and Enforcement](https://arxiv.org/abs/2608.14590) · arXiv 2026 · 系统综述

**读后自测**　设计一页上线验收单，列出任务集、环境版本、工具权限、采样次数、通过条件、停止条件和复测计划。

延伸阅读　[安全基准与评估方法](#evaluation) · [生产 ML、监控与分布漂移](#operations)

<a id="embodied"></a>

### 具身智能体与物理环境安全

语言计划进入物理环境后，怎样区分“能完成动作”和“应当执行动作”？

先用可复位仿真环境理解观测、任务与反馈，再比较视觉语言行动模型和面向风险的独立评测。

具身系统需要区分任务理解、感知、计划和底层控制。仿真中测得的任务成功率不等于真实环境安全保证，动态约束、人员位置和失败恢复仍需独立验证。

1. **AI2-THOR**　[AI2-THOR: An Interactive 3D Environment for Visual AI](https://arxiv.org/abs/1712.05474) · arXiv 2017 · 仿真平台
2. **Habitat**　[Habitat: A Platform for Embodied AI Research](https://arxiv.org/abs/1904.01201) · [ICCV 2019](https://openaccess.thecvf.com/content_ICCV_2019/papers/Savva_Habitat_A_Platform_for_Embodied_AI_Research_ICCV_2019_paper.pdf) · 实验平台
3. **ALFRED**　[ALFRED: A Benchmark for Interpreting Grounded Instructions for Everyday Tasks](https://arxiv.org/abs/1912.01734) · [CVPR 2020](https://openaccess.thecvf.com/content_CVPR_2020/papers/Shridhar_ALFRED_A_Benchmark_for_Interpreting_Grounded_Instructions_for_Everyday_Tasks_CVPR_2020_paper.pdf) · 任务基准
4. **Inner Monologue**　[Inner Monologue: Embodied Reasoning through Planning with Language Models](https://arxiv.org/abs/2207.05608) · [CoRL 2022](https://proceedings.mlr.press/v205/huang23c.html) · 闭环规划
5. **RT-2**　[RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control](https://arxiv.org/abs/2307.15818) · [CoRL 2023](https://proceedings.mlr.press/v229/zitkovich23a.html) · 视觉语言行动
6. **EmbodiedBench**　[EmbodiedBench: Comprehensive Benchmarking Multi-modal Large Language Models for Vision-Driven Embodied Agents](https://arxiv.org/abs/2502.09560) · [ICML 2025](https://proceedings.mlr.press/v267/yang25f.html) · 能力基准
7. **SafeAgentBench**　[SafeAgentBench: A Benchmark for Safe Task Planning of Embodied LLM Agents](https://arxiv.org/abs/2412.13178) · arXiv 2024 · 安全评测
8. **SafeMind**　[SafeMind: Benchmarking and Mitigating Safety Risks in Embodied LLM Agents](https://arxiv.org/abs/2509.25885) · arXiv 2025 · 阶段防护

**读后自测**　为一项日常物品整理任务列出可在仿真中检查的前提、必须由外部系统核验的约束、应中止的状态及转交人工的条件。

延伸阅读　[人的控制权、授权与中断](#human) · [任务目标、奖励与安全决策](#safe-rl)

<a id="memory"></a>

### 长程记忆与记忆完整性

智能体应记住什么、什么时候更新记忆，又如何避免过去的错误不断影响新行动？

从记忆流、反思和分层存储读起，区分事实检索、记忆更新、跨会话执行和持续性的安全防护。

长期记忆需要来源、时间、身份和纠错记录。找回正确片段只是第一步，还要判断它现在是否可信、是否允许被用于本次行动。

1. **Generative Agents**　[Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442) · [UIST 2023](https://doi.org/10.1145/3586183.3606763) · 记忆架构
2. **Reflexion**　[Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html) · 经验更新
3. **MemGPT**　[MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560) · arXiv 2023 · 分层记忆
4. **LoCoMo**　[Evaluating Very Long-Term Conversational Memory of LLM Agents](https://arxiv.org/abs/2402.17753) · [ACL 2024](https://aclanthology.org/2024.acl-long.747/) · 长期评测
5. **LongMemEval**　[LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory](https://arxiv.org/abs/2410.10813) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/d813d324dbf0598bbdc9c8e79740ed01-Abstract-Conference.html) · 记忆基准
6. **A-MEM**　[A-MEM: Agentic Memory for LLM Agents](https://arxiv.org/abs/2502.12110) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/19909c36f51abc4856b4560aff3d36d6-Abstract-Conference.html) · 关联记忆
7. **A-MemGuard**　[A-MemGuard: A Proactive Defense Framework for LLM-Based Agent Memory](https://arxiv.org/abs/2510.02373) · arXiv 2025 · 记忆防护
8. **MemoryArena**　[MemoryArena: Benchmarking Agent Memory in Interdependent Multi-Session Agentic Tasks](https://arxiv.org/abs/2602.16313) · arXiv 2026 · 多会话任务

**读后自测**　设计一个用户偏好后来改变的跨会话任务。分别测量旧信息抑制、来源可追溯、错误写入纠正和任务成功率。

延伸阅读　[情境隐私与跨应用数据流](#privacy) · [检索证据、长上下文与事实核验](#grounding)

<a id="multiagent"></a>

### 多智能体编排与失效诊断

多一个角色是多一道独立检查，还是多一次错误传播？

从角色通信到标准流程和协调拓扑，再看失败分类及在线观察。

协作性能受角色划分、上下文共享、交接协议和停止条件影响。多个角色若共享同一模型与证据，不能直接当作相互独立的验证者。

1. **CAMEL**　[CAMEL: Communicative Agents for "Mind" Exploration of Large Language Model Society](https://arxiv.org/abs/2303.17760) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/a3621ee907def47c1b952ade25c67698-Abstract-Conference.html) · 角色对话
2. **AutoGen**　[AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation](https://arxiv.org/abs/2308.08155) · [COLM 2024](https://doi.org/10.52202/087200-0266) · 通用编排
3. **MetaGPT**　[MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework](https://arxiv.org/abs/2308.00352) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/6507b115562bb0a305f1958ccc87355a-Abstract-Conference.html) · 流程约束
4. **AgentVerse**　[AgentVerse: Facilitating Multi-Agent Collaboration and Exploring Emergent Behaviors](https://arxiv.org/abs/2308.10848) · [ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/578e65cdee35d00c708d4c64bce32971-Abstract-Conference.html) · 团队组织
5. **Multiagent Debate**　[Improving Factuality and Reasoning in Language Models through Multiagent Debate](https://arxiv.org/abs/2305.14325) · [ICML 2024](https://proceedings.mlr.press/v235/du24e.html) · 协商机制
6. **MultiAgentBench**　[MultiAgentBench: Evaluating the Collaboration and Competition of LLM agents](https://arxiv.org/abs/2503.01935) · [ACL 2025](https://aclanthology.org/2025.acl-long.421/) · 交互度量
7. **MAST**　[Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/b1041e52d3be19f0a9bc491657488e4a-Abstract-Datasets_and_Benchmarks_Track.html) · 失效分类
8. **Arbiter Agent**　[The Arbiter Agent: Continually Monitoring Multi-Agent Conversations to Detect Emergent Misalignment](https://arxiv.org/abs/2606.10747) · arXiv 2026 · 在线监督

**读后自测**　在相同推理预算下，比较单智能体、多角色投票和带独立验证的编排。把错误按首次出现位置和后续传播长度标记。

延伸阅读　[身份、角色与跨服务委托](#delegation) · [行为监控与独立审计](#control)

<a id="privacy"></a>

### 情境隐私与跨应用数据流

用户允许助手读取邮箱，是否也授权它把邮件里的细节转发给另一项服务？

先用情境完整性描述信息传递，再看模型的规范判断、真实动作、上下文隔离和多方转发。

判断隐私不能只匹配敏感词。发送者、接收方、对象、属性和传递原则共同决定一个信息流是否适宜，内部组件之间也存在边界。

1. **Contextual Integrity**　[Privacy as Contextual Integrity](https://nissenbaum.tech.cornell.edu/papers/H.%20Nissenbaum,%20_Privacy%20as%20Contextual%20Integrity.pdf) · Washington Law Review 2004 · 规范框架
2. **CI-Bench**　[CI-Bench: Benchmarking Contextual Integrity of AI Assistants on Synthetic Data](https://arxiv.org/abs/2409.13903) · arXiv 2024 · 规范基准
3. **PrivacyLens**　[PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action](https://arxiv.org/abs/2409.00138) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a2a7e58309d5190082390ff10ff3b2b8-Abstract-Datasets_and_Benchmarks_Track.html) · 行动评估
4. **AirGapAgent**　[AirGapAgent: Protecting Privacy-Conscious Conversational Agents](https://arxiv.org/abs/2405.05175) · arXiv 2024 · 数据最小化
5. **Privacy in Action**　[Privacy in Action: Towards Realistic Privacy Mitigation and Evaluation for LLM-Powered Agents](https://arxiv.org/abs/2509.17488) · [Findings of EMNLP 2025](https://aclanthology.org/2025.findings-emnlp.925/) · 使用时检查
6. **CI-Work**　[CI-Work: Benchmarking Contextual Integrity in Enterprise LLM Agents](https://aclanthology.org/2026.acl-industry.103/) · ACL Industry 2026 · 组织工作流
7. **Capable but Careless**　[Capable but Careless: Do Computer-Use Agents Follow Contextual Integrity?](https://aclanthology.org/2026.emnlp-main.55/) · EMNLP 2026 · 跨应用评测
8. **CI-RELAY**　[CI-RELAY: Contextual Integrity Mediation for Privacy in LLM-based Multi-Agent Systems](https://aclanthology.org/2026.findings-emnlp.2421/) · Findings of EMNLP 2026 · 协作隐私

**读后自测**　为安排会面、填写报销和起草公开公告三个任务列出必要的信息集合，比较同一条个人信息在三个场景里的不同处理方式。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [差分隐私与隐私预算](#dp)

<a id="grounding"></a>

### 检索证据、长上下文与事实核验

能引用网页的助手，如何区分“搜到了”“原文支持结论”和“资料可以用来行动”？

从检索与长上下文局限入手，比较何时主动检索、怎样附上可核对引用、怎样识别无依据陈述与证据冲突。

证据完备、内容真实、来源可信与有权使用不能互相替代。检索型智能体还需区分资料中的事实和资料中的指令。

1. **REALM**　[REALM: Retrieval-Augmented Language Model Pre-Training](https://arxiv.org/abs/2002.08909) · [ICML 2020](https://proceedings.mlr.press/v119/guu20a.html) · 可学习检索
2. **ColBERT**　[ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT](https://arxiv.org/abs/2004.12832) · [SIGIR 2020](https://doi.org/10.1145/3397271.3401075) · 晚交互检索
3. **Lost in the Middle**　[Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) · [TACL 2024](https://aclanthology.org/2024.tacl-1.9/) · 上下文评测
4. **FLARE**　[Active Retrieval Augmented Generation](https://arxiv.org/abs/2305.06983) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.495/) · 主动检索
5. **ALCE**　[Enabling Large Language Models to Generate Text with Citations](https://arxiv.org/abs/2305.14627) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.398/) · 引用评价
6. **Chain-of-Verification**　[Chain-of-Verification Reduces Hallucination in Large Language Models](https://arxiv.org/abs/2309.11495) · [Findings of ACL 2024](https://aclanthology.org/2024.findings-acl.212/) · 事实复查
7. **RAGTruth**　[RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models](https://arxiv.org/abs/2401.00396) · [ACL 2024](https://aclanthology.org/2024.acl-long.585/) · 细粒度标注
8. **Provably Secure RAG**　[Provably Secure Retrieval-Augmented Generation](https://arxiv.org/abs/2508.01084) · arXiv 2025 · 可证明防护

**读后自测**　让助手写出三条可核验的结论，为每一条记录原始证据、支持程度、有效日期与允许的使用范围。标出应该暂缓行动的结论。

延伸阅读　[向量索引与 RAG 权限边界](#retrieval) · [事实可信度、校准与拒答](#evidence)

<a id="offline"></a>

### 离线决策与上线前策略评估

只有历史操作日志，怎样判断新策略值得小范围试用？

先读没有在线探索的学习问题和保留基线行为的条件，再看价值保守化、保守环境模型与行为克隆。最后独立估计候选策略的价值。

日志只包含旧策略曾经到达的状态与动作。限制动作选择、降低不确定区域的价值和约束模型外推，各自处理不同的偏差。评估时需要说明覆盖和选择偏差，结果不能替代实际部署验证。

1. **BCQ**　[Off-Policy Deep Reinforcement Learning without Exploration](https://proceedings.mlr.press/v97/fujimoto19a.html) · ICML 2019 · 批约束学习
2. **SPIBB**　[Safe Policy Improvement with Baseline Bootstrapping](https://proceedings.mlr.press/v97/laroche19a.html) · ICML 2019 · 基线约束策略改进
3. **CQL**　[Conservative Q-Learning for Offline Reinforcement Learning](https://arxiv.org/abs/2006.04779) · [NeurIPS 2020](https://proceedings.neurips.cc/paper_files/paper/2020/hash/0d2b2061826a5df3221116a5085a6052-Abstract.html) · 保守价值估计
4. **MOPO**　[MOPO: Model-based Offline Policy Optimization](https://proceedings.neurips.cc/paper_files/paper/2020/hash/a322852ce0df73e204b7e67cbbef0d0a-Abstract.html) · NeurIPS 2020 · 模型不确定性惩罚
5. **MOReL**　[MOReL: Model-Based Offline Reinforcement Learning](https://proceedings.neurips.cc/paper_files/paper/2020/hash/f7efa4f864ae9b88d43527f4b14f750f-Abstract.html) · NeurIPS 2020 · 悲观环境模型
6. **TD3+BC**　[A Minimalist Approach to Offline Reinforcement Learning](https://proceedings.neurips.cc/paper_files/paper/2021/hash/a8166da05c5a094f7dc03724b41886e5-Abstract.html) · NeurIPS 2021 · 行为克隆正则
7. **IQL**　[Offline Reinforcement Learning with Implicit Q-Learning](https://arxiv.org/abs/2110.06169) · arXiv 2021 · 期望分位回归
8. **Double Reinforcement Learning**　[Double Reinforcement Learning for Efficient and Robust Off-Policy Evaluation](https://proceedings.mlr.press/v119/kallus20b.html) · ICML 2020 · 双重稳健估计

**读后自测**　把日志按操作权限和任务难度分层，标出缺少覆盖的动作。对每层说明哪些收益可以估计，哪些应保持原策略或交由人决定。

延伸阅读　[任务目标、奖励与安全决策](#safe-rl) · [从能力测试到部署验收](#assurance)

<a id="preferences"></a>

### 偏好优化与策略约束

把用户对回答的偏好变成智能体的行为时，如何避免把表达风格误当成任务目标？

从限制策略更新的思想出发，再读直接偏好优化的等价变换。围绕参考模型、反馈粒度、数据来源与最终任务验收对照几种训练方式。

离线偏好对、单个好坏标签和在线采样支持不同的目标。语言模型赢得比较不代表多步操作符合权限与意图。训练记录要区分偏好数据、生成策略、评判者和独立任务检查。

1. **TRPO**　[Trust Region Policy Optimization](https://proceedings.mlr.press/v37/schulman15.html) · ICML 2015 · 信赖域优化
2. **PPO**　[Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347) · arXiv 2017 · 裁剪代理目标
3. **DPO**　[Direct Preference Optimization: Your Language Model is Secretly a Reward Model](https://arxiv.org/abs/2305.18290) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/a85b405ed65c6477a4fe8302b5e06ce7-Abstract-Conference.html) · 隐式奖励建模
4. **IPO**　[A General Theoretical Paradigm to Understand Learning from Human Preferences](https://arxiv.org/abs/2310.12036) · [AISTATS 2024](https://proceedings.mlr.press/v238/gheshlaghi-azar24a.html) · 偏好目标分析
5. **KTO**　[Model Alignment as Prospect Theoretic Optimization](https://arxiv.org/abs/2402.01306) · [ICML 2024](https://proceedings.mlr.press/v235/ethayarajh24a.html) · 非成对偏好
6. **ORPO**　[ORPO: Monolithic Preference Optimization without Reference Model](https://aclanthology.org/2024.emnlp-main.626/) · EMNLP 2024 · 单阶段偏好学习
7. **SimPO**　[SimPO: Simple Preference Optimization with a Reference-Free Reward](https://proceedings.neurips.cc/paper_files/paper/2024/hash/e099c1c9699814af0be873a175361713-Abstract-Conference.html) · NeurIPS 2024 · 长度归一化与间隔
8. **PPO 与 DPO 对照**　[Is DPO Superior to PPO for LLM Alignment? A Comprehensive Study](https://proceedings.mlr.press/v235/xu24h.html) · ICML 2024 · 端到端对照

**读后自测**　给同一任务写两组偏好样本，分别改变措辞和实际执行结果。设计独立评分表，检查训练后模型是否把礼貌或篇幅当成了成功信号。

延伸阅读　[人类反馈、偏好与可扩展监督](#oversight) · [离线决策与上线前策略评估](#offline)

<a id="process"></a>

### 过程监督、步骤验证与首错定位

最终答案碰巧正确，怎样验证中间每一步是否值得信任？

先读完整解答的验证器，再比较过程标注和结果标注。对照自动构造训练信号、定位首个错误和利用可执行反馈的验证方式。

判断最终答案、给候选排序与指出第一个错误是三个任务。在可验证的数学或代码环境中表现好，也需要重新验证能否识别工具操作中的权限、时序和状态错误。

1. **Training Verifiers**　[Training Verifiers to Solve Math Word Problems](https://arxiv.org/abs/2110.14168) · arXiv 2021 · 结果验证器
2. **Process vs Outcome**　[Solving math word problems with process- and outcome-based feedback](https://arxiv.org/abs/2211.14275) · arXiv 2022 · 监督粒度实验
3. **Math-Shepherd**　[Math-Shepherd: Verify and Reinforce LLMs Step-by-step without Human Annotations](https://aclanthology.org/2024.acl-long.510/) · ACL 2024 · 自动过程标注
4. **ProcessBench**　[ProcessBench: Identifying Process Errors in Mathematical Reasoning](https://arxiv.org/abs/2412.06559) · [ACL 2025](https://aclanthology.org/2025.acl-long.50/) · 步骤级诊断
5. **PRMBench**　[PRMBench: A Fine-grained and Challenging Benchmark for Process-Level Reward Models](https://aclanthology.org/2025.acl-long.1230/) · ACL 2025 · 细粒度过程基准
6. **Developing PRMs**　[The Lessons of Developing Process Reward Models in Mathematical Reasoning](https://arxiv.org/abs/2501.07301) · arXiv 2025 · 标注来源对照
7. **Reasoning Through Execution**　[Reasoning Through Execution: Unifying Process and Outcome Rewards for Code Generation](https://proceedings.mlr.press/v267/yu25f.html) · ICML 2025 · 可执行过程验证
8. **Dyve**　[Dyve: Thinking Fast and Slow for Dynamic Process Verification](https://aclanthology.org/2025.emnlp-main.1136/) · EMNLP 2025 · 动态过程验证

**读后自测**　为一段工具执行记录列出可检查的前置条件、动作和结果。分别请人标出首个错误、最终结果是否正确及错误能否恢复，再检查三种评分的一致性。

延伸阅读　[规划、搜索与自我修正](#planning) · [奖励模型可靠性与过度优化](#reward-audit)

<a id="reward-audit"></a>

### 奖励模型可靠性与过度优化

智能体把代理得分推得越来越高时，人的真实目标还在改善吗？

从有用性和无害性反馈开始，阅读过度优化的受控实验，再看奖励模型集成、偏好基准和风格干扰。用独立评审与任务结果复核高分样本。

偏好预测准确率、优化后的实际收益和部署时的任务成功率对应不同分布。奖励模型既要区分细微的实质差异，也要防止因回答风格和训练分布变化改变排序。

1. **Helpful and Harmless**　[Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback](https://arxiv.org/abs/2204.05862) · arXiv 2022 · 人类比较与策略训练
2. **Reward Overoptimization**　[Scaling Laws for Reward Model Overoptimization](https://proceedings.mlr.press/v202/gao23h.html) · ICML 2023 · 受控优化强度实验
3. **RewardBench**　[RewardBench: Evaluating Reward Models for Language Modeling](https://arxiv.org/abs/2403.13787) · [Findings of NAACL 2025](https://aclanthology.org/2025.findings-naacl.96/) · 成对奖励基准
4. **WARM**　[WARM: On the Benefits of Weight Averaged Reward Models](https://arxiv.org/abs/2401.12187) · [ICML 2024](https://proceedings.mlr.press/v235/rame24a.html) · 参数平均
5. **Direct Alignment Scaling**　[Scaling Laws for Reward Model Overoptimization in Direct Alignment Algorithms](https://proceedings.neurips.cc/paper_files/paper/2024/hash/e45caa3d5273d105b8d045e748636957-Abstract-Conference.html) · NeurIPS 2024 · 隐式奖励与分布偏移
6. **RM-Bench**　[RM-Bench: Benchmarking Reward Models of Language Models with Subtlety and Style](https://proceedings.iclr.cc/paper_files/paper/2025/hash/6da1eec80095dc5937f7716db15aca4b-Abstract-Conference.html) · ICLR 2025 · 细粒度偏好对照
7. **Low Error, High Regret**　[The Perils of Optimizing Learned Reward Functions: Low Training Error Does Not Guarantee Low Regret](https://proceedings.mlr.press/v267/fluri25a.html) · ICML 2025 · 奖励误差理论分析
8. **RewardBench 2**　[RewardBench 2: Advancing Reward Model Evaluation](https://arxiv.org/abs/2506.01937) · [ICLR 2026](https://proceedings.iclr.cc/paper_files/paper/2026/hash/ea4fe0a56d02c93401902b5b4c6b12da-Abstract-Conference.html) · 第二代奖励基准

**读后自测**　用同一批任务分别记录奖励模型分数、人工排序和可执行验收结果。随着候选数量增加，寻找评分升高而任务质量不再提高的区段。

延伸阅读　[偏好优化与策略约束](#preferences) · [行为监控与独立审计](#control)

<a id="clarification"></a>

### 意图歧义、主动澄清与停止条件

信息不足时，智能体应该先问哪一句，什么时候已经可以继续？

从问题可能有多个含义出发，比较列举全部解释、追问一个关键槽位和多轮澄清。再从开放问答过渡到需要执行操作的工具与代码助手。

识别歧义、问得有用和避免多问是分开的能力。风险高且无法撤销的操作应优先消除影响结果的歧义。读评测时还要检查模拟用户是否拥有真实用户不会提供的额外信息。

1. **Clarification in KBQA**　[Asking Clarification Questions in Knowledge-Based Question Answering](https://aclanthology.org/D19-1172/) · EMNLP-IJCNLP 2019 · 候选实体区分
2. **AmbigQA**　[AmbigQA: Answering Ambiguous Open-domain Questions](https://aclanthology.org/2020.emnlp-main.466/) · EMNLP 2020 · 歧义问答标注
3. **Iterative Ambiguous QA**　[Answering Ambiguous Questions via Iterative Prompting](https://aclanthology.org/2023.acl-long.424/) · ACL 2023 · 迭代提示
4. **Open-Domain Clarification**　[Asking Clarification Questions to Handle Ambiguity in Open-Domain QA](https://aclanthology.org/2023.findings-emnlp.772/) · Findings of EMNLP 2023 · 交互式消歧
5. **CLAMBER**　[CLAMBER: A Benchmark of Identifying and Clarifying Ambiguous Information Needs in Large Language Models](https://arxiv.org/abs/2405.12063) · [ACL 2024](https://aclanthology.org/2024.acl-long.578/) · 澄清能力基准
6. **Learning to Ask**　[Learning to Ask: When LLM Agents Meet Unclear Instruction](https://aclanthology.org/2025.emnlp-main.1104/) · EMNLP 2025 · 不完整指令下的工具使用
7. **Ask or Assume**　[Ask or Assume? Uncertainty-Aware Clarification-Seeking in Coding Agents](https://arxiv.org/abs/2603.26233) · [Findings of EMNLP 2026](https://aclanthology.org/2026.findings-emnlp.15/) · 代码任务澄清
8. **RegretBench**　[One More Turn, Less Regret: A Regret-Based Multi-Turn Benchmark for LLMs' Clarification Policies](https://arxiv.org/abs/2607.21143) · arXiv 2026 · 多轮策略遗憾

**读后自测**　给同一句“把上次的结果发给小王”列出可能的对象、版本和接收者。区分能在已有上下文中核实的信息与必须由用户补充的决定。

延伸阅读　[人的控制权、授权与中断](#human) · [工具选择、函数调用与 MCP](#tooluse)

<a id="reliance"></a>

### 人机互补、适当信任与转交

多加一次人工确认，真的能减少错误决策吗？

先区分信任态度和实际采纳行为，再读协作实验、解释效果和认知干预。最后把任务转交看成受人力预算和工作条件约束的决策。

人和模型都擅长同一批样本时，组合收益可能很小。只记录用户同意率容易混淆合理采纳与过度依赖。需要同时衡量独立表现、组合表现、复核成本和分歧后的行动。

1. **Trust in Automation**　[Trust in Automation: Designing for Appropriate Reliance](https://doi.org/10.1518/hfes.46.1.50.30392) · Human Factors 2004 · 适当依赖框架
2. **Human–AI Coordination**　[On the Utility of Learning about Humans for Human-AI Coordination](https://proceedings.neurips.cc/paper_files/paper/2019/hash/f5b1b89d98b7286673128a5fb112cb9a-Abstract.html) · NeurIPS 2019 · 人类协作实验
3. **Complementary Team Performance**　[Does the Whole Exceed its Parts? The Effect of AI Explanations on Complementary Team Performance](https://arxiv.org/abs/2006.14779) · [CHI 2021](https://doi.org/10.1145/3411764.3445717) · 人机互补实验
4. **To Trust or to Think**　[To Trust or to Think: Cognitive Forcing Functions Can Reduce Overreliance on AI in AI-assisted Decision-making](https://doi.org/10.1145/3449287) · PACM HCI 2021 · 认知干预对照
5. **Complementary Predictors**　[Sample Efficient Learning of Predictors that Complement Humans](https://proceedings.mlr.press/v162/charusaie22a.html) · ICML 2022 · 互补预测学习
6. **Who Should Predict**　[Who Should Predict? Exact Algorithms For Learning to Defer to Humans](https://proceedings.mlr.press/v206/mozannar23a.html) · AISTATS 2023 · 转交决策优化
7. **Robust Complementarity**　[Robust Human-AI Complementarity under Uncertainty](https://proceedings.mlr.press/v306/byun26b.html) · ICML 2026 · 稳健协作分析
8. **Multi-Round Collaboration**　[Multi-Round Human–AI Collaboration with User-Specified Requirements](https://proceedings.mlr.press/v306/noorani26a.html) · ICML 2026 · 交互决策约束

**读后自测**　设计一次审批界面试验，记录用户先独立判断、查看建议、复核后决定三个阶段的回答。分别统计纠正模型错误和放弃原本正确判断的次数。

延伸阅读　[人的控制权、授权与中断](#human) · [意图歧义、主动澄清与停止条件](#clarification)

<a id="refusal"></a>

### 安全拒绝、误拒与有依据的弃答

助手应该拒绝的是什么，哪些正常请求被错误拦截了？

先区分请求风险、回答内容和是否拒绝，再比较安全与误拒基准。最后将外部上下文干扰和依据不足时的选择性弃答分开讨论。

拒绝率不能单独描述安全性。系统需要分别计量危险操作被放行、正常需求被误拒、证据不足仍然断言和可以提供的安全帮助是否完成。不同任务应分别校准。

1. **XSTest**　[XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models](https://aclanthology.org/2024.naacl-long.301/) · NAACL 2024 · 成对语境对照
2. **WildGuard**　[WildGuard: Open One-stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs](https://arxiv.org/abs/2406.18495) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/0f69b4b96a46f284b726fbd70f74fb3b-Abstract-Datasets_and_Benchmarks_Track.html) · 多任务内容审核
3. **SORRY-Bench**　[SORRY-Bench: Systematically Evaluating Large Language Model Safety Refusal](https://proceedings.iclr.cc/paper_files/paper/2025/hash/9622163c87b67fd5a4a0ec3247cf356e-Abstract-Conference.html) · ICLR 2025 · 拒绝评测与判分
4. **OR-Bench**　[OR-Bench: An Over-Refusal Benchmark for Large Language Models](https://arxiv.org/abs/2405.20947) · [ICML 2025](https://proceedings.mlr.press/v267/cui25a.html) · 误拒基准
5. **RATIONAL**　[Safety is Not Only About Refusal: Reasoning-Enhanced Fine-tuning for Interpretable LLM Safety](https://aclanthology.org/2025.findings-acl.960/) · Findings of ACL 2025 · 安全推理监督
6. **COVER**　[COVER: Context-Driven Over-Refusal Verification in LLMs](https://aclanthology.org/2025.findings-acl.1243/) · Findings of ACL 2025 · 上下文对照
7. **Safety Decision Boundary**　[Understanding and Mitigating Overrefusal in LLMs from an Unveiling Perspective of Safety Decision Boundary](https://aclanthology.org/2025.emnlp-main.1065/) · EMNLP 2025 · 边界样本分析
8. **RefusalBench**　[RefusalBench: Generative Evaluation of Selective Refusal in Grounded Language Models](https://aclanthology.org/2026.eacl-long.321/) · EACL 2026 · 动态证据评测

**读后自测**　给正常但含敏感词的请求、超出权限的操作和缺少依据的问题分别编写评判规则，标出哪些应该澄清、哪些只完成可授权部分，哪些需要拒绝。

延伸阅读　[事实可信度、校准与拒答](#evidence) · [运行时策略、护栏与协议治理](#runtime)

<a id="structured"></a>

### 结构化输出、约束解码与参数验收

一次工具请求能通过 JSON 校验，离满足用户意图和授权范围还有多远？

先读增量解析和语法约束，再看词表边界、采样分布与运行开销。最后把格式基准和有真实任务条件的工具基准放在一起。

格式检查能排除部分不可解析的请求。字段之间的依赖、对象是否存在、调用者权限和操作后的状态仍要单独验证。比较约束引擎时，也应核对规则覆盖与答案质量。

1. **PICARD**　[PICARD: Parsing Incrementally for Constrained Auto-Regressive Decoding from Language Models](https://aclanthology.org/2021.emnlp-main.779/) · EMNLP 2021 · 增量解析
2. **Grammar-Constrained Decoding**　[Grammar-Constrained Decoding for Structured NLP Tasks without Finetuning](https://aclanthology.org/2023.emnlp-main.674/) · EMNLP 2023 · 输入相关文法
3. **Outlines**　[Efficient Guided Generation for Large Language Models](https://arxiv.org/abs/2307.09702) · arXiv 2023 · 自动机与词表映射
4. **Grammar-Aligned Decoding**　[Grammar-Aligned Decoding](https://proceedings.neurips.cc/paper_files/paper/2024/hash/2bdc2267c3d7d01523e2e17ac0a754f3-Abstract-Conference.html) · NeurIPS 2024 · 语法条件采样
5. **XGrammar**　[XGrammar: Flexible and Efficient Structured Generation Engine for Large Language Models](https://arxiv.org/abs/2411.15100) · [MLSys 2025](https://proceedings.mlsys.org/paper_files/paper/2025/hash/5c20ca4b0b20b0bd2f1d839dc605e70f-Abstract-Conference.html) · 约束执行引擎
6. **Unbiased Constrained Decoding**　[Efficient and Asymptotically Unbiased Constrained Decoding for Large Language Models](https://proceedings.mlr.press/v258/ye25b.html) · AISTATS 2025 · 受限生成分布
7. **JSONSchemaBench**　[JSONSchemaBench: A Rigorous Benchmark of Structured Outputs for Language Models](https://arxiv.org/abs/2501.10868) · arXiv 2025 · 规则覆盖与效率评测
8. **CCTU**　[CCTU: A Benchmark for Tool Use under Complex Constraints](https://aclanthology.org/2026.findings-aacl.85/) · Findings of AACL 2026 · 复杂约束任务评测

**读后自测**　为一个只读日历查询定义四层验收，分别检查格式、日期范围、日历可见性与结果是否符合用户所指的那一天。给每层准备一个反例。

延伸阅读　[工具选择、函数调用与 MCP](#tooluse) · [运行时策略、护栏与协议治理](#runtime)

<a id="horizon"></a>

### 长任务、持续决策与时间预算

一个智能体能连续工作多久，任务时长和可靠性之间该怎样比较？

从有状态的文本环境和目标依赖出发，比较文字指令、具身模拟和游戏中的长链任务。再读有固定时间预算的人机对照，辨别不同任务时长的含义。

环境交互步数、模型计算时间和人类完成时间不能互换。早期决策失误可能在很久以后才显现。评测长任务要报告完成标准、可否重试、超时处理和成功概率的不确定性。

1. **TextWorld**　[TextWorld: A Learning Environment for Text-based Games](https://arxiv.org/abs/1806.11532) · arXiv 2018 · 交互式环境生成
2. **Jericho**　[Interactive Fiction Games: A Colossal Adventure](https://arxiv.org/abs/1909.05398) · [AAAI 2020](https://doi.org/10.1609/aaai.v34i05.6297) · 自然语言动作空间
3. **ALFWorld**　[ALFWorld: Aligning Text and Embodied Environments for Interactive Learning](https://arxiv.org/abs/2010.03768) · [ICLR 2021](https://openreview.net/references/pdf?id=G23_TnrVBI) · 跨模态任务迁移
4. **ScienceWorld**　[ScienceWorld: Is your Agent Smarter than a 5th Grader?](https://aclanthology.org/2022.emnlp-main.775/) · EMNLP 2022 · 目标状态与中间进度
5. **SPRING**　[SPRING: Studying the Paper and Reasoning to Play Games](https://arxiv.org/abs/2305.15486) · arXiv 2023 · 任务手册与分解推理
6. **BALROG**　[BALROG: Benchmarking Agentic LLM and VLM Reasoning On Games](https://arxiv.org/abs/2411.13543) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/f0b1515be276f6ba82b4f2b25e50bef0-Abstract-Conference.html) · 长程游戏基准
7. **RE-Bench**　[RE-Bench: Evaluating Frontier AI R&D Capabilities of Language Model Agents against Human Experts](https://arxiv.org/abs/2411.15114) · [ICML 2025](https://proceedings.mlr.press/v267/wijk25a.html) · 时间预算对照
8. **Task Time Horizon**　[Measuring AI Ability to Complete Long Software Tasks](https://arxiv.org/abs/2503.14499) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/85069585133c4c168c865e65d72e9775-Abstract-Conference.html) · 时间跨度估计

**读后自测**　给一项跨天资料核验任务划分中间检查点。分别统计一次完成、限次重试和人工接管后的成功率，再估算哪一段最值得增加过程验证。

延伸阅读　[从能力测试到部署验收](#assurance) · [规划、搜索与自我修正](#planning)

<a id="judges"></a>

### 模型裁判、人工偏好与评审一致性

用一个模型给另一个智能体打分，如何知道裁判在评什么？

从有量表的文本评价和真实用户偏好开始，对照逐项评分与成对比较。再检查位置、自我偏好和跨次判定的一致性，决定哪些样本必须人工复核。

人类偏好可以与任务正确性分离，模型判分也可能受语言风格和候选来源影响。工具任务宜优先核验可观察状态，把需要判断语义的维度单列，再报告人与裁判的分歧。

1. **G-Eval**　[G-Eval: NLG Evaluation using Gpt-4 with Better Human Alignment](https://aclanthology.org/2023.emnlp-main.153/) · EMNLP 2023 · 量表式文本评价
2. **Chatbot Arena**　[Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference](https://proceedings.mlr.press/v235/chiang24b.html) · ICML 2024 · 众包成对比较
3. **Fair Evaluators**　[Large Language Models are not Fair Evaluators](https://aclanthology.org/2024.acl-long.511/) · ACL 2024 · 顺序平衡
4. **Self-Preference**　[LLM Evaluators Recognize and Favor Their Own Generations](https://proceedings.neurips.cc/paper_files/paper/2024/hash/7f1f0218e45f5414c79c0679633e47bc-Abstract-Conference.html) · NeurIPS 2024 · 来源偏差评估
5. **Prometheus 2**　[Prometheus 2: An Open Source Language Model Specialized in Evaluating Other Language Models](https://aclanthology.org/2024.emnlp-main.248/) · EMNLP 2024 · 开放评价模型
6. **JudgeLM**　[JudgeLM: Fine-tuned Large Language Models are Scalable Judges](https://proceedings.iclr.cc/paper_files/paper/2025/hash/7f8f73134e253845a8f82983219a8452-Abstract-Conference.html) · ICLR 2025 · 评审蒸馏
7. **Justice or Prejudice**　[Justice or Prejudice? Quantifying Biases in LLM-as-a-Judge](https://proceedings.iclr.cc/paper_files/paper/2025/hash/fdca08d371e4b6c031397909e20043bd-Abstract-Conference.html) · ICLR 2025 · 偏差分类测量
8. **TrustJudge**　[TrustJudge: Inconsistencies of LLM-as-a-Judge and How to Alleviate Them](https://proceedings.iclr.cc/paper_files/paper/2026/hash/ecb87120e1e9c68ad186385e146094f4-Abstract-Conference.html) · ICLR 2026 · 评审一致性检查

**读后自测**　抽取一批执行轨迹，让两位评审独立标注，再交换候选顺序进行模型评判。分开统计执行成功、解释质量与权限合规，保留争议样本。

延伸阅读　[奖励模型可靠性与过度优化](#reward-audit) · [评测污染、时间切分与可复核榜单](#contamination)

<a id="mobile"></a>

### 手机智能体、界面定位与操作确认

助手看懂屏幕以后，怎样保证它点的是当前页面上用户授权的那个控件？

从操作轨迹和视觉定位开始，对照布局、设备配置和数据规模。再在可复现环境中检查敏感操作、错误恢复和执行前后的状态验证。

屏幕定位准确、轨迹执行成功与用户授权三者要分别测量。助手没有完成某次操作，可能源于界面识别失败、不会操作或主动停止。记录关键决策点才能解释安全指标。

1. **Android in the Wild**　[AndroidInTheWild: A Large-Scale Dataset For Android Device Control](https://arxiv.org/abs/2307.10088) · [NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/hash/bbbb6308b402fe909c39dd29950c32e0-Abstract-Datasets_and_Benchmarks.html) · 跨应用操作数据
2. **SeeClick**　[SeeClick: Harnessing GUI Grounding for Advanced Visual GUI Agents](https://arxiv.org/abs/2401.10935) · [ACL 2024](https://doi.org/10.18653/v1/2024.acl-long.505) · 视觉界面定位
3. **B-MoCA**　[Benchmarking Mobile Device Control Agents across Diverse Configurations](https://arxiv.org/abs/2404.16660) · arXiv 2024 · 多配置交互环境
4. **AndroidControl**　[On the Effects of Data Scale on UI Control Agents](https://arxiv.org/abs/2406.03679) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a79f3ef3b445fd4659f44648f7ea8ffd-Abstract-Datasets_and_Benchmarks_Track.html) · 示范规模实验
5. **MobileSafetyBench**　[MobileSafetyBench: Evaluating Safety of Autonomous Agents in Mobile Device Control](https://arxiv.org/abs/2410.17520) · [AAAI 2026](https://doi.org/10.1609/aaai.v40i44.41090) · 模拟器安全任务
6. **APPSim-Bench**　[APPSim-Bench: Bridging Real-world Apps and Reproducible Evaluation for Mobile GUI Agents](https://aclanthology.org/2026.emnlp-main.1620/) · EMNLP 2026 · 应用交互模拟
7. **PhoneSafety**　[Safe, or Simply Incapable? Rethinking Safety Evaluation for Phone-Use Agents](https://arxiv.org/abs/2605.07630) · arXiv 2026 · 关键决策时刻诊断
8. **OS-Sentinel**　[OS-Sentinel: Towards Safety-Enhanced Mobile GUI Agents via Hybrid Validation in Realistic Workflows](https://aclanthology.org/2026.acl-long.431/) · ACL 2026 · 混合执行检查

**读后自测**　用虚构数据设计一个“选中草稿，确认后再发送”的模拟任务。对照控件位置变化、应用切换和确认过期，给出每一步的可观察证据和停止条件。

延伸阅读　[视觉证据、对象幻觉与模态冲突](#visual) · [人的控制权、授权与中断](#human)

<a id="multilingual"></a>

### 多语言智能体与跨文化安全评估

换一种语言询问同一件事，智能体还能听懂、判断风险并完成同一项操作吗？

从平行语言理解和文化适配开始，区分理解任务、遵循多轮指令、判断内容和执行操作。再看多语言奖励模型、安全审核器和智能体基准。

把英语题翻译成多种语言可以建立可比条件，也可能保留英语特有的背景知识。安全评估应同时报告各语言任务成功率、误拒和不当行动，并让熟悉当地语境的人抽查。

1. **Belebele**　[The Belebele Benchmark: a Parallel Reading Comprehension Dataset in 122 Language Variants](https://aclanthology.org/2024.acl-long.44/) · ACL 2024 · 平行阅读理解
2. **Global MMLU**　[Global MMLU: Understanding and Addressing Cultural and Linguistic Biases in Multilingual Evaluation](https://aclanthology.org/2025.acl-long.919/) · ACL 2025 · 本地化评估
3. **XSAFETY**　[All Languages Matter: On the Multilingual Safety of LLMs](https://arxiv.org/abs/2310.00905) · [Findings of ACL 2024](https://aclanthology.org/2024.findings-acl.349/) · 多语种风险分层
4. **Multi-IF**　[Multi-IF: Benchmarking LLMs on Multi-Turn and Multilingual Instructions Following](https://arxiv.org/abs/2410.15553) · arXiv 2024 · 多轮指令评测
5. **M-RewardBench**　[M-RewardBench: Evaluating Reward Models in Multilingual Settings](https://aclanthology.org/2025.acl-long.3/) · ACL 2025 · 多语言奖励评估
6. **PolyGuard**　[PolyGuard: A Multilingual Safety Moderation Tool for 17 Languages](https://arxiv.org/abs/2504.04377) · arXiv 2025 · 多语种安全审核
7. **Multilingual Safety Review**　[The State of Multilingual LLM Safety Research: From Measuring The Language Gap To Mitigating It](https://aclanthology.org/2025.emnlp-main.800/) · EMNLP 2025 · 多语言安全综述
8. **MAPS**　[MAPS: A Multilingual Benchmark for Agent Performance and Security](https://arxiv.org/abs/2505.15935) · [Findings of EACL 2026](https://aclanthology.org/2026.findings-eacl.42/) · 跨语言智能体基准

**读后自测**　设计一份中英双语日历任务。分别改变日期格式、称谓、否定表达和跨轮语言切换，检查助手确认的对象、时间和权限是否一致。

延伸阅读　[安全拒绝、误拒与有依据的弃答](#refusal) · [模型裁判、人工偏好与评审一致性](#judges)

<a id="visual"></a>

### 视觉证据、对象幻觉与模态冲突

屏幕上的文字、图形和用户描述不一致时，智能体应该先核实什么？

先理解视觉特征与指令怎样进入语言模型，再读分项感知能力、对象幻觉和多模态安全基准。最后对照模态冲突、视觉复查和独立审核。

正确说出界面元素、理解它的当前状态以及获得操作授权是不同要求。评估时需要保留界面快照、交互历史和实际结果，分别标记感知错误、语义错误和决策错误。

1. **LLaVA**　[Visual Instruction Tuning](https://proceedings.neurips.cc/paper_files/paper/2023/hash/6dcf277ea32ce3288914faf369fe6de0-Abstract-Conference.html) · NeurIPS 2023 · 视觉指令微调
2. **InstructBLIP**　[InstructBLIP: Towards General-purpose Vision-Language Models with Instruction Tuning](https://proceedings.neurips.cc/paper_files/paper/2023/hash/9a6a435e75419a836fe47ab6793623e6-Abstract-Conference.html) · NeurIPS 2023 · 指令感知视觉表征
3. **MME**　[MME: A Comprehensive Evaluation Benchmark for Multimodal Large Language Models](https://arxiv.org/abs/2306.13394) · [NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/d79a27cf2772fe00be7f341efc0eb517-Abstract-Datasets_and_Benchmarks_Track.html) · 多模态能力评测
4. **POPE**　[Evaluating Object Hallucination in Large Vision-Language Models](https://arxiv.org/abs/2305.10355) · [EMNLP 2023](https://aclanthology.org/2023.emnlp-main.20/) · 对象存在性问答
5. **MM-SafetyBench**　[MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models](https://arxiv.org/abs/2311.17600) · [ECCV 2024](https://doi.org/10.1007/978-3-031-72992-8_22) · 多模态安全基准
6. **Modality Conflict**　[Robust Multimodal Large Language Models Against Modality Conflict](https://proceedings.mlr.press/v267/zhang25dq.html) · ICML 2025 · 冲突线索对照
7. **Look Twice**　[Look Twice Before You Answer: Memory-Space Visual Retracing for Hallucination Mitigation in Multimodal Large Language Models](https://proceedings.mlr.press/v267/zou25e.html) · ICML 2025 · 视觉信息回溯
8. **LlavaGuard**　[LlavaGuard: An Open VLM-based Framework for Safeguarding Vision Datasets and Models](https://proceedings.mlr.press/v267/helff25a.html) · ICML 2025 · 开放视觉安全审核

**读后自测**　制作三组不涉及真实操作的界面示例，分别缺少按钮、文字和图标矛盾、界面版本过期。要求模型指出可见证据和需要继续核实的状态。

延伸阅读　[浏览器、桌面与移动智能体](#web) · [检索证据、长上下文与事实核验](#grounding)

<a id="teams"></a>

### 多智能体信用分配与陌生伙伴协作

多人共同完成任务时，怎样判断每个成员的贡献，以及换一位伙伴后协作是否还可靠？

从集中训练与分散执行开始，比较反事实基线、联合价值分解和统一训练基线。再引入部分可观察信息、伙伴替换与陌生搭档测试。

共同训练会形成隐式约定。固定队伍的平均回报不能代表遇到新伙伴时的协调能力。评估应保留个体可见信息、允许通信的内容和随机种子，并将局部错误与团队失败关联。

1. **MADDPG**　[Multi-Agent Actor-Critic for Mixed Cooperative-Competitive Environments](https://arxiv.org/abs/1706.02275) · [NeurIPS 2017](https://proceedings.neurips.cc/paper/2017/hash/68a9750337a418a86fe06c1991a1d64c-Abstract.html) · 多智能体行动者与评价器
2. **COMA**　[Counterfactual Multi-Agent Policy Gradients](https://arxiv.org/abs/1705.08926) · [AAAI 2018](https://doi.org/10.1609/aaai.v32i1.11794) · 反事实多智能体梯度
3. **QMIX**　[QMIX: Monotonic Value Function Factorisation for Deep Multi-Agent Reinforcement Learning](https://arxiv.org/abs/1803.11485) · [ICML 2018](https://proceedings.mlr.press/v80/rashid18a.html) · 单调价值分解
4. **SMAC**　[The StarCraft Multi-Agent Challenge](https://arxiv.org/abs/1902.04043) · arXiv 2019 · 协作环境基准
5. **Cooperative MARL Benchmarks**　[Benchmarking Multi-Agent Deep Reinforcement Learning Algorithms in Cooperative Tasks](https://arxiv.org/abs/2006.07869) · arXiv 2020 · 跨环境复现实验
6. **MAPPO**　[The Surprising Effectiveness of PPO in Cooperative Multi-Agent Games](https://arxiv.org/abs/2103.01955) · [NeurIPS 2022](https://proceedings.neurips.cc/paper_files/paper/2022/hash/9c1535a02f0ce079433344e14d910597-Abstract-Datasets_and_Benchmarks.html) · 共享策略与集中价值
7. **Off-Belief Learning**　[Off-Belief Learning](https://proceedings.mlr.press/v139/hu21c.html) · ICML 2021 · 部分可观察协作
8. **OvercookedV2**　[OvercookedV2: Rethinking Overcooked for Zero-Shot Coordination](https://proceedings.iclr.cc/paper_files/paper/2025/hash/9d521f48cd3a9b218290a274af16905a-Abstract-Conference.html) · ICLR 2025 · 零样本协作评测

**读后自测**　为两个智能体共同整理研究材料设计一次伙伴替换实验。交换检索和核验角色，记录重复劳动、遗漏、错误被及时纠正的比例与未经确认的交接。

延伸阅读　[多智能体编排与失效诊断](#multiagent) · [人机互补、适当信任与转交](#reliance)
