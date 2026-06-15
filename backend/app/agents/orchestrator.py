from __future__ import annotations

from typing import Any

from pydantic import ValidationError

from app.models.analysis import AgentInsight, AnalysisResponse, CausalStep, LearningCard
from app.services.deepseek_client import DeepSeekClient, DeepSeekClientError


EDUCATION_WARNING = "本结果仅用于金融教育和研究，不构成买入、卖出或持有建议，也不替代个性化投资、法律或税务判断。"


class AnalysisOrchestrator:
    def __init__(self, deepseek_client: DeepSeekClient | None = None) -> None:
        self.deepseek_client = deepseek_client or DeepSeekClient()

    def analyze(self, question: str, use_deepseek: bool = True) -> AnalysisResponse:
        topic = detect_topic(question)
        fallback = build_fallback_analysis(question, topic)

        if not use_deepseek:
            return fallback
        if not self.deepseek_client.available:
            fallback.warnings.append("未配置 DEEPSEEK_API_KEY，已返回本地结构化 fallback 分析。")
            return fallback

        try:
            raw = self.deepseek_client.chat_json(build_messages(question, topic))
            payload = _sanitize_model_payload(raw, fallback)
            response = AnalysisResponse(source="deepseek", **payload)
            if EDUCATION_WARNING not in response.warnings:
                response.warnings.append(EDUCATION_WARNING)
            return response
        except (DeepSeekClientError, ValidationError, ValueError) as exc:
            fallback.warnings.append(f"DeepSeek 调用失败，已返回本地结构化 fallback 分析：{exc}")
            return fallback


def build_messages(question: str, topic: str) -> list[dict[str, str]]:
    schema_notes = (
        "Return one JSON object with keys only: question, topic, topicLabel, headline, "
        "agents, causalChain, teacherSummary, learningCards, dataRefs, warnings. "
        "agents items: id, name, role, status, confidence, summary, reasoning, concepts, dataRef. "
        "causalChain items: id, title, summary, polarity, confidence, dataRef. "
        "learningCards items: id, concept, beginnerTake, whyItMatters, related, nextQuestion. "
        "status must be thinking/analyzing/complete/warning. "
        "polarity must be positive/negative/mixed/uncertain. confidence must be 0..1. "
        "Never provide buy/sell/hold instructions or personalized investment advice."
    )
    return [
        {
            "role": "system",
            "content": (
                "You are Finance Agent Cosmos, an educational multi-agent finance explainer. "
                "Use Macro, Equity, Bond, Risk, and Teacher viewpoints when useful. "
                "Answer in Simplified Chinese. Output strict JSON only. "
                f"{schema_notes}"
            ),
        },
        {"role": "user", "content": f"topic={topic}\nquestion={question}"},
    ]


def _sanitize_model_payload(raw: dict[str, Any], fallback: AnalysisResponse) -> dict[str, Any]:
    payload = {
        "question": fallback.question,
        "topic": raw.get("topic") or fallback.topic,
        "topicLabel": raw.get("topicLabel") or fallback.topicLabel,
        "headline": raw.get("headline") or fallback.headline,
        "agents": raw.get("agents") or [agent.model_dump() for agent in fallback.agents],
        "causalChain": raw.get("causalChain") or [step.model_dump() for step in fallback.causalChain],
        "teacherSummary": raw.get("teacherSummary") or fallback.teacherSummary,
        "learningCards": raw.get("learningCards") or [card.model_dump() for card in fallback.learningCards],
        "dataRefs": raw.get("dataRefs") or fallback.dataRefs,
        "warnings": raw.get("warnings") or [],
    }
    AnalysisResponse(source="deepseek", **payload)
    return payload


def detect_topic(question: str) -> str:
    lower = question.lower()
    if any(word in question for word in ["收益率曲线", "倒挂"]) or "curve" in lower:
        return "yield-curve-inversion"
    if any(word in question for word in ["现金", "利润", "盈利"]) or "cash" in lower:
        return "profit-cash-flow"
    if "通胀" in question or "inflation" in lower or "cpi" in lower:
        return "inflation-transmission"
    if any(word in question for word in ["债券", "收益率"]) or "bond" in lower or "yield" in lower:
        return "bond-price-yield"
    return "rates-growth"


def build_fallback_analysis(question: str, topic: str) -> AnalysisResponse:
    if topic == "yield-curve-inversion":
        return _yield_curve(question)
    if topic == "profit-cash-flow":
        return _profit_cash_flow(question)
    if topic == "inflation-transmission":
        return _inflation(question)
    if topic == "bond-price-yield":
        return _bond_yield(question)
    return _rates_growth(question)


