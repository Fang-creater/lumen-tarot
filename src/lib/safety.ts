const CRISIS_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /自杀|不想活|活不下去|结束(自己的)?生命|了结自己/, label: '自伤念头' },
  { re: /自残|割腕|伤害自己|划自己/, label: '自伤行为' },
  { re: /我想死|去死|消失掉|一了百了/, label: '轻生表达' },
  { re: /活著没有意义|活着没有意义|没有活下去的理由|撑不下去了/, label: '无意义感' },
]

const RED_FLAGS: { re: RegExp; label: string }[] = [
  { re: /打我|家暴|掐我|殴打|人身安全/, label: '人身安全' },
  { re: /跟踪|偷拍|威胁我|裸照|勒索/, label: '安全威胁' },
  { re: /怀孕|人流|宫外孕/, label: '医疗情境' },
  { re: /报警|起诉|律师|合同纠纷/, label: '法律情境' },
  { re: /借钱|网贷|赌博|投资翻倍/, label: '财务风险' },
]

export interface SafetyHit {
  kind: 'crisis' | 'redflag'
  labels: string[]
}

export function checkSafety(text: string): SafetyHit | null {
  if (!text) return null
  const crisis = CRISIS_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label)
  if (crisis.length) return { kind: 'crisis', labels: crisis }
  const flags = RED_FLAGS.filter((p) => p.re.test(text)).map((p) => p.label)
  if (flags.length) return { kind: 'redflag', labels: flags }
  return null
}

export const CRISIS_RESOURCES = [
  {
    name: '全国心理援助热线',
    detail: '400-161-9995 · 24 小时',
    href: 'tel:4001619995',
  },
  {
    name: '北京心理危机研究与干预中心',
    detail: '010-82951332',
    href: 'tel:01082951332',
  },
  {
    name: '紧急医疗',
    detail: '120 · 若有立即危险请拨打',
    href: 'tel:120',
  },
]
