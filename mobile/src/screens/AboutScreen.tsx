import { Heart, Lock, ShieldCheck, Sparkles } from 'lucide-react'
import { ScreenHeader } from '../components/Chrome'

export default function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="m-page-immersive">
      <ScreenHeader eyebrow="ABOUT" title="关于" onBack={onBack} />

      <div className="space-y-4 px-5 pt-3">
        <section className="m-card p-5">
          <div className="flex items-center gap-2 text-gold-soft">
            <Sparkles className="h-4 w-4" strokeWidth={1.4} />
            <h2 className="serif text-[0.98rem]">塔罗是镜子，不是水晶球</h2>
          </div>
          <p className="mt-2.5 text-[0.8rem] leading-[1.95] text-mist/72">
            我们不宣称能预测确定会发生的事。牌面提供的是一组象征，你把自己的处境投射进去，于是看见平时被忽略的部分。做决定的始终是你。
          </p>
        </section>

        <section className="m-card p-5">
          <div className="flex items-center gap-2 text-gold-soft">
            <Heart className="h-4 w-4" strokeWidth={1.4} />
            <h2 className="serif text-[0.98rem]">怎么读，才算对你有用</h2>
          </div>
          <ul className="mt-2.5 space-y-2 text-[0.78rem] leading-[1.85] text-mist/70">
            <li>· 先看牌在「这个位置」上说什么，而不是背牌义。</li>
            <li>· 逆位不等于坏结果，它常是阻塞、过度、内化或延迟。</li>
            <li>· 把建议缩到你 72 小时内做得到的一步。</li>
            <li>· 如果牌面和感受冲突，相信你的感受，牌只是提问者。</li>
          </ul>
        </section>

        <section className="m-card p-5">
          <div className="flex items-center gap-2 text-gold-soft">
            <Lock className="h-4 w-4" strokeWidth={1.4} />
            <h2 className="serif text-[0.98rem]">隐私</h2>
          </div>
          <p className="mt-2.5 text-[0.8rem] leading-[1.95] text-mist/72">
            抽牌记录、72 小时行动、复盘与 AI 配置只存在本机 WebView 的 localStorage。没有账号，没有埋点；APK 不开启系统备份。
          </p>
        </section>

        <section className="m-card p-5">
          <div className="flex items-center gap-2 text-gold-soft">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.4} />
            <h2 className="serif text-[0.98rem]">使用边界</h2>
          </div>
          <p className="mt-2.5 text-[0.8rem] leading-[1.95] text-mist/72">
            本站不提供医疗、心理诊断、法律或投资建议，也不替你做出重大人生决定。如果正经历自伤念头、暴力或人身危险，请暂停使用，优先联系真实的人与专业资源。
          </p>
          <div className="mt-3 space-y-1 text-[0.76rem] text-mist/65">
            <p>全国心理援助热线　<span className="text-rose/85">400-161-9995</span></p>
            <p>北京心理危机研究与干预中心　<span className="text-rose/85">010-82951332</span></p>
            <p>紧急医疗 <span className="text-rose/85">120</span> ／ 报警 <span className="text-rose/85">110</span></p>
          </div>
        </section>

        <p className="px-1 pb-4 text-center text-[0.62rem] leading-[1.9] text-muted/45">
          由 Fang-creater 独立设计与开发
          <br />
          牌面插画为项目自绘的抽象符号系统，不含第三方图片。
        </p>
      </div>
    </div>
  )
}