def _risk_agent() -> AgentInsight:
    return AgentInsight(
        id="risk",
        name="风险 Agent",
        role="边界与不确定性",
        status="warning",
        confidence=0.72,
        summary=EDUCATION_WARNING,
        reasoning=["标记不确定性", "检查反例和边界条件", "移除交易建议口吻"],
        concepts=["风险溢价", "教育边界"],
        dataRef="policy: education-only",
    )


def _teacher(summary: str) -> AgentInsight:
    return AgentInsight(
        id="teacher",
        name="教师 Agent",
        role="初学者综合解释",
        status="complete",
        confidence=0.86,
        summary=summary,
        reasoning=["翻译术语", "保持因果链可见", "给出下一步学习问题"],
        concepts=["因果链", "学习卡片"],
        dataRef="local: concepts.json",
    )


def _base_response(
    question: str,
    topic: str,
    topic_label: str,
    headline: str,
    agents: list[AgentInsight],
    causal_chain: list[CausalStep],
    teacher_summary: str,
    learning_cards: list[LearningCard],
    data_refs: list[str],
) -> AnalysisResponse:
    return AnalysisResponse(
        question=question,
        topic=topic,
        topicLabel=topic_label,
        headline=headline,
        agents=agents,
        causalChain=causal_chain,
        teacherSummary=teacher_summary,
        learningCards=learning_cards,
        dataRefs=data_refs,
        warnings=[EDUCATION_WARNING],
        source="fallback",
    )


def _rates_growth(question: str) -> AnalysisResponse:
    teacher_summary = "利率不是直接按下成长股价格按钮，而是改变未来利润值多少钱的计算尺。"
    return _base_response(
        question,
        "rates-growth",
        "利率与成长股",
        "先看利率如何抬高折现率，再看远期利润占比为什么会放大估值变化。",
        [
            AgentInsight(id="macro", name="宏观 Agent", role="利率路径与政策预期", status="complete", confidence=0.84, summary="核心变量是利率预期，它决定市场用多高的回报要求折现未来现金流。", reasoning=["识别利率、成长股、折现率", "连接政策利率和长期收益率", "检查实际利率压力"], concepts=["利率", "折现率"], dataRef="local: macro/rates.json"),
            AgentInsight(id="equity", name="股票 Agent", role="成长股估值与盈利久期", status="complete", confidence=0.78, summary="成长股估值更依赖远期利润，折现率变化会让估值倍数先发生调整。", reasoning=["估算现金流时点是否偏远", "观察估值倍数是否依赖高增长假设", "区分估值压缩和基本面恶化"], concepts=["成长股", "市盈率", "盈利久期"], dataRef="local: prices/QQQ.daily.json"),
            _risk_agent(),
            _teacher(teacher_summary),
        ],
        [
            CausalStep(id="rate", title="利率预期上升", summary="市场要求更高回报率。", polarity="negative", confidence=0.82, dataRef="local: macro/rates.json"),
            CausalStep(id="discount", title="折现率抬高", summary="远期现金流折回今天的价值下降。", polarity="negative", confidence=0.8, dataRef="local: concepts.json"),
            CausalStep(id="growth", title="成长股估值承压", summary="远期利润占比较高的资产更敏感。", polarity="negative", confidence=0.76, dataRef="local: prices/QQQ.daily.json"),
        ],
        teacher_summary,
        [LearningCard(id="rates-growth-discount", concept="折现率", beginnerTake="折现率是把未来的钱换算成今天价值时使用的回报要求。", whyItMatters="利率越高，未来现金流折回今天通常越不值钱，远期现金流尤其敏感。", related=["利率", "成长股", "久期"], nextQuestion="为什么越远期的现金流越怕折现率上升？")],
        ["local: macro/rates.json", "local: prices/QQQ.daily.json", "local: concepts.json"],
    )


