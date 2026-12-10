import { X, Heart, ShieldCheck, Lock, Sparkles } from 'lucide-react'
import { useFocusTrap } from '../lib/useFocusTrap'

export default function AboutModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose)
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6">
      <button type="button" aria-label="关闭" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-gold/20 bg-ink-2 sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-ink-2/95 px-6 py-4 backdrop-blur">
          <div>
            <p id="about-title" className="serif text-lg text-mist">关于微光塔罗</p>
            <p className="mt-0.5 font-display text-[0.6rem] tracking-[0.3em] text-gold/50 uppercase">Lumen · Tarot as a mirror</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted hover:text-mist" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-7 p-6">
          <section>
            <div className="flex items-center gap-2 text-gold-soft">
              <Sparkles className="h-4 w-4" strokeWidth={1.4} />
              <h3 className="serif text-[1rem]">塔罗是镜子，不是水晶球</h3>
            </div>
            <p className="mt-2.5 text-[0.84rem] leading-[1.95] text-mist/75">
              我们不宣称能预测确定会发生的事。牌面提供的是一组象征，你把自己的处境、情绪和记忆投射进去，
              于是看见平时被忽略的部分。真正做决定的，始终是你。
            </p>
          </section>

          <section>
            <div className="flex items-center gap-2 text-gold-soft">
              <Heart className="h-4 w-4" strokeWidth={1.4} />
              <h3 className="serif text-[1rem]">怎么读，才算对你有用</h3>
            </div>
            <ul className="mt-2.5 space-y-2 text-[0.82rem] leading-[1.9] text-mist/72">
              <li className="flex gap-2"><span className="text-gold/60">·</span>先看牌在「这个位置」上说什么，而不是背牌义。</li>
              <li className="flex gap-2"><span className="text-gold/60">·</span>逆位不等于坏结果，它常是阻塞、过度、内化或延迟。</li>
              <li className="flex gap-2"><span className="text-gold/60">·</span>把建议缩到你 72 小时内做得到的一步，做完再回来复盘。</li>
              <li className="flex gap-2"><span className="text-gold/60">·</span>如果牌面和你的感受冲突，相信你的感受，牌只是提问者。</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-2 text-gold-soft">
              <Lock className="h-4 w-4" strokeWidth={1.4} />
              <h3 className="serif text-[1rem]">隐私</h3>
            </div>
            <p className="mt-2.5 text-[0.84rem] leading-[1.95] text-mist/75">
              所有抽牌记录、72 小时行动、复盘笔记与 AI 配置都只保存在这台设备的浏览器 localStorage 中。
              网站没有账号系统，也不会上传你的问题。清理浏览器数据会一并删除记录。
              若你配置了 AI，问题内容会发送到你自己填写的接口，请阅读该服务商的隐私政策。
            </p>
          </section>

          <section>
            <div className="flex items-center gap-2 text-gold-soft">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.4} />
              <h3 className="serif text-[1rem]">使用边界</h3>
            </div>
            <p className="mt-2.5 text-[0.84rem] leading-[1.95] text-mist/75">
              本站不提供医疗、心理诊断、法律或投资建议，也不替你做重大人生决定。
              如果你正经历自伤念头、暴力、性骚扰或人身危险，请暂停使用，优先联系可信任的人与专业资源：
            </p>
            <ul className="mt-3 space-y-1.5 text-[0.8rem] text-mist/70">
              <li>全国心理援助热线　<span className="text-rose/85">400-161-9995</span></li>
              <li>北京心理危机研究与干预中心　<span className="text-rose/85">010-82951332</span></li>
              <li>紧急医疗　<span className="text-rose/85">120</span>　报警　<span className="text-rose/85">110</span></li>
            </ul>
          </section>

          <section className="border-t border-white/8 pt-5">
            <p className="text-[0.7rem] leading-[1.9] text-muted/60">
              牌义骨架参考公开塔罗传统与 tarot 解读纪律；牌面插画为本项目自绘的抽象符号系统，不含任何第三方图片。
              AI 解读由你配置的模型生成，可能不准确；本地镜读为规则引擎输出。愿你把每一次抽牌，都用来更靠近自己。
            </p>
            <p className="mt-3 text-[0.7rem] text-muted/50">
              由{' '}
              <a
                href="https://github.com/Fang-creater"
                target="_blank"
                rel="noreferrer"
                className="text-gold/60 transition-colors hover:text-gold-soft"
              >
                Fang-creater
              </a>{' '}
              独立设计与开发。
            </p>
          </section>

          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="btn-ghost !py-2.5">
              我知道了
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
