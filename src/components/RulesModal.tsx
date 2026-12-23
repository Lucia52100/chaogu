import { ruleSummaryLines } from '../game/engine'
import { RULESET_VERSION } from '../game/universe'
import { Icon, Modal } from './ui'

interface RulesModalProps {
  open: boolean
  onClose: () => void
  variant?: 'trading' | 'full'
}

export function RulesModal({ open, onClose, variant = 'full' }: RulesModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="先把规则看明白" eyebrow={`玩法说明书 · 规则包 ${RULESET_VERSION}`} icon="book" size="lg">
      <div className="rules-content">
        <div className="rules-intro">
          <p>
            这是一个把 A 股交易规则压进午休时间的单机模拟游戏。所有公司、代码、新闻与价格都是虚构的，不连接券商、不接真实行情，也不构成投资建议。
          </p>
          <div className="rules-chip-row">
            <span><Icon name="clock" size={14} /> 一局 20 个分时时段</span>
            <span><Icon name="shield" size={14} /> 起始资金 ¥100,000</span>
            <span><Icon name="sparkles" size={14} /> 每日 2 点研究点</span>
          </div>
        </div>

        <section className="rule-section">
          <h3><span>1</span>交易时间与节奏</h3>
          <p>
            每个交易日从晨报开始，盘中按 09:30、09:45…14:45、14:57、15:00、盘后固定价时段推进。你可以点“推进一刻”手动走，也可以开自动播放。
            当天 15:00 收盘后，未成交的限价单与市价单未成交余量自动失效；15:05–15:30 是盘后固定价格窗口。
          </p>
        </section>

        <section className="rule-section">
          <h3><span>2</span>能买什么，怎么报价</h3>
          <div className="rules-table">
            <div><span>买入单位</span><strong>100 股（1 手）的整数倍</strong></div>
            <div><span>沪深主板</span><strong>±10%（2026 年 7 月起含主板风险警示股）</strong></div>
            <div><span>创业板 / 科创板</span><strong>±20%</strong></div>
            <div><span>T+1</span><strong>当日买入的股票，下一个交易日才能卖出</strong></div>
          </div>
          <p className="rule-note">限价单：自己填价格，按价格优先、时间优先排队。市价单：吃当前可见五档，剩余部分自动撤销。盘后固定价单：按当日收盘价申报，按申报时间排队，对手盘有限时可能部分成交或失效。</p>
        </section>

        <section className="rule-section">
          <h3><span>3</span>每一笔要付多少钱</h3>
          <div className="fee-cards">
            <div>
              <span>券商佣金</span>
              <strong>0.03%</strong>
              <small>双向收取，单笔最低 ¥5</small>
            </div>
            <div>
              <span>过户费</span>
              <strong>0.001%</strong>
              <small>双向收取，按成交额</small>
            </div>
            <div>
              <span>印花税</span>
              <strong>0.05%</strong>
              <small>只在卖出时收取</small>
            </div>
          </div>
          <p className="rule-note">游戏把费用向上取整到分，并在成交时直接扣除。没成交的委托不收费；撤单会退回冻结的现金或股票。查看下单面板时，会先算好即时成交部分的费用与预计冻结金额，不用心算。</p>
        </section>

        <section className="rule-section">
          <h3><span>4</span>晨报、研究点与涨跌故事</h3>
          <p>
            每天开盘前有若干条晨报：公告、行业消息、传闻与解读。你每天有 2 点研究点，可以在晨报里点开“原文”“同行对照”或“情绪温度”等研究卡，看到更具体的内容。传闻不一定真，利好也可能被市场提前消化；研究点只限当天晨报阶段使用，不会累计到明天。
          </p>
        </section>

        <section className="rule-section rule-cashout-section">
          <h3><span>5</span>“收手”到底收走什么？</h3>
          <p>
            <strong>收手不是清仓，也不是结束游戏。</strong>它是把“已经卖出并扣除费用后的净盈利”中、目前正躺在可用现金里的那一部分，转入你的生活钱包。
            <strong> 可收手金额 = 当前可用现金、累计已实现净盈利减去已收手金额，两者取较小值。</strong>
            持仓、挂单和这一局都会原样继续。浮盈没卖出之前不算；明天再收手也可以。生活钱包里的钱只用来买小铺里的永久物品，买了不会丢失，也不会拿去补仓。
          </p>
        </section>

        <section className="rule-section">
          <h3><span>6</span>模式、重开与存折</h3>
          <p>
            有期赛季可自选 1–2000 个交易日，最后一天收盘后自动结清持仓、计算整局回报并生成战报；无限模式没有终场，你想玩多久就多久。
            随时可以在“重开一局”里主动结束当前局，或在存档页面重开新局。重开时旧局会按当前价了结并记入存折；已经买到的小日子和钱包余额会保留。
          </p>
        </section>

        {variant === 'trading' && (
          <div className="rules-short-list">
            {ruleSummaryLines().map((line) => (
              <span key={line}><Icon name="check" size={13} /> {line}</span>
            ))}
          </div>
        )}

        <div className="rules-footnote">
          <Icon name="info" size={15} />
          <span>涨跌停、交易时段与费用参考公开规则整理，规则包 {RULESET_VERSION}；游戏内行情与撮合机制为虚构简化，仅用于学习与娱乐。</span>
        </div>
      </div>
    </Modal>
  )
}