def _bond_yield(question: str) -> AnalysisResponse:
    teacher_summary = "旧债券像固定优惠券：市场新券更划算时，旧券需要降价才有人愿意接受。"
    return _base_response(
        question,
        "bond-price-yield",
        "债券价格与收益率",
        "先固定票息，再观察价格如何调整到新的市场收益率。",
        [
            AgentInsight(id="macro", name="宏观 Agent", role="利率环境", status="complete", confidence=0.8, summary="收益率上升通常意味着市场要求更高回报，来源可能是政策、通胀或期限溢价变化。", reasoning=["识别收益率上升来源", "区分短端与长端利率", "检查通胀预期"], concepts=["利率", "期限溢价"], dataRef="local: macro/rates.json"),
            AgentInsight(id="bond", name="债券 Agent", role="价格、票息与收益率", status="complete", confidence=0.9, summary="固定票息债券要匹配更高市场收益率，通常通过价格下调实现。", reasoning=["锁定票息现金流", "用更高收益率重新贴现", "解释价格下调如何提高新买入者回报"], concepts=["债券价格", "到期收益率", "久期"], dataRef="local: prices/TLT.daily.json"),
            _risk_agent(),
            _teacher(teacher_summary),
        ],
        [
            CausalStep(id="yield-up", title="市场收益率上升", summary="新资金要求更高补偿。", polarity="negative", confidence=0.84, dataRef="local: macro/rates.json"),
            CausalStep(id="fixed-coupon", title="既有票息固定", summary="旧债现金流没有同步提高。", polarity="mixed", confidence=0.82, dataRef="local: concepts.json"),
            CausalStep(id="price-down", title="债券价格下调", summary="价格下降让买入者的到期收益率接近市场水平。", polarity="negative", confidence=0.88, dataRef="local: prices/TLT.daily.json"),
        ],
        teacher_summary,
        [LearningCard(id="bond-yield-price", concept="价格与收益率反向", beginnerTake="债券未来现金流较固定，价格需要调整来匹配市场要求的收益率。", whyItMatters="这是理解债券基金净值波动、久期风险和利率冲击的基础。", related=["票息", "到期收益率", "久期"], nextQuestion="为什么长期债券通常比短期债券更敏感？")],
        ["local: macro/rates.json", "local: prices/TLT.daily.json", "local: concepts.json"],
    )


def _inflation(question: str) -> AnalysisResponse:
    teacher_summary = "通胀像一条传送带：先影响物价，再影响政策、利率、企业成本和需求，最后才落到资产价格上。"
    return _base_response(
        question,
        "inflation-transmission",
        "通胀传导",
        "从价格压力出发，追踪它如何穿过政策预期、利率、企业成本和消费需求。",
        [
            AgentInsight(id="macro", name="宏观 Agent", role="通胀、政策与实际利率", status="complete", confidence=0.86, summary="通胀冲击会改变市场对央行政策路径和实际利率的判断。", reasoning=["读取通胀方向", "映射政策预期", "区分名义利率和实际利率"], concepts=["通胀", "实际利率"], dataRef="local: macro/inflation.json"),
            AgentInsight(id="equity", name="股票 Agent", role="成本、定价权与利润率", status="complete", confidence=0.76, summary="通胀对股票不是单向影响，关键看公司能否转嫁成本。", reasoning=["检查成本端压力", "判断企业是否有定价权", "观察需求是否被高价格压制"], concepts=["利润率", "定价权"], dataRef="local: companies/AAPL.financials.json"),
            _risk_agent(),
            _teacher(teacher_summary),
        ],
        [
            CausalStep(id="inflation", title="通胀压力变化", summary="商品和服务价格影响家庭与企业行为。", polarity="mixed", confidence=0.8, dataRef="local: macro/inflation.json"),
            CausalStep(id="policy", title="政策预期调整", summary="央行路径影响名义利率和实际利率。", polarity="uncertain", confidence=0.76, dataRef="local: macro/rates.json"),
            CausalStep(id="margin", title="利润率受影响", summary="有定价权的公司和弱定价权公司表现可能分化。", polarity="mixed", confidence=0.72, dataRef="local: companies/AAPL.financials.json"),
        ],
        teacher_summary,
        [LearningCard(id="inflation-real-rate", concept="实际利率", beginnerTake="实际利率大致等于名义利率减去通胀预期。", whyItMatters="资产价格常常对实际购买力和实际回报要求更敏感。", related=["通胀", "名义利率", "央行政策"], nextQuestion="为什么实际利率上升会影响估值？")],
        ["local: macro/inflation.json", "local: macro/rates.json", "local: companies/AAPL.financials.json"],
    )


