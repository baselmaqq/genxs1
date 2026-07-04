import Link from 'next/link'
import CustomCursor from '@/components/cursor/CustomCursor'
import Exam from '@/components/exam/Exam'

export default async function ConnectServerPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>
}) {
  const params = await searchParams
  const reason = params.reason
  const inviteUrl = process.env.NEXT_PUBLIC_DISCORD_INVITE || 'https://discord.gg/gx-rp'

  const heading =
    reason === 'missing_role'
      ? 'حسابك لا يملك رتبة المواطن الموثق'
      : 'لازم تنضم إلى سيرفر GenerationX أولاً'

  const description =
    reason === 'missing_role'
      ? 'تم تسجيل الدخول بنجاح، لكن حسابك لا يحتوي على رتبة التوثيق المطلوبة داخل السيرفر. بعد أخذ الرتبة، ارجع واضغط إعادة التحقق.'
      : 'تم تسجيل الدخول بنجاح، لكن حسابك غير موجود في سيرفر GenerationX. انضم للسيرفر ثم ارجع واضغط إعادة التحقق.'

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070a0f] text-white">
      <CustomCursor />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,245,212,0.16),transparent_50%),radial-gradient(circle_at_80%_10%,rgba(59,130,246,0.18),transparent_45%),radial-gradient(circle_at_50%_100%,rgba(255,255,255,0.08),transparent_55%)]" />

      <div className="relative mx-auto w-full max-w-5xl p-6 pt-20 sm:pt-24">
        <section className="w-full rounded-3xl border border-white/15 bg-black/35 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          <p className="text-sm font-semibold text-[#00F5D4]">Discord Verification</p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{heading}</h1>
          <p className="mt-3 text-sm leading-7 text-white/75 sm:text-base">{description}</p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href={inviteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#5865F2] px-5 text-sm font-bold text-white transition hover:brightness-110"
            >
              الذهاب إلى سيرفر الديسكورد
            </a>

            <Link
              href="/api/auth/discord"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 bg-white/5 px-5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              إعادة التحقق بعد الانضمام
            </Link>
          </div>

          <p className="mt-5 text-xs text-white/55">
            النظام يسمح بالدخول الكامل فقط للحسابات التي تملك رتبة التوثيق المحددة في
            إعدادات السيرفر.
          </p>
        </section>

        {/* If user is not verified, show the electronic exam directly below guidance */}
        <div className="mt-8">
          <Exam />
        </div>
      </div>
    </main>
  )
}
