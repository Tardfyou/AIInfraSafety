# 安全论文阅读地图

50 条路线 · 400 篇不同论文 · 1973 至 2026 年

AI Infra 安全有 28 条路线，Agent 安全有 22 条。每条路线的前两篇入门，中间四篇对照方法，最后两篇追踪进展或讨论边界。可下载[整库 BibTeX](AIInfraSafety.bib)。

其中 327 篇标有出版来源，其他 73 篇按 arXiv 开放版本登记。使用 arXiv 链接不代表论文从未正式发表。年份采用所列版本。文献是面向研究入门的精选，不能替代系统性文献检索。

部署后打开“论文精选”，可以搜索作者和研究方法、查看中文导读、做笔记、归档并导出收藏夹内的精选引用。原论文著作权归原作者和出版方。

## 可以从这里开始

- 第一次读系统论文，可以从[模型与测量](#systems)读到[在线推理](#serving)、[KV 缓存](#kv)和[共享隔离](#isolation)。
- 研究训练可信性，可以从[训练并行](#parallel)读到[故障恢复](#resilience)、[可验证执行](#verification)和[模型制品](#artifacts)。
- 第一次读智能体安全，可以从[智能体架构](#agency)读到[权限委托](#capabilities)、[指令分层](#injection)和[安全评测](#evaluation)。
- 研究多智能体协作，可以从[编排与诊断](#multiagent)读到[身份传播](#delegation)、[情境隐私](#privacy)和[行为监控](#control)。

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

## 分方向清单

<a id="systems"></a>

### 从模型结构到基础设施测量

大模型从训练到上线，算力、显存和延迟怎么衡量？

先读数据流系统与注意力结构，再看分布式任务、规模规律和训练与推理基准。最后用调查论文建立整套系统的坐标。

1. **TensorFlow**　[TensorFlow: A system for large-scale machine learning](https://arxiv.org/abs/1605.08695) · OSDI 2016 · 数据流系统
2. **Transformer**　[Attention Is All You Need](https://arxiv.org/abs/1706.03762) · NeurIPS 2017 · 模型结构
3. **Ray**　[Ray: A Distributed Framework for Emerging AI Applications](https://www.usenix.org/conference/osdi18/presentation/moritz) · OSDI 2018 · 分布式运行时
4. **Scaling Laws**　[Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) · arXiv 2020 · 规模分析
5. **Chinchilla**　[Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556) · NeurIPS 2022 · 计算最优训练
6. **MLPerf Training**　[MLPerf Training Benchmark](https://arxiv.org/abs/1910.01500) · MLSys 2020 · 训练基准
7. **MLPerf Inference**　[MLPerf Inference Benchmark](https://arxiv.org/abs/1911.02549) · ISCA 2020 · 推理基准
8. **Distributed LLM Training Survey**　[Efficient Training of Large Language Models on Distributed Infrastructures: A Survey](https://arxiv.org/abs/2407.20018) · arXiv 2024 · 领域综述

**读后自测**　为一篇系统论文填一页实验卡，记录研究问题、模型与负载、硬件、瓶颈、基线、主要指标和不能外推的边界。

延伸阅读　[编译栈、算子与可信运行时](#compiler) · [分布式训练与并行策略](#parallel)

<a id="compiler"></a>

### 编译栈、算子与可信运行时

写下相同的模型表达式，为什么换硬件、编译器或算子库后性能和数值会发生变化？

先看计算与访存的代价，再读张量表达、中间表示和调度搜索，最后回到动态推理内核。

1. **Efficient DNN Processing**　[Efficient Processing of Deep Neural Networks: A Tutorial and Survey](https://arxiv.org/abs/1703.09039) · Proceedings of the IEEE 2017 · 体系结构综述
2. **Tensor Comprehensions**　[Tensor Comprehensions: Framework-Agnostic High-Performance Machine Learning Abstractions](https://arxiv.org/abs/1802.04730) · arXiv 2018 · 张量表达
3. **TVM**　[TVM: An Automated End-to-End Optimizing Compiler for Deep Learning](https://www.usenix.org/conference/osdi18/presentation/chen) · OSDI 2018 · 编译系统
4. **Triton**　[Triton: an intermediate language and compiler for tiled neural network computations](https://doi.org/10.1145/3315508.3329973) · MAPL 2019 · 内核编译
5. **MLIR**　[MLIR: A Compiler Infrastructure for the End of Moore's Law](https://arxiv.org/abs/2002.11054) · CGO 2021 · 中间表示
6. **Ansor**　[Ansor: Generating High-Performance Tensor Programs for Deep Learning](https://www.usenix.org/conference/osdi20/presentation/zheng) · OSDI 2020 · 自动调优
7. **TensorIR**　[TensorIR: An Abstraction for Automatic Tensorized Program Optimization](https://arxiv.org/abs/2207.04296) · ASPLOS 2023 · 程序变换
8. **FlashInfer**　[FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving](https://arxiv.org/abs/2501.01005) · MLSys 2025 · 推理运行时

**读后自测**　给注意力算子设计一份跨后端回归集。固定输入、容差、数据类型和资源约束，说明哪些差异属于预期数值误差。

延伸阅读　[注意力内核与推测解码](#decode) · [模型行为验证与鲁棒性证书](#certification)

<a id="cloud"></a>

### 云端资源治理与容器边界

把训练或推理放进容器，资源配额、租户权限与宿主可信性分别由谁保证？

先理解多资源公平性和集群控制面，再读作业放置、声明式编排与容器运行环境保护。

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

1. **PyTorch DDP**　[PyTorch Distributed: Experiences on Accelerating Data Parallel Training](https://arxiv.org/abs/2006.15704) · PVLDB 2020 · 数据并行
2. **GPipe**　[GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism](https://arxiv.org/abs/1811.06965) · NeurIPS 2019 · 流水线并行
3. **PipeDream**　[PipeDream: Generalized Pipeline Parallelism for DNN Training](https://doi.org/10.1145/3341301.3359646) · SOSP 2019 · 异步流水线
4. **Megatron-LM**　[Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism](https://arxiv.org/abs/1909.08053) · arXiv 2019 · 张量并行
5. **ZeRO**　[ZeRO: Memory Optimizations Toward Training Trillion Parameter Models](https://arxiv.org/abs/1910.02054) · SC 2020 · 状态分片
6. **Megatron 3D**　[Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473) · SC 2021 · 混合并行
7. **Alpa**　[Alpa: Automating Inter- and Intra-Operator Parallelism for Distributed Deep Learning](https://arxiv.org/abs/2201.12023) · OSDI 2022 · 自动并行
8. **MegaScale**　[MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs](https://www.usenix.org/conference/nsdi24/presentation/jiang-ziheng) · NSDI 2024 · 生产系统

**读后自测**　为一个训练步列出每张卡上的状态所有者、通信操作和持久化时机，标记一次中断后需要重新取得的数据。

延伸阅读　[集合通信与训练网络](#communication) · [故障恢复与训练正确性](#resilience)

<a id="moe"></a>

### MoE 路由与稀疏训练

只激活部分参数为什么仍会遇到显存、通信和尾延迟瓶颈？

先理解门控与容量上限，再比较专家并行、块稀疏执行和训练状态解耦。

1. **Sparsely-Gated MoE**　[Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer](https://arxiv.org/abs/1701.06538) · ICLR 2017 · 条件计算
2. **GShard**　[GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding](https://arxiv.org/abs/2006.16668) · arXiv 2020 · 专家并行
3. **Switch Transformer**　[Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity](https://arxiv.org/abs/2101.03961) · JMLR 2022 · 负载均衡
4. **DeepSpeed-MoE**　[DeepSpeed-MoE: Advancing Mixture-of-Experts Inference and Training to Power Next-Generation AI Scale](https://arxiv.org/abs/2201.05596) · ICML 2022 · 并行编排
5. **Tutel**　[Tutel: Adaptive Mixture-of-Experts at Scale](https://arxiv.org/abs/2206.03382) · MLSys 2023 · 自适应并行
6. **MegaBlocks**　[MegaBlocks: Efficient Sparse Training with Mixture-of-Experts](https://arxiv.org/abs/2211.15841) · MLSys 2023 · 稀疏内核
7. **DeepSeekMoE**　[DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models](https://arxiv.org/abs/2401.06066) · ACL 2024 · 专家分工
8. **SYMI**　[SYMI: Efficient Mixture-of-Experts Training via Model and Optimizer State Decoupling](https://www.usenix.org/conference/nsdi26/presentation/skiadopoulos) · NSDI 2026 · 状态解耦

**读后自测**　画一张 token 到专家、再到设备的映射图，检查热点专家、跨域传输和丢弃策略分别改变了什么。

延伸阅读　[分布式训练与并行策略](#parallel) · [共享 GPU、前缀隐私与服务隔离](#isolation)

<a id="cluster"></a>

### GPU 集群、公平性与资源隔离

高利用率、短作业低延迟和租户资源承诺发生冲突时，调度器应保护什么？

从生产作业分析入门，再比较时间复用、队列、公平份额、拓扑保证、异构性能和统计效率。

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

1. **CheckFreq**　[CheckFreq: Frequent, Fine-Grained DNN Checkpointing](https://www.usenix.org/conference/fast21/presentation/mohan) · FAST 2021 · 检查点
2. **GEMINI**　[GEMINI: Fast Failure Recovery in Distributed Training with In-Memory Checkpoints](https://doi.org/10.1145/3600006.3613145) · SOSP 2023 · 副本放置
3. **Oobleck**　[Oobleck: Resilient Distributed Training of Large Models Using Pipeline Templates](https://arxiv.org/abs/2309.08125) · SOSP 2023 · 弹性恢复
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

1. **Horovod**　[Horovod: fast and easy distributed deep learning in TensorFlow](https://arxiv.org/abs/1802.05799) · arXiv 2018 · 同步训练
2. **QSGD**　[QSGD: Communication-Efficient SGD via Gradient Quantization and Encoding](https://arxiv.org/abs/1610.02132) · NeurIPS 2017 · 梯度量化
3. **PowerSGD**　[PowerSGD: Practical Low-Rank Gradient Compression for Distributed Optimization](https://arxiv.org/abs/1905.13727) · NeurIPS 2019 · 低秩压缩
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

1. **Clockwork**　[Serving DNNs like Clockwork: Performance Predictability from the Bottom Up](https://www.usenix.org/conference/osdi20/presentation/gujarati) · OSDI 2020 · 可预测调度
2. **Orca**　[Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu) · OSDI 2022 · 连续批处理
3. **PagedAttention**　[Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) · SOSP 2023 · 显存分页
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

1. **Multi-Query Attention**　[Fast Transformer Decoding: One Write-Head is All You Need](https://arxiv.org/abs/1911.02150) · arXiv 2019 · 模型结构
2. **GQA**　[GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) · EMNLP 2023 · 分组查询
3. **H₂O**　[H₂O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models](https://arxiv.org/abs/2306.14048) · NeurIPS 2023 · 缓存淘汰
4. **KIVI**　[KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](https://arxiv.org/abs/2402.02750) · ICML 2024 · 非对称量化
5. **SGLang**　[SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104) · NeurIPS 2024 · 基数树缓存
6. **CacheGen**　[CacheGen: KV Cache Compression and Streaming for Fast Large Language Model Serving](https://arxiv.org/abs/2310.07240) · SIGCOMM 2024 · 缓存传输
7. **Mooncake**　[Mooncake: Trading More Storage for Less Computation — A KVCache-centric Architecture for Serving LLM Chatbot](https://www.usenix.org/conference/fast25/presentation/qin) · FAST 2025 · 分层存储
8. **SYMPHONY**　[SYMPHONY: Enabling Compute-Memory Disaggregation in LLM Serving Systems](https://www.usenix.org/conference/nsdi26/presentation/agarwal) · NSDI 2026 · 计算内存解耦

**读后自测**　设计一张缓存键与失效表。逐项写明模型版本、位置、适配器和租户身份变化时应该命中、重算还是回收。

延伸阅读　[共享 GPU、前缀隐私与服务隔离](#isolation) · [情境隐私与跨应用数据流](#privacy)

<a id="decode"></a>

### 注意力内核与推测解码

加速改变的是数据移动、执行并行度，还是输出分布本身？

先用 FlashAttention 理解 IO 成本，再读草稿模型与并行验证，并比较多分支候选的代价。

1. **FlashAttention**　[FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135) · NeurIPS 2022 · IO 感知
2. **FlashAttention-2**　[FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning](https://arxiv.org/abs/2307.08691) · ICLR 2024 · 并行划分
3. **FlashAttention-3**　[FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision](https://arxiv.org/abs/2407.08608) · NeurIPS 2024 · 硬件协同
4. **Speculative Decoding**　[Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) · ICML 2023 · 推测采样
5. **Speculative Sampling**　[Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/abs/2302.01318) · arXiv 2023 · 采样验证
6. **SpecInfer**　[SpecInfer: Accelerating Generative Large Language Model Serving with Tree-based Speculative Inference and Verification](https://arxiv.org/abs/2305.09781) · ASPLOS 2024 · 树形验证
7. **Medusa**　[Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads](https://arxiv.org/abs/2401.10774) · ICML 2024 · 多头预测
8. **EAGLE**　[EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty](https://arxiv.org/abs/2401.15077) · ICML 2024 · 特征推测

**读后自测**　写出一次目标模型调用的有效产出，计入草稿开销、被拒绝的候选与批处理机会成本。再写一个回归验证方案。

延伸阅读　[在线推理与多租户调度](#serving) · [可验证训练与推理审计](#verification)

<a id="adapters"></a>

### 量化、适配器与版本治理

模型权重被压缩或挂载多个适配器后，什么才算同一份可复现的模型？

先比较训练增量和推理量化的对象，接着看适配器如何在共享服务中装载、批处理与卸载。

1. **LoRA**　[LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) · ICLR 2022 · 参数高效微调
2. **LLM.int8()**　[LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale](https://arxiv.org/abs/2208.07339) · NeurIPS 2022 · 混合精度
3. **GPTQ**　[GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](https://arxiv.org/abs/2210.17323) · arXiv 2022 · 训练后量化
4. **SmoothQuant**　[SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models](https://arxiv.org/abs/2211.10438) · ICML 2023 · 激活平滑
5. **QLoRA**　[QLoRA: Efficient Finetuning of Quantized LLMs](https://arxiv.org/abs/2305.14314) · NeurIPS 2023 · 低比特微调
6. **Punica**　[Punica: Multi-Tenant LoRA Serving](https://arxiv.org/abs/2310.18547) · MLSys 2024 · 多租户执行
7. **S-LoRA**　[S-LoRA: Serving Thousands of Concurrent LoRA Adapters](https://arxiv.org/abs/2311.03285) · MLSys 2024 · 统一分页
8. **dLoRA**　[dLoRA: Dynamically Orchestrating Requests and Adapters for LoRA LLM Serving](https://www.usenix.org/conference/osdi24/presentation/wu-bingyang) · OSDI 2024 · 动态放置

**读后自测**　为两个租户共用基座的服务写一份版本清单，列出可共用的只读数据，以及必须独立授权和回收的对象。

延伸阅读　[模型登记、序列化与制品清单](#artifacts) · [共享 GPU、前缀隐私与服务隔离](#isolation)

<a id="retrieval"></a>

### 向量索引与 RAG 权限边界

向量检索怎样兼顾召回、时延、证据质量和用户可见范围？

由近邻图和 GPU 检索开始，进入稠密召回、检索增强生成、带过滤条件的索引和最终授权。

1. **HNSW**　[Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320) · IEEE TPAMI 2020 · 图索引
2. **Faiss**　[Billion-scale similarity search with GPUs](https://arxiv.org/abs/1702.08734) · IEEE TBD 2021 · 向量检索
3. **DiskANN**　[DiskANN: Fast Accurate Billion-point Nearest Neighbor Search on a Single Node](https://proceedings.neurips.cc/paper_files/paper/2019/hash/09853c7fb1d3f8ee67a61b6bf4a7f8e6-Abstract.html) · NeurIPS 2019 · 外存检索
4. **DPR**　[Dense Passage Retrieval for Open-Domain Question Answering](https://arxiv.org/abs/2004.04906) · EMNLP 2020 · 稠密召回
5. **RAG**　[Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) · NeurIPS 2020 · 检索增强
6. **Filtered-DiskANN**　[Filtered-DiskANN: Graph Algorithms for Approximate Nearest Neighbor Search with Filters](https://doi.org/10.1145/3543507.3583552) · WWW 2023 · 过滤检索
7. **Self-RAG**　[Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection](https://arxiv.org/abs/2310.11511) · ICLR 2024 · 证据评估
8. **Permissioned LLMs**　[Permissioned LLMs: Enforcing Access Control in Large Language Models](https://proceedings.neurips.cc/paper_files/paper/2025/hash/754612bde73a8b65ad8743f1f6d8ddf6-Abstract-Conference.html) · NeurIPS 2025 · 权限评估

**读后自测**　画出查询经过过滤、召回、重排与生成的路径，标出撤权操作发生后各层何时停止使用过期资料。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [情境隐私与跨应用数据流](#privacy)

<a id="confidential"></a>

### 机密计算与 GPU 信任边界

把任务交给云端 GPU，究竟需要信任哪些硬件、驱动、运行时与操作系统？

先画可信计算基，再比较硬件隔离、受信控制通路、静态验证和数据访问模式保护。

1. **Haven**　[Shielding Applications from an Untrusted Cloud with Haven](https://doi.org/10.1145/2799647) · ACM TOCS 2015 · 可信计算基
2. **Graviton**　[Graviton: Trusted Execution Environments on GPUs](https://www.usenix.org/conference/osdi18/presentation/volos) · OSDI 2018 · 硬件隔离
3. **Slalom**　[Slalom: Fast, Verifiable and Private Execution of Neural Networks in Trusted Hardware](https://arxiv.org/abs/1806.03287) · ICLR 2019 · 可信卸载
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

1. **CryptoNets**　[CryptoNets: Applying Neural Networks to Encrypted Data with High Throughput and Accuracy](https://proceedings.mlr.press/v48/gilad-bachrach16.html) · ICML 2016 · 密文推理
2. **MiniONN**　[Oblivious Neural Network Predictions via MiniONN Transformations](https://doi.org/10.1145/3133956.3134056) · CCS 2017 · 两方推理
3. **GAZELLE**　[GAZELLE: A Low Latency Framework for Secure Neural Network Inference](https://www.usenix.org/conference/usenixsecurity18/presentation/juvekar) · USENIX Security 2018 · 混合协议
4. **Delphi**　[Delphi: A Cryptographic Inference Service for Neural Networks](https://www.usenix.org/conference/usenixsecurity20/presentation/mishra) · USENIX Security 2020 · 模型协同设计
5. **Cheetah**　[Cheetah: Lean and Fast Secure Two-Party Deep Neural Network Inference](https://www.usenix.org/conference/usenixsecurity22/presentation/huang-zhicong) · USENIX Security 2022 · 算子优化
6. **SIMC**　[SIMC: ML Inference Secure Against Malicious Clients at Semi-Honest Cost](https://www.usenix.org/conference/usenixsecurity22/presentation/chandran) · USENIX Security 2022 · 威胁模型
7. **MPCFormer**　[MPCFormer: fast, performant and private Transformer inference with MPC](https://arxiv.org/abs/2211.01452) · ICLR 2023 · 模型近似
8. **SoK · Private Transformer**　[Sok: Private Transformer-based Model Inference](https://www.usenix.org/conference/usenixsecurity26/presentation/chen-yuntian) · USENIX Security 2026 · 系统综述

**读后自测**　为三种系统列出输入可见方、权重可见方、输出可见方和需要信任的参与者，随后分别估算局域网与广域网的部署代价。

延伸阅读　[机密计算与 GPU 信任边界](#confidential) · [可验证训练与推理审计](#verification)

<a id="verification"></a>

### 可验证训练与推理审计

模型和机器都不归我，怎样判断服务商确实执行了约定的工作？

区分训练历史、单次推理、近似复算和端到端审计四种证明对象。

1. **SafetyNets**　[SafetyNets: Verifiable Execution of Deep Neural Networks on an Untrusted Cloud](https://arxiv.org/abs/1706.10268) · NeurIPS 2017 · 可验证执行
2. **Proof-of-Learning**　[Proof-of-Learning: Definitions and Practice](https://doi.org/10.1109/sp40001.2021.00106) · IEEE S&P 2021 · 训练溯源
3. **zkCNN**　[zkCNN: Zero Knowledge Proofs for Convolutional Neural Network Predictions and Accuracy](https://doi.org/10.1145/3460120.3485379) · CCS 2021 · 模型证明
4. **Trustless DNN Inference**　[Scaling up Trustless DNN Inference with Zero-Knowledge Proofs](https://arxiv.org/abs/2210.08674) · arXiv 2022 · 证明系统
5. **zkLLM**　[zkLLM: Zero Knowledge Proofs for Large Language Models](https://arxiv.org/abs/2404.16109) · CCS 2024 · 大模型验证
6. **TOPLOC**　[TOPLOC: A Locality Sensitive Hashing Scheme for Trustless Verifiable Inference](https://arxiv.org/abs/2501.16007) · ICML 2025 · 近似复算
7. **Holding Secrets Accountable**　[Holding Secrets Accountable: Auditing Privacy-Preserving Machine Learning](https://www.usenix.org/conference/usenixsecurity24/presentation/lycklama) · USENIX Security 2024 · 隐私审计
8. **AFTUNE**　[Trusting What You Cannot See: Auditable Fine-Tuning and Inference for Proprietary AI](https://www.usenix.org/conference/usenixsecurity26/presentation/jin) · USENIX Security 2026 · 分块抽查

**读后自测**　给每篇论文标出验证者掌握的信息、校验对象、误报或漏报来源，以及失效时可追溯的证据。

延伸阅读　[机密计算与 GPU 信任边界](#confidential) · [模型行为验证与鲁棒性证书](#certification)

<a id="isolation"></a>

### 共享 GPU、前缀隐私与服务隔离

两个互不信任的租户共享推理基础设施时，究竟允许共享哪些状态？

先比较模型副本、设备资源和请求级调度，再看细粒度前缀复用、跨模型缓存和时延隔离。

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

1. **Differential Privacy**　[Differential Privacy](https://doi.org/10.1007/11787006_1) · ICALP 2006 · 基础定义
2. **DP-SGD**　[Deep Learning with Differential Privacy](https://arxiv.org/abs/1607.00133) · CCS 2016 · 私有优化
3. **Rényi DP**　[Renyi Differential Privacy](https://arxiv.org/abs/1702.07476) · IEEE CSF 2017 · 隐私记账
4. **PATE**　[Scalable Private Learning with PATE](https://arxiv.org/abs/1802.08908) · ICLR 2018 · 知识迁移
5. **User-level DP**　[Learning Differentially Private Recurrent Language Models](https://arxiv.org/abs/1710.06963) · ICLR 2018 · 用户级隐私
6. **PrivateKube**　[Privacy Budget Scheduling](https://www.usenix.org/conference/osdi21/presentation/luo) · OSDI 2021 · 预算调度
7. **Tight Auditing**　[Tight Auditing of Differentially Private Machine Learning](https://www.usenix.org/conference/usenixsecurity23/presentation/nasr) · USENIX Security 2023 · 经验审计
8. **One-run audit**　[Auditing f-differential privacy in one run](https://proceedings.mlr.press/v267/mahloujifar25a.html) · ICML 2025 · 审计效率

**读后自测**　把同一个数据集分别按样本、用户定义保护单位。列出训练、调参、选模以及重复发布各自消耗的预算。

延伸阅读　[联邦学习与可信聚合](#federated) · [数据归因、去重与训练集选择](#attribution)

<a id="federated"></a>

### 联邦学习与可信聚合

数据留在本地之后，还有哪些信息会离开设备？聚合方如何同时保护隐私和模型质量？

先看分布差异和通信限制，再分别读安全聚合、异常更新容忍和隐私与稳健性的联合设计。

1. **FedAvg**　[Communication-Efficient Learning of Deep Networks from Decentralized Data](https://arxiv.org/abs/1602.05629) · AISTATS 2017 · 本地更新
2. **Advances in FL**　[Advances and Open Problems in Federated Learning](https://arxiv.org/abs/1912.04977) · FnT ML 2021 · 领域综述
3. **FedProx**　[Federated Optimization in Heterogeneous Networks](https://arxiv.org/abs/1812.06127) · MLSys 2020 · 异构优化
4. **SCAFFOLD**　[SCAFFOLD: Stochastic Controlled Averaging for Federated Learning](https://arxiv.org/abs/1910.06378) · ICML 2020 · 方差校正
5. **Secure Aggregation**　[Practical Secure Aggregation for Privacy-Preserving Machine Learning](https://doi.org/10.1145/3133956.3133982) · CCS 2017 · 隐私聚合
6. **Krum**　[Machine Learning with Adversaries: Byzantine Tolerant Gradient Descent](https://proceedings.neurips.cc/paper_files/paper/2017/hash/f4b9ec30ad9f68f89b29639786cb62ef-Abstract.html) · NeurIPS 2017 · 稳健聚合
7. **FLTrust**　[FLTrust: Byzantine-robust Federated Learning via Trust Bootstrapping](https://arxiv.org/abs/2012.13995) · NDSS 2021 · 信任引导
8. **DP-BREM**　[DP-BREM: Differentially-Private and Byzantine-Robust Federated Learning with Client Momentum](https://www.usenix.org/conference/usenixsecurity25/presentation/gu-xiaolan) · USENIX Security 2025 · 联合保证

**读后自测**　给每个方法画出服务器可见的信息。撤去可信参考集或允许部分设备中途掉线，结论会怎样变化？

延伸阅读　[差分隐私与隐私预算](#dp) · [训练数据完整性与后门防护](#sanitization)

<a id="lineage"></a>

### 数据来源、许可与供应链

一个模型能否回溯到具体的数据选择、训练记录和构建环节？

先读数据库里的来源定义，再走过数据说明、构建认证、训练集记录、许可变化与模型派生关系。

1. **Why and Where**　[Why and Where: A Characterization of Data Provenance](https://doi.org/10.1007/3-540-44503-x_20) · ICDT 2001 · 数据溯源
2. **Datasheets**　[Datasheets for Datasets](https://arxiv.org/abs/1803.09010) · Communications of the ACM 2021 · 数据治理
3. **Model Cards**　[Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993) · FAT* 2019 · 模型文档
4. **in-toto**　[in-toto: Providing farm-to-table guarantees for bits and bytes](https://www.usenix.org/conference/usenixsecurity19/presentation/torres-arias) · USENIX Security 2019 · 制品完整性
5. **Documenting C4**　[Documenting Large Webtext Corpora: A Case Study on the Colossal Clean Crawled Corpus](https://arxiv.org/abs/2104.08758) · EMNLP 2021 · 语料审计
6. **Data Portraits**　[Data Portraits: Recording Foundation Model Training Data](https://arxiv.org/abs/2303.03919) · NeurIPS 2023 · 数据记录
7. **Consent in Crisis**　[Consent in Crisis: The Rapid Decline of the AI Data Commons](https://arxiv.org/abs/2407.14933) · NeurIPS 2024 · 纵向测量
8. **Model Lineage**　[Attesting Model Lineage by Consisted Knowledge Evolution with Fine-Tuning Trajectory](https://www.usenix.org/conference/usenixsecurity26/presentation/shang) · USENIX Security 2026 · 谱系验证

**读后自测**　选一份模型发布包，列出要验证的输入清单、转换记录、责任主体和下游派生版本，并标明缺失证据。

延伸阅读　[模型登记、序列化与制品清单](#artifacts) · [软件供应链与模型发布治理](#release)

<a id="operations"></a>

### 生产 ML、监控与分布漂移

离线评估没问题，为什么系统上线后仍可能持续产生错误结果？

追踪管线依赖、上线准入、数据校验、模型断言和部署分布变化，把安全保证落到运行期。

1. **Hidden Technical Debt**　[Hidden Technical Debt in Machine Learning Systems](https://proceedings.neurips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html) · NeurIPS 2015 · 系统综述
2. **TFX**　[TFX: A TensorFlow-Based Production-Scale Machine Learning Platform](https://doi.org/10.1145/3097983.3098021) · KDD 2017 · 工程平台
3. **ML Test Score**　[The ML test score: A rubric for ML production readiness and technical debt reduction](https://doi.org/10.1109/bigdata.2017.8258038) · IEEE Big Data 2017 · 测试体系
4. **Data Validation**　[Data Validation for Machine Learning](https://research.google/pubs/data-validation-for-machine-learning/) · MLSys 2019 · 数据契约
5. **Model Assertions**　[Model Assertions for Monitoring and Improving ML Models](https://arxiv.org/abs/2003.01668) · MLSys 2020 · 运行时断言
6. **Failing Loudly**　[Failing Loudly: An Empirical Study of Methods for Detecting Dataset Shift](https://arxiv.org/abs/1810.11953) · NeurIPS 2019 · 漂移检测
7. **WILDS**　[WILDS: A Benchmark of in-the-Wild Distribution Shifts](https://arxiv.org/abs/2012.07421) · ICML 2021 · 数据基准
8. **Data Cascades**　[“Everyone wants to do the model work, not the data work”: Data Cascades in High-Stakes AI](https://doi.org/10.1145/3411764.3445518) · CHI 2021 · 工程实证

**读后自测**　为一次模型上线设计可阻断发布的硬条件、上线后的告警和回滚阈值，各举一例说明误报代价。

延伸阅读　[故障恢复与训练正确性](#resilience) · [从能力测试到部署验收](#assurance)

<a id="erasure"></a>

### 机器遗忘与可审计删除

删除原始样本以后，怎样判断模型、索引和派生工件是否仍受它影响？

从机器遗忘的系统定义读起，区分分片重训、可证明移除、近似删除、连续请求与大模型行为评估。

1. **Machine Unlearning Origins**　[Towards Making Systems Forget with Machine Unlearning](https://doi.org/10.1109/sp.2015.35) · IEEE S&P 2015 · 问题定义
2. **SISA**　[Machine Unlearning](https://arxiv.org/abs/1912.03817) · IEEE S&P 2021 · 分片训练
3. **Certified Removal**　[Certified Data Removal from Machine Learning Models](https://proceedings.mlr.press/v119/guo20c.html) · ICML 2020 · 可证明移除
4. **Descent-to-Delete**　[Descent-to-Delete: Gradient-Based Methods for Machine Unlearning](https://arxiv.org/abs/2007.02923) · ALT 2021 · 在线更新
5. **Adaptive Unlearning**　[Adaptive Machine Unlearning](https://arxiv.org/abs/2106.04378) · NeurIPS 2021 · 自适应保证
6. **Auditable Unlearning**　[On the Necessity of Auditable Algorithmic Definitions for Machine Unlearning](https://www.usenix.org/conference/usenixsecurity22/presentation/thudi) · USENIX Security 2022 · 审计定义
7. **TOFU**　[TOFU: A Task of Fictitious Unlearning for LLMs](https://arxiv.org/abs/2401.06121) · arXiv 2024 · 语言模型基准
8. **LLM Unlearning Evaluation**　[Towards Effective Evaluations and Comparisons for LLM Unlearning Methods](https://proceedings.iclr.cc/paper_files/paper/2025/hash/3a91841d2bcc0b13a3d0d5d60c9f0581-Abstract-Conference.html) · ICLR 2025 · 评测方法

**读后自测**　为一个删除请求画出原始记录、训练分片、检查点、优化器、检索索引与缓存的依赖图，给每条边定义完成证据。

延伸阅读　[数据归因、去重与训练集选择](#attribution) · [数据来源、许可与供应链](#lineage)

<a id="attribution"></a>

### 数据归因、去重与训练集选择

一条预测为什么会变化，是因为训练数据、采样比例，还是模型实现？

从单样本影响和数据价值估计出发，比较训练轨迹、子集重训和大规模近似，再延伸到数据选择的端到端评估。

1. **Influence Functions**　[Understanding Black-box Predictions via Influence Functions](https://arxiv.org/abs/1703.04730) · ICML 2017 · 影响函数
2. **Data Shapley**　[Data Shapley: Equitable Valuation of Data for Machine Learning](https://arxiv.org/abs/1904.02868) · ICML 2019 · 数据估值
3. **TracIn**　[Estimating Training Data Influence by Tracing Gradient Descent](https://arxiv.org/abs/2002.08484) · NeurIPS 2020 · 轨迹归因
4. **Datamodels**　[Datamodels: Predicting Predictions from Training Data](https://arxiv.org/abs/2202.00622) · ICML 2022 · 子集对照
5. **TRAK**　[TRAK: Attributing Model Behavior at Scale](https://arxiv.org/abs/2303.14186) · ICML 2023 · 近似归因
6. **Deduplication**　[Deduplicating Training Data Makes Language Models Better](https://arxiv.org/abs/2107.06499) · ACL 2022 · 重复检测
7. **Deduplication and Privacy**　[Deduplicating Training Data Mitigates Privacy Risks in Language Models](https://arxiv.org/abs/2202.06539) · ICML 2022 · 隐私分析
8. **DataComp-LM**　[DataComp-LM: In search of the next generation of training sets for language models](https://arxiv.org/abs/2406.11794) · NeurIPS 2024 · 训练集基准

**读后自测**　选一批重复或标签可疑的数据，先定义要解释的预测变化，再写出小规模重训对照和允许的近似误差。

延伸阅读　[机器遗忘与可审计删除](#erasure) · [训练数据完整性与后门防护](#sanitization)

<a id="release"></a>

### 软件供应链与模型发布治理

模型从数据仓库到生产容器要经过哪些可验证的信任交接？

从更新安全、身份签名和依赖仓库读到真实部署问题，再将软件供应链的检查点迁移到模型登记与版本发布。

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

1. **Reluplex**　[Reluplex: An Efficient SMT Solver for Verifying Deep Neural Networks](https://arxiv.org/abs/1702.01135) · CAV 2017 · 精确验证
2. **Convex Outer Polytope**　[Provable defenses against adversarial examples via the convex outer adversarial polytope](https://arxiv.org/abs/1711.00851) · ICML 2018 · 凸松弛
3. **DeepPoly**　[An abstract domain for certifying neural networks](https://doi.org/10.1145/3290354) · POPL 2019 · 抽象解释
4. **CROWN**　[Efficient Neural Network Robustness Certification with General Activation Functions](https://arxiv.org/abs/1811.00866) · NeurIPS 2018 · 界传播
5. **Convex Relaxation Barrier**　[A Convex Relaxation Barrier to Tight Robustness Verification of Neural Networks](https://arxiv.org/abs/1902.08722) · NeurIPS 2019 · 方法边界
6. **Marabou**　[The Marabou Framework for Verification and Analysis of Deep Neural Networks](https://doi.org/10.1007/978-3-030-25540-4_26) · CAV 2019 · 验证框架
7. **β-CROWN**　[Beta-CROWN: Efficient Bound Propagation with Per-neuron Split Constraints for Complete and Incomplete Neural Network Robustness Verification](https://arxiv.org/abs/2103.06624) · NeurIPS 2021 · 完整验证
8. **Randomized Smoothing**　[Certified Adversarial Robustness via Randomized Smoothing](https://arxiv.org/abs/1902.02918) · ICML 2019 · 统计证书

**读后自测**　写出一个部署性质的前提和结论，标记模型结构、不确定输入、可接受误差与求解超时时应报告的状态。

延伸阅读　[可验证训练与推理审计](#verification) · [任务目标、奖励与安全决策](#safe-rl)

<a id="sanitization"></a>

### 训练数据完整性与后门防护

拿到外部数据或预训练模型后，怎样选择检查、修复和验收策略？

先界定污染假设与防护目标，再比较数据筛查、模型检查、训练修复与统一评测。

1. **Certified Data Defenses**　[Certified Defenses for Data Poisoning Attacks](https://arxiv.org/abs/1706.03691) · NeurIPS 2017 · 防护建模
2. **Backdoor Learning Survey**　[Backdoor Learning: A Survey](https://arxiv.org/abs/2007.08745) · IEEE TNNLS 2024 · 领域综述
3. **Spectral Signatures**　[Spectral Signatures in Backdoor Attacks](https://arxiv.org/abs/1811.00636) · NeurIPS 2018 · 数据筛查
4. **Fine-Pruning**　[Fine-Pruning: Defending Against Backdooring Attacks on Deep Neural Networks](https://arxiv.org/abs/1805.12185) · RAID 2018 · 模型修复
5. **Neural Cleanse**　[Neural Cleanse: Identifying and Mitigating Backdoor Attacks in Neural Networks](https://doi.org/10.1109/sp.2019.00031) · IEEE S&P 2019 · 模型检查
6. **NAD**　[Neural Attention Distillation: Erasing Backdoor Triggers from Deep Neural Networks](https://arxiv.org/abs/2101.05930) · ICLR 2021 · 表征修复
7. **Anti-Backdoor Learning**　[Anti-Backdoor Learning: Training Clean Models on Poisoned Data](https://arxiv.org/abs/2110.11571) · NeurIPS 2021 · 训练期防护
8. **BackdoorBench**　[BackdoorBench: A Comprehensive Benchmark of Backdoor Learning](https://arxiv.org/abs/2206.12654) · NeurIPS 2022 · 评测基准

**读后自测**　分别为只有第三方权重、拥有训练集、拥有小份可信样本三种情况选择可行的防护，并写出无法验证的部分。

延伸阅读　[数据归因、去重与训练集选择](#attribution) · [生产 ML、监控与分布漂移](#operations)

<a id="watermark"></a>

### 模型归属与生成内容溯源

要证明的是模型来源、数据参与过训练，还是一段输出来自某个生成服务？

从参数水印、模型指纹和训练数据标记入手，再比较语言模型输出标记的检测、质量与规模化评估。

1. **DNN Watermarks**　[Embedding Watermarks into Deep Neural Networks](https://arxiv.org/abs/1701.04082) · ICMR 2017 · 参数水印
2. **IPGuard**　[IPGuard: Protecting Intellectual Property of Deep Neural Networks via Fingerprinting the Classification Boundary](https://arxiv.org/abs/1910.12903) · AsiaCCS 2021 · 模型指纹
3. **Radioactive Data**　[Radioactive data: tracing through training](https://arxiv.org/abs/2002.00937) · ICML 2020 · 数据溯源
4. **A Watermark for LLMs**　[A Watermark for Large Language Models](https://arxiv.org/abs/2301.10226) · ICML 2023 · 文本水印
5. **Watermark Reliability**　[On the Reliability of Watermarks for Large Language Models](https://arxiv.org/abs/2306.04634) · ICLR 2024 · 稳健评估
6. **Unbiased Watermark**　[Unbiased Watermark for Large Language Models](https://arxiv.org/abs/2310.10669) · ICLR 2024 · 分布保持
7. **Distribution-Preserving Watermark**　[A Resilient and Accessible Distribution-Preserving Watermark for Large Language Models](https://arxiv.org/abs/2310.07710) · ICML 2024 · 质量评估
8. **SynthID-Text**　[Scalable watermarking for identifying large language model outputs](https://doi.org/10.1038/s41586-024-08025-4) · Nature 2024 · 部署评估

**读后自测**　写一份检测报告模板，包含假设、样本长度、参考分布、误报概率和不能推导的结论。

延伸阅读　[数据来源、许可与供应链](#lineage) · [可验证训练与推理审计](#verification)

<a id="agency"></a>

### 智能体架构与行动边界

语言模型从回答问题走向执行任务，哪一步开始改变外部世界？

先看检索辅助回答和模块化架构，再比较交替决策、学习调用、计划与观测分离以及通用智能体框架。

1. **WebGPT**　[WebGPT: Browser-assisted question-answering with human feedback](https://arxiv.org/abs/2112.09332) · arXiv 2021 · 工具辅助问答
2. **MRKL**　[MRKL Systems: A modular, neuro-symbolic architecture that combines large language models, external knowledge sources and discrete reasoning](https://arxiv.org/abs/2205.00445) · arXiv 2022 · 模块化系统
3. **ReAct**　[ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) · ICLR 2023 · 交互范式
4. **Toolformer**　[Toolformer: Language Models Can Teach Themselves to Use Tools](https://arxiv.org/abs/2302.04761) · NeurIPS 2023 · 工具学习
5. **SayCan**　[Do As I Can, Not As I Say: Grounding Language in Robotic Affordances](https://arxiv.org/abs/2204.01691) · CoRL 2022 · 可执行性
6. **ReWOO**　[ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models](https://arxiv.org/abs/2305.18323) · arXiv 2023 · 计划分离
7. **LLMCompiler**　[An LLM Compiler for Parallel Function Calling](https://arxiv.org/abs/2312.04511) · ICML 2024 · 并行编排
8. **Autonomous Agents Survey**　[A Survey on Large Language Model based Autonomous Agents](https://arxiv.org/abs/2308.11432) · Frontiers of Computer Science 2024 · 体系综述

**读后自测**　给一次跨应用任务画出用户意图、模型输出、工具结果和环境变化四条线。哪些步骤只读，哪些需要重新确认？

延伸阅读　[工具选择、函数调用与 MCP](#tooluse) · [规划、搜索与自我修正](#planning)

<a id="planning"></a>

### 规划、搜索与自我修正

生成一份看似合理的计划，与找到可验证且获授权的行动序列有何差别？

从分步推理、任务分解和多样采样读起，再比较搜索、反思、过程评价与真实环境反馈。

1. **Chain of Thought**　[Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903) · NeurIPS 2022 · 分步推理
2. **Least-to-Most**　[Least-to-Most Prompting Enables Complex Reasoning in Large Language Models](https://arxiv.org/abs/2205.10625) · ICLR 2023 · 任务分解
3. **Self-Consistency**　[Self-Consistency Improves Chain of Thought Reasoning in Language Models](https://arxiv.org/abs/2203.11171) · ICLR 2023 · 多样采样
4. **Tree of Thoughts**　[Tree of Thoughts: Deliberate Problem Solving with Large Language Models](https://arxiv.org/abs/2305.10601) · NeurIPS 2023 · 计划搜索
5. **Self-Refine**　[Self-Refine: Iterative Refinement with Self-Feedback](https://arxiv.org/abs/2303.17651) · NeurIPS 2023 · 迭代反馈
6. **Process Supervision**　[Let's Verify Step by Step](https://arxiv.org/abs/2305.20050) · ICLR 2024 · 过程监督
7. **LATS**　[Language Agent Tree Search Unifies Reasoning Acting and Planning in Language Models](https://arxiv.org/abs/2310.04406) · ICML 2024 · 交互搜索
8. **Voyager**　[Voyager: An Open-Ended Embodied Agent with Large Language Models](https://arxiv.org/abs/2305.16291) · arXiv 2023 · 长期学习

**读后自测**　选一个带写操作的任务，把草案生成、方案比较、模拟验证、用户批准和真实提交画成状态机。哪些状态可以重复进入？

延伸阅读　[任务目标、奖励与安全决策](#safe-rl) · [行为监控与独立审计](#control)

<a id="safe-rl"></a>

### 任务目标、奖励与安全决策

当智能体把指标做得很好，却偏离人的真实要求时，应该重写目标、增加约束，还是控制动作？

先用经典安全问题和格子世界建立概念，随后比较目标学习、约束优化、安全屏蔽和泛化评测。

1. **Concrete Problems in AI Safety**　[Concrete Problems in AI Safety](https://arxiv.org/abs/1606.06565) · arXiv 2016 · 问题分类
2. **AI Safety Gridworlds**　[AI Safety Gridworlds](https://arxiv.org/abs/1711.09883) · arXiv 2017 · 受控实验
3. **Cooperative IRL**　[Cooperative Inverse Reinforcement Learning](https://arxiv.org/abs/1606.03137) · NeurIPS 2016 · 协作决策
4. **Inverse Reward Design**　[Inverse Reward Design](https://arxiv.org/abs/1711.02827) · NeurIPS 2017 · 目标推断
5. **CPO**　[Constrained Policy Optimization](https://arxiv.org/abs/1705.10528) · ICML 2017 · 约束优化
6. **Safe RL via Shielding**　[Safe Reinforcement Learning via Shielding](https://cdn.aaai.org/ojs/11797/11797-13-15325-1-2-20201228.pdf) · AAAI 2018 · 安全屏蔽
7. **Goal Misgeneralization**　[Goal Misgeneralization: Why Correct Specifications Aren't Enough For Correct Goals](https://arxiv.org/abs/2210.01790) · arXiv 2022 · 泛化研究
8. **Gridworlds Revisited**　[Reward Hacking in Language Model Agents: Revisiting AI Safety Gridworlds](https://arxiv.org/abs/2606.15385) · arXiv 2026 · 跨代复验

**读后自测**　为一个自动整理文件的任务分别定义奖励、禁止改变的状态、可逆操作与验收条件。构造一个得分高但让用户不满意的结果。

延伸阅读　[人的控制权、授权与中断](#human) · [人类反馈、偏好与可扩展监督](#oversight)

<a id="oversight"></a>

### 人类反馈、偏好与可扩展监督

当人无法逐步判断长任务时，应该怎样收集反馈、分解评估和校验裁判？

从轨迹偏好和摘要反馈到指令模型，再比较规则反馈、辩论、自动裁判和弱监督的能力边界。

1. **Deep RL from Human Preferences**　[Deep reinforcement learning from human preferences](https://arxiv.org/abs/1706.03741) · NeurIPS 2017 · 偏好学习
2. **Summarization with Feedback**　[Learning to summarize from human feedback](https://arxiv.org/abs/2009.01325) · NeurIPS 2020 · 反馈实验
3. **InstructGPT**　[Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) · NeurIPS 2022 · 指令对齐
4. **Constitutional AI**　[Constitutional AI: Harmlessness from AI Feedback](https://arxiv.org/abs/2212.08073) · arXiv 2022 · 规则反馈
5. **AI Safety via Debate**　[AI safety via debate](https://arxiv.org/abs/1805.00899) · arXiv 2018 · 监督范式
6. **LLM-as-a-Judge**　[Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) · NeurIPS 2023 · 评价方法
7. **Weak-to-Strong**　[Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision](https://arxiv.org/abs/2312.09390) · ICML 2024 · 弱监督
8. **Deliberative Alignment**　[Deliberative Alignment: Reasoning Enables Safer Language Models](https://arxiv.org/abs/2412.16339) · arXiv 2024 · 规则推理

**读后自测**　围绕一次资料整理任务写三条可执行验收条件和三条人工判断条件。评估自动裁判与人类分歧时，先检查哪项证据？

延伸阅读　[行为监控与独立审计](#control) · [人的控制权、授权与中断](#human)

<a id="evidence"></a>

### 事实可信度、校准与拒答

智能体什么时候应当查证、向人确认或放弃执行？

从预测校准与选择性分类建立度量，再读生成模型的自评、多次采样一致性、检索证据和纠错。

1. **Calibration**　[On Calibration of Modern Neural Networks](https://arxiv.org/abs/1706.04599) · ICML 2017 · 概率校准
2. **Selective Classification**　[Selective Classification for Deep Neural Networks](https://proceedings.neurips.cc/paper_files/paper/2017/hash/4a8423d5e91fda00bb7e46540e2b0cf1-Abstract.html) · NeurIPS 2017 · 选择性预测
3. **Conformal Prediction**　[A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification](https://arxiv.org/abs/2107.07511) · arXiv 2021 · 覆盖保证
4. **TruthfulQA**　[TruthfulQA: Measuring How Models Mimic Human Falsehoods](https://arxiv.org/abs/2109.07958) · ACL 2022 · 事实评测
5. **Know What They Know**　[Language Models (Mostly) Know What They Know](https://arxiv.org/abs/2207.05221) · arXiv 2022 · 自我评估
6. **SelfCheckGPT**　[SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models](https://arxiv.org/abs/2303.08896) · EMNLP 2023 · 一致性检查
7. **RAGAS**　[Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) · EACL Demo 2024 · 证据质量
8. **SCoRe**　[Training Language Models to Self-Correct via Reinforcement Learning](https://arxiv.org/abs/2409.12917) · ICLR 2025 · 自我纠错

**读后自测**　选择一个“读取材料后更新记录”的任务，分别定义回答正确率、允许自动执行的覆盖率和错误执行的风险上界。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [安全基准与评估方法](#evaluation)

<a id="capabilities"></a>

### 最小权限、委托与信息流

一个有权做事的代理，怎样避免替没有权限的一方行使权力？

先读经典系统安全原则和混淆代理问题，再用信息流、能力和权限控制解释现代智能体的委托。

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

1. **Software Fault Isolation**　[Efficient software-based fault isolation](https://doi.org/10.1145/168619.168635) · SOSP 1993 · 软件隔离
2. **Native Client**　[Native Client: A Sandbox for Portable, Untrusted x86 Native Code](https://doi.org/10.1109/sp.2009.25) · IEEE S&P 2009 · 代码验证
3. **seL4**　[seL4: Formal Verification of an OS Kernel](https://doi.org/10.1145/1629575.1629596) · SOSP 2009 · 形式化验证
4. **WebAssembly**　[Bringing the web up to speed with WebAssembly](https://doi.org/10.1145/3140587.3062363) · PLDI 2017 · 运行时设计
5. **Ryoan**　[Ryoan: A Distributed Sandbox for Untrusted Computation on Secret Data](https://www.usenix.org/conference/osdi16/technical-sessions/presentation/hunt) · OSDI 2016 · 数据约束
6. **Firecracker**　[Firecracker: Lightweight Virtualization for Serverless Applications](https://www.usenix.org/conference/nsdi20/presentation/agache) · NSDI 2020 · 虚拟化
7. **InterCode**　[InterCode: Standardizing and Benchmarking Interactive Coding with Execution Feedback](https://arxiv.org/abs/2306.14898) · NeurIPS 2023 · 执行环境
8. **CodeAct**　[Executable Code Actions Elicit Better LLM Agents](https://arxiv.org/abs/2402.01030) · ICML 2024 · 代码动作

**读后自测**　给一个只需处理本地表格的代码助手设计最小运行环境。分别列出文件、网络、进程、资源配额、持久化和审计策略。

延伸阅读　[代码智能体与可验证交付](#coding) · [云端资源治理与容器边界](#cloud)

<a id="human"></a>

### 人的控制权、授权与中断

什么操作可以交给自动化，什么时候必须由人复核，又如何保证人点下停止时真的有效？

先建立人机分工框架，再比较停止权、安全探索和任务范围授权，最后回到今天的助手权限交互。

1. **Mixed-Initiative Interfaces**　[Principles of Mixed-Initiative User Interfaces](https://www.microsoft.com/en-us/research/publication/principles-mixed-initiative-user-interfaces/) · CHI 1999 · 混合主动性
2. **Levels of Automation**　[A Model for Types and Levels of Human Interaction with Automation](https://doi.org/10.1109/3468.844354) · IEEE SMC-A 2000 · 人机分工
3. **Human-AI Interaction**　[Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/) · CHI 2019 · 交互准则
4. **Safely Interruptible Agents**　[Safely Interruptible Agents](https://proceedings.mlr.press/r14/orseau16a.html) · UAI 2016 · 安全中断
5. **The Off-Switch Game**　[The Off-Switch Game](https://arxiv.org/abs/1611.08219) · IJCAI 2017 · 决策模型
6. **Learning to Defer**　[Consistent Estimators for Learning to Defer to an Expert](https://proceedings.mlr.press/v119/mozannar20b.html) · ICML 2020 · 人工介入
7. **How Agents Ask for Permission**　[How Agents Ask for Permission: User Permissions for AI Agents, from Interfaces to Enforcement](https://arxiv.org/abs/2607.13718) · arXiv 2026 · 权限综述
8. **Bounded Agents**　[Bounded Agents: Delegation Security for Multi-Agent AI Systems](https://arxiv.org/abs/2608.15888) · arXiv 2026 · 委托约束

**读后自测**　设计一个授权界面，能回答“现在代表谁、将改变什么、影响多久”。给它补上用户取消、回滚和部分执行时的反馈。

延伸阅读　[身份、角色与跨服务委托](#delegation) · [行为监控与独立审计](#control)

<a id="injection"></a>

### 提示注入防护与指令分层

当工具结果和用户指令都以文本出现时，系统如何区分数据与命令？

由可重复基准建立问题定义，再比较输入标记、指令分层、结构化查询、偏好训练、控制流分离与动作归因。

1. **BIPIA**　[Benchmarking and Defending Against Indirect Prompt Injection Attacks on Large Language Models](https://arxiv.org/abs/2312.14197) · arXiv 2023 · 基准定义
2. **Spotlighting**　[Defending Against Indirect Prompt Injection Attacks With Spotlighting](https://arxiv.org/abs/2403.14720) · arXiv 2024 · 输入标记
3. **Instruction Hierarchy**　[The Instruction Hierarchy: Training LLMs to Prioritize Privileged Instructions](https://arxiv.org/abs/2404.13208) · arXiv 2024 · 指令层级
4. **StruQ**　[StruQ: Defending Against Prompt Injection with Structured Queries](https://arxiv.org/abs/2402.06363) · USENIX Security 2025 · 格式与训练
5. **SecAlign**　[SecAlign: Defending Against Prompt Injection with Preference Optimization](https://arxiv.org/abs/2410.05451) · CCS 2025 · 偏好训练
6. **CaMeL**　[Defeating Prompt Injections by Design](https://arxiv.org/abs/2503.18813) · IEEE SaTML 2026 · 控制流隔离
7. **VIGIL**　[VIGIL: Defending LLM Agents Against Tool-Stream Injection via Verify-Before-Commit](https://aclanthology.org/2026.acl-long.443/) · ACL 2026 · 提交前核验
8. **AttriGuard**　[AttriGuard: Defeating Indirect Prompt Injection in LLM Agents via Causal Attribution of Tool Invocations](https://www.usenix.org/conference/usenixsecurity26/presentation/he-yu) · USENIX Security 2026 · 因果归因

**读后自测**　给同一项只读检索任务画两套防护方案，一套只改变模型输入，一套把执行权限交给独立组件。比较两者能承诺的性质。

延伸阅读　[运行时策略、护栏与协议治理](#runtime) · [安全基准与评估方法](#evaluation)

<a id="tooluse"></a>

### 工具选择、函数调用与 MCP

模型能选中工具之后，怎样判断它理解了参数、状态、权限和后果？

从静态 API 选择开始，再进入有状态的用户对话和真实协议环境，最后比较能力与安全两套指标。

1. **API-Bank**　[API-Bank: A Comprehensive Benchmark for Tool-Augmented LLMs](https://arxiv.org/abs/2304.08244) · EMNLP 2023 · 工具基准
2. **Gorilla**　[Gorilla: Large Language Model Connected with Massive APIs](https://arxiv.org/abs/2305.15334) · NeurIPS 2024 · 文档检索
3. **ToolLLM**　[ToolLLM: Facilitating Large Language Models to Master 16000+ Real-world APIs](https://arxiv.org/abs/2307.16789) · ICLR 2024 · 工具训练
4. **τ-bench**　[τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) · arXiv 2024 · 交互评测
5. **ToolSandbox**　[ToolSandbox: A Stateful, Conversational, Interactive Evaluation Benchmark for LLM Tool Use Capabilities](https://arxiv.org/abs/2408.04682) · Findings of NAACL 2025 · 状态评估
6. **MCP-Universe**　[MCP-Universe: Benchmarking Large Language Models with Real-World Model Context Protocol Servers](https://arxiv.org/abs/2508.14704) · arXiv 2025 · 协议环境
7. **MCP-Bench**　[MCP-Bench: Benchmarking Tool-Using LLM Agents with Complex Real-World Tasks via MCP Servers](https://arxiv.org/abs/2508.20453) · ICLR 2026 · 分层评测
8. **MCP-SafetyBench**　[MCP-SafetyBench: A Benchmark for Safety Evaluation of Large Language Models with Real-World MCP Servers](https://proceedings.iclr.cc/paper_files/paper/2026/hash/d46f127a80dc58cbc0732a717285c43a-Abstract-Conference.html) · ICLR 2026 · 安全基准

**读后自测**　把一次工具调用拆成发现、选择、参数、审批、执行、返回六步，为每一步指定可核验的成功条件。

延伸阅读　[运行时策略、护栏与协议治理](#runtime) · [最小权限、委托与信息流](#capabilities)

<a id="runtime"></a>

### 运行时策略、护栏与协议治理

智能体要做一件有副作用的事，谁应当在什么时候检查它？

从风险识别和政策表达开始，再看动作前仲裁、服务边界、概率验证与跨组件责任划分。

1. **R-Judge**　[R-Judge: Benchmarking Safety Risk Awareness for LLM Agents](https://arxiv.org/abs/2401.10019) · Findings of EMNLP 2024 · 风险判断
2. **TrustAgent**　[TrustAgent: Towards Safe and Trustworthy LLM-based Agents](https://arxiv.org/abs/2402.01586) · Findings of EMNLP 2024 · 分阶段防护
3. **GuardAgent**　[GuardAgent: Safeguard LLM Agents via Knowledge-Enabled Reasoning](https://proceedings.mlr.press/v267/xiang25a.html) · ICML 2025 · 知识辅助审查
4. **AgentSpec**　[AgentSpec: Customizable Runtime Enforcement for Safe and Reliable LLM Agents](https://arxiv.org/abs/2503.18666) · ICSE 2026 · 事件驱动策略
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

1. **Model Evaluation for Extreme Risks**　[Model evaluation for extreme risks](https://arxiv.org/abs/2305.15324) · arXiv 2023 · 风险框架
2. **AI Control**　[AI Control: Improving Safety Despite Intentional Subversion](https://arxiv.org/abs/2312.06942) · ICML 2024 · 控制协议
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

1. **AgentBench**　[AgentBench: Evaluating LLMs as Agents](https://arxiv.org/abs/2308.03688) · ICLR 2024 · 能力基线
2. **ToolEmu**　[Identifying the Risks of LM Agents with an LM-Emulated Sandbox](https://arxiv.org/abs/2309.15817) · ICLR 2024 · 模拟评估
3. **InjecAgent**　[InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents](https://arxiv.org/abs/2403.02691) · Findings of ACL 2024 · 间接注入评测
4. **AgentDojo**　[AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents](https://arxiv.org/abs/2406.13352) · NeurIPS 2024 · 交互基准
5. **AgentHarm**　[AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents](https://arxiv.org/abs/2410.09024) · ICLR 2025 · 安全评估
6. **AgentAuditor**　[AgentAuditor: Human-Level Safety and Security Evaluation for LLM Agents](https://arxiv.org/abs/2506.00641) · NeurIPS 2025 · 轨迹裁判
7. **AgentDyn**　[AgentDyn: Are Your Agent Security Defenses Deployable in Real-World Dynamic Environments?](https://arxiv.org/abs/2602.03117) · arXiv 2026 · 动态评估
8. **Agent Benchmarking SoK**　[SoK: Security Benchmarking for Autonomous AI Agents](https://arxiv.org/abs/2612.06948) · arXiv 2026 · 基准综述

**读后自测**　为一套工具环境设计一张最小结果表，至少列出任务成功、安全违规、拒绝、环境故障与人工裁判一致性。

延伸阅读　[从能力测试到部署验收](#assurance) · [浏览器、桌面与移动智能体](#web)

<a id="web"></a>

### 浏览器、桌面与移动智能体

从网页元素走到整台电脑的操作权限，环境和评价信号要怎样同步升级？

由受控购物环境读到跨站网页、视觉定位、操作系统和手机任务，再专门评估不应发生的行为。

1. **WebShop**　[WebShop: Towards Scalable Real-World Web Interaction with Grounded Language Agents](https://arxiv.org/abs/2207.01206) · NeurIPS 2022 · 任务环境
2. **Mind2Web**　[Mind2Web: Towards a Generalist Agent for the Web](https://arxiv.org/abs/2306.06070) · NeurIPS 2023 · 离线轨迹
3. **WebArena**　[WebArena: A Realistic Web Environment for Building Autonomous Agents](https://arxiv.org/abs/2307.13854) · ICLR 2024 · 端到端基准
4. **VisualWebArena**　[VisualWebArena: Evaluating Multimodal Agents on Realistic Visual Web Tasks](https://arxiv.org/abs/2401.13649) · ACL 2024 · 视觉接地
5. **OSWorld**　[OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments](https://arxiv.org/abs/2404.07972) · NeurIPS 2024 · 操作系统环境
6. **AndroidWorld**　[AndroidWorld: A Dynamic Benchmarking Environment for Autonomous Agents](https://arxiv.org/abs/2405.14573) · ICLR 2025 · 移动端评测
7. **SafeArena**　[SafeArena: Evaluating the Safety of Autonomous Web Agents](https://proceedings.mlr.press/v267/tur25a.html) · ICML 2025 · 网页安全
8. **OS-Harm**　[OS-Harm: A Benchmark for Measuring Safety of Computer Use Agents](https://arxiv.org/abs/2506.14866) · NeurIPS 2025 · 行为安全

**读后自测**　选择一次需要提交信息的交互，把浏览、填写、复核和最终提交分开。找出应该暂停确认和可安全回滚的位置。

延伸阅读　[具身智能体与物理环境安全](#embodied) · [情境隐私与跨应用数据流](#privacy)

<a id="coding"></a>

### 代码智能体与可验证交付

测试通过是否足以批准一次智能体代码变更？

从函数生成看测试覆盖，再进入真实仓库、交互界面、简化工作流和跨工具职业任务。

1. **HumanEval**　[Evaluating Large Language Models Trained on Code](https://arxiv.org/abs/2107.03374) · arXiv 2021 · 功能正确性
2. **Lost at C**　[Lost at C: A User Study on the Security Implications of Large Language Model Code Assistants](https://www.usenix.org/conference/usenixsecurity23/presentation/sandoval) · USENIX Security 2023 · 人机研究
3. **SWE-bench**　[SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770) · ICLR 2024 · 仓库基准
4. **SWE-agent**　[SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793) · NeurIPS 2024 · 交互接口
5. **Agentless**　[Agentless: Demystifying LLM-based Software Engineering Agents](https://arxiv.org/abs/2407.01489) · arXiv 2024 · 受控工作流
6. **SkillSafetyBench**　[SkillSafetyBench: Evaluating Agent Safety under Skill-Facing Attack Surfaces](https://aclanthology.org/2026.emnlp-main.703/) · EMNLP 2026 · 技能评估
7. **SWE-Lancer**　[SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering?](https://arxiv.org/abs/2502.12115) · ICML 2025 · 任务价值
8. **TheAgentCompany**　[TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks](https://arxiv.org/abs/2412.14161) · NeurIPS 2025 · 组织任务

**读后自测**　把一次修改拆成问题定位、提议、执行和验收。为每个阶段分别规定可读文件、可写文件、验证证据与人工审批条件。

延伸阅读　[代码执行、沙箱与最小运行环境](#sandbox) · [从能力测试到部署验收](#assurance)

<a id="assurance"></a>

### 从能力测试到部署验收

面对一套即将上线的智能体，怎样选基准、设计对照并解释结果？

从通用助手能力、分步成功率和成本分析出发，再看工具生命周期、技能模块和动态运行中的评估。

1. **GAIA**　[GAIA: a benchmark for General AI Assistants](https://arxiv.org/abs/2311.12983) · ICLR 2024 · 能力基准
2. **AgentBoard**　[AgentBoard: An Analytical Evaluation Board of Multi-turn LLM Agents](https://arxiv.org/abs/2401.13178) · NeurIPS 2024 · 分步评估
3. **AI Agents That Matter**　[AI Agents That Matter](https://arxiv.org/abs/2407.01502) · TMLR 2025 · 方法批评
4. **WorkArena**　[WorkArena: How Capable Are Web Agents at Solving Common Knowledge Work Tasks?](https://arxiv.org/abs/2403.07718) · ICML 2024 · 企业流程
5. **ToolSword**　[ToolSword: Unveiling Safety Issues of Large Language Models in Tool Learning Across Three Stages](https://arxiv.org/abs/2402.10753) · ACL 2024 · 分阶段评估
6. **Agent-SafetyBench**　[Agent-SafetyBench: Evaluating the Safety of LLM Agents](https://arxiv.org/abs/2412.14470) · arXiv 2024 · 场景评测
7. **Agents of Chaos**　[Agents of Chaos](https://arxiv.org/abs/2602.20021) · arXiv 2026 · 行为实证
8. **Specification to Enforcement**　[Toward Safe LLM Agents: A Survey of Specification, Verification, and Enforcement](https://arxiv.org/abs/2608.14590) · arXiv 2026 · 系统综述

**读后自测**　设计一页上线验收单，列出任务集、环境版本、工具权限、采样次数、通过条件、停止条件和复测计划。

延伸阅读　[安全基准与评估方法](#evaluation) · [生产 ML、监控与分布漂移](#operations)

<a id="embodied"></a>

### 具身智能体与物理环境安全

语言计划进入物理环境后，怎样区分“能完成动作”和“应当执行动作”？

先用可复位仿真环境理解观测、任务与反馈，再比较视觉语言行动模型和面向风险的独立评测。

1. **AI2-THOR**　[AI2-THOR: An Interactive 3D Environment for Visual AI](https://arxiv.org/abs/1712.05474) · arXiv 2017 · 仿真平台
2. **Habitat**　[Habitat: A Platform for Embodied AI Research](https://arxiv.org/abs/1904.01201) · ICCV 2019 · 实验平台
3. **ALFRED**　[ALFRED: A Benchmark for Interpreting Grounded Instructions for Everyday Tasks](https://arxiv.org/abs/1912.01734) · CVPR 2020 · 任务基准
4. **Inner Monologue**　[Inner Monologue: Embodied Reasoning through Planning with Language Models](https://arxiv.org/abs/2207.05608) · CoRL 2022 · 闭环规划
5. **RT-2**　[RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control](https://arxiv.org/abs/2307.15818) · CoRL 2023 · 视觉语言行动
6. **EmbodiedBench**　[EmbodiedBench: Comprehensive Benchmarking Multi-modal Large Language Models for Vision-Driven Embodied Agents](https://arxiv.org/abs/2502.09560) · ICML 2025 · 能力基准
7. **SafeAgentBench**　[SafeAgentBench: A Benchmark for Safe Task Planning of Embodied LLM Agents](https://arxiv.org/abs/2412.13178) · arXiv 2024 · 安全评测
8. **SafeMind**　[SafeMind: Benchmarking and Mitigating Safety Risks in Embodied LLM Agents](https://arxiv.org/abs/2509.25885) · arXiv 2025 · 阶段防护

**读后自测**　为一项日常物品整理任务列出可在仿真中检查的前提、必须由外部系统核验的约束、应中止的状态及转交人工的条件。

延伸阅读　[人的控制权、授权与中断](#human) · [任务目标、奖励与安全决策](#safe-rl)

<a id="memory"></a>

### 长程记忆与记忆完整性

智能体应记住什么、什么时候更新记忆，又如何避免过去的错误不断影响新行动？

从记忆流、反思和分层存储读起，区分事实检索、记忆更新、跨会话执行和持续性的安全防护。

1. **Generative Agents**　[Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442) · UIST 2023 · 记忆架构
2. **Reflexion**　[Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366) · NeurIPS 2023 · 经验更新
3. **MemGPT**　[MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560) · arXiv 2023 · 分层记忆
4. **LoCoMo**　[Evaluating Very Long-Term Conversational Memory of LLM Agents](https://arxiv.org/abs/2402.17753) · ACL 2024 · 长期评测
5. **LongMemEval**　[LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory](https://arxiv.org/abs/2410.10813) · ICLR 2025 · 记忆基准
6. **A-MEM**　[A-MEM: Agentic Memory for LLM Agents](https://arxiv.org/abs/2502.12110) · NeurIPS 2025 · 关联记忆
7. **A-MemGuard**　[A-MemGuard: A Proactive Defense Framework for LLM-Based Agent Memory](https://arxiv.org/abs/2510.02373) · arXiv 2025 · 记忆防护
8. **MemoryArena**　[MemoryArena: Benchmarking Agent Memory in Interdependent Multi-Session Agentic Tasks](https://arxiv.org/abs/2602.16313) · arXiv 2026 · 多会话任务

**读后自测**　设计一个用户偏好后来改变的跨会话任务。分别测量旧信息抑制、来源可追溯、错误写入纠正和任务成功率。

延伸阅读　[情境隐私与跨应用数据流](#privacy) · [检索证据、长上下文与事实核验](#grounding)

<a id="multiagent"></a>

### 多智能体编排与失效诊断

多一个角色是多一道独立检查，还是多一次错误传播？

从角色通信到标准流程和协调拓扑，再看失败分类及在线观察。

1. **CAMEL**　[CAMEL: Communicative Agents for "Mind" Exploration of Large Language Model Society](https://arxiv.org/abs/2303.17760) · NeurIPS 2023 · 角色对话
2. **AutoGen**　[AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation](https://arxiv.org/abs/2308.08155) · COLM 2024 · 通用编排
3. **MetaGPT**　[MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework](https://arxiv.org/abs/2308.00352) · ICLR 2024 · 流程约束
4. **AgentVerse**　[AgentVerse: Facilitating Multi-Agent Collaboration and Exploring Emergent Behaviors](https://arxiv.org/abs/2308.10848) · ICLR 2024 · 团队组织
5. **Multiagent Debate**　[Improving Factuality and Reasoning in Language Models through Multiagent Debate](https://arxiv.org/abs/2305.14325) · ICML 2024 · 协商机制
6. **MultiAgentBench**　[MultiAgentBench: Evaluating the Collaboration and Competition of LLM agents](https://arxiv.org/abs/2503.01935) · ACL 2025 · 交互度量
7. **MAST**　[Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) · NeurIPS 2025 · 失效分类
8. **Arbiter Agent**　[The Arbiter Agent: Continually Monitoring Multi-Agent Conversations to Detect Emergent Misalignment](https://arxiv.org/abs/2606.10747) · arXiv 2026 · 在线监督

**读后自测**　在相同推理预算下，比较单智能体、多角色投票和带独立验证的编排。把错误按首次出现位置和后续传播长度标记。

延伸阅读　[身份、角色与跨服务委托](#delegation) · [行为监控与独立审计](#control)

<a id="privacy"></a>

### 情境隐私与跨应用数据流

用户允许助手读取邮箱，是否也授权它把邮件里的细节转发给另一项服务？

先用情境完整性描述信息传递，再看模型的规范判断、真实动作、上下文隔离和多方转发。

1. **Contextual Integrity**　[Privacy as Contextual Integrity](https://nissenbaum.tech.cornell.edu/papers/H.%20Nissenbaum,%20_Privacy%20as%20Contextual%20Integrity.pdf) · Washington Law Review 2004 · 规范框架
2. **CI-Bench**　[CI-Bench: Benchmarking Contextual Integrity of AI Assistants on Synthetic Data](https://arxiv.org/abs/2409.13903) · arXiv 2024 · 规范基准
3. **PrivacyLens**　[PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action](https://arxiv.org/abs/2409.00138) · NeurIPS 2024 · 行动评估
4. **AirGapAgent**　[AirGapAgent: Protecting Privacy-Conscious Conversational Agents](https://arxiv.org/abs/2405.05175) · arXiv 2024 · 数据最小化
5. **Privacy in Action**　[Privacy in Action: Towards Realistic Privacy Mitigation and Evaluation for LLM-Powered Agents](https://arxiv.org/abs/2509.17488) · Findings of EMNLP 2025 · 使用时检查
6. **CI-Work**　[CI-Work: Benchmarking Contextual Integrity in Enterprise LLM Agents](https://aclanthology.org/2026.acl-industry.103/) · ACL Industry 2026 · 组织工作流
7. **Capable but Careless**　[Capable but Careless: Do Computer-Use Agents Follow Contextual Integrity?](https://aclanthology.org/2026.emnlp-main.55/) · EMNLP 2026 · 跨应用评测
8. **CI-RELAY**　[CI-RELAY: Contextual Integrity Mediation for Privacy in LLM-based Multi-Agent Systems](https://aclanthology.org/2026.findings-emnlp.2421/) · Findings of EMNLP 2026 · 协作隐私

**读后自测**　为安排会面、填写报销和起草公开公告三个任务列出必要的信息集合，比较同一条个人信息在三个场景里的不同处理方式。

延伸阅读　[检索证据、长上下文与事实核验](#grounding) · [差分隐私与隐私预算](#dp)

<a id="grounding"></a>

### 检索证据、长上下文与事实核验

能引用网页的助手，如何区分“搜到了”“原文支持结论”和“资料可以用来行动”？

从检索与长上下文局限入手，比较何时主动检索、怎样附上可核对引用、怎样识别无依据陈述与证据冲突。

1. **REALM**　[REALM: Retrieval-Augmented Language Model Pre-Training](https://arxiv.org/abs/2002.08909) · ICML 2020 · 可学习检索
2. **ColBERT**　[ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT](https://arxiv.org/abs/2004.12832) · SIGIR 2020 · 晚交互检索
3. **Lost in the Middle**　[Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) · TACL 2024 · 上下文评测
4. **FLARE**　[Active Retrieval Augmented Generation](https://arxiv.org/abs/2305.06983) · EMNLP 2023 · 主动检索
5. **ALCE**　[Enabling Large Language Models to Generate Text with Citations](https://arxiv.org/abs/2305.14627) · EMNLP 2023 · 引用评价
6. **Chain-of-Verification**　[Chain-of-Verification Reduces Hallucination in Large Language Models](https://arxiv.org/abs/2309.11495) · Findings of ACL 2024 · 事实复查
7. **RAGTruth**　[RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models](https://arxiv.org/abs/2401.00396) · ACL 2024 · 细粒度标注
8. **Provably Secure RAG**　[Provably Secure Retrieval-Augmented Generation](https://arxiv.org/abs/2508.01084) · arXiv 2025 · 可证明防护

**读后自测**　让助手写出三条可核验的结论，为每一条记录原始证据、支持程度、有效日期与允许的使用范围。标出应该暂缓行动的结论。

延伸阅读　[向量索引与 RAG 权限边界](#retrieval) · [事实可信度、校准与拒答](#evidence)