def _profit_cash_flow(question: str) -> AnalysisResponse:
    teacher_summary = "利润像账本成绩，现金流像钱包里的钱；两者都重要，但回答的问题不一样。"
    return _base_response(
        question,
        "profit-cash-flow",
        "利润与现金流",
        "把会计利润拆开，检查它是否真正变成经营现金流。",
        [
            AgentInsight(id="equity", name="股票 Agent", role="盈利质量与财报勾稽", status="complete", confidence=0.87, summary="利润增长但经营现金流偏弱，常见原因是应收账款、库存或收入确认节奏变化。", reasoning=["比较净利润与经营现金流", "检查应收账款和库存变化", "标记一次性收益或非现金项目"], concepts=["盈利质量", "经营现金流", "营运资本"], dataRef="local: companies/AAPL.financials.json"),
            AgentInsight(id="bond", name="债券 Agent", role="偿债能力视角", status="complete", confidence=0.73, summary="债权视角更关心现金能否覆盖利息和到期债务，而不只看利润表净利润。", reasoning=["检查现金利息覆盖", "观察自由现金流余量", "连接现金流波动和信用风险"], concepts=["自由现金流", "信用风险"], dataRef="local: companies/AAPL.financials.json"),
            _risk_agent(),
            _teacher(teacher_summary),
        ],
        [
            CausalStep(id="profit", title="利润增长", summary="利润表可能显示经营改善或会计时点变化。", polarity="positive", confidence=0.74, dataRef="local: companies/AAPL.financials.json"),
            CausalStep(id="working-capital", title="营运资本占用", summary="应收、库存增加会压低经营现金流。", polarity="negative", confidence=0.78, dataRef="local: companies/AAPL.financials.json"),
            CausalStep(id="quality", title="盈利质量判断", summary="需要结合现金流量表和资产负债表确认。", polarity="mixed", confidence=0.82, dataRef="local: concepts.json"),
        ],
        teacher_summary,
        [LearningCard(id="profit-cash-quality", concept="盈利质量", beginnerTake="高质量利润通常更能稳定转化为现金。", whyItMatters="它帮助判断利润增长是经营能力改善，还是会计时点或一次性因素造成。", related=["自由现金流", "营运资本", "一次性项目"], nextQuestion="如何用三张表一起检查盈利质量？")],
        ["local: companies/AAPL.financials.json", "local: concepts.json"],
    )


def _yield_curve(question: str) -> AnalysisResponse:
    teacher_summary = "倒挂就是短钱比长钱更贵，说明市场在担心后面的路；它是风险仪表盘，不是衰退倒计时。"
    return _base_response(
        question,
        "yield-curve-inversion",
        "收益率曲线倒挂",
        "比较短端和长端收益率，理解倒挂为什么常被视为风险信号。",
        [
            AgentInsight(id="macro", name="宏观 Agent", role="政策紧缩与增长预期", status="complete", confidence=0.83, summary="倒挂通常说明短端被政策利率推高，而长端反映未来增长或通胀预期回落。", reasoning=["比较短端和长端收益率", "识别政策利率对短端的影响", "解释长端包含未来增长预期"], concepts=["收益率曲线", "增长预期"], dataRef="local: macro/rates.json"),
            AgentInsight(id="bond", name="债券 Agent", role="曲线形态与期限溢价", status="complete", confidence=0.86, summary="收益率曲线是不同期限资金价格的集合；倒挂说明期限结构出现异常形态。", reasoning=["定位短端和长端利差", "检查期限溢价是否偏低", "说明倒挂与债券价格的关系"], concepts=["期限利差", "期限溢价"], dataRef="local: prices/TLT.daily.json"),
            _risk_agent(),
            _teacher(teacher_summary),
        ],
        [
            CausalStep(id="short-rate", title="短端利率上升", summary="央行紧缩会直接推高短端利率。", polarity="negative", confidence=0.82, dataRef="local: macro/rates.json"),
            CausalStep(id="long-rate", title="长期增长预期下降", summary="如果市场预期未来增长和通胀下降，长端收益率可能低于短端。", polarity="negative", confidence=0.78, dataRef="local: macro/rates.json"),
            CausalStep(id="inversion", title="收益率曲线倒挂", summary="它不是衰退的机械倒计时，但说明政策紧缩和增长担忧同时存在。", polarity="uncertain", confidence=0.8, dataRef="local: concepts.json"),
        ],
        teacher_summary,
        [LearningCard(id="curve-spread", concept="期限利差", beginnerTake="期限利差是长端收益率减去短端收益率，用来观察曲线斜率。", whyItMatters="它帮助判断市场如何看待短期政策压力和长期经济前景。", related=["收益率曲线", "短端利率", "长端利率"], nextQuestion="为什么短端利率更受央行政策影响？")],
        ["local: macro/rates.json", "local: prices/TLT.daily.json", "local: concepts.json"],
    )
