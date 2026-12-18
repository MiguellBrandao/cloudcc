import Link from 'next/link';
import { BookOpen, Star } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { DownloadButton } from '@/components/DownloadButton';
import { HomeAccess } from '@/components/HomeAccess';
import { HomeClosing } from '@/components/HomeClosing';
import { HomeShowcase } from '@/components/HomeShowcase';
import { HomeSteps } from '@/components/HomeSteps';
import { HomeStory } from '@/components/HomeStory';
import { InstallBox } from '@/components/InstallBox';
import { TourVideo } from '@/components/TourVideo';
import { GITHUB, SITE, type Locale, localePath } from '@/i18n/config';
import { getDict } from '@/i18n';
import { DESKTOP_RELEASED } from '@/lib/download';

export function HomePage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const docsHref = localePath(locale, '/docs/');
  return (
    <div className="min-h-screen bg-ink text-fg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'CloudCC',
            description: t.meta.description,
            url: `${SITE}${localePath(locale, '/')}`,
            image: `${SITE}/og/${locale}.jpg`,
            inLanguage: locale,
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'macOS, Windows, Linux',
            downloadUrl: `${SITE}${localePath(locale, '/download/')}`,
            installUrl: 'https://www.npmjs.com/package/cloudcc',
            softwareHelp: `${SITE}${localePath(locale, '/docs/')}`,
            license: 'https://opensource.org/licenses/MIT',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            sameAs: [GITHUB, 'https://www.npmjs.com/package/cloudcc'],
          }),
        }}
      />
      <Header locale={locale} path="/" t={t.nav} />

      {/* HERO */}
      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-7 px-6 pb-[clamp(56px,7vw,80px)] pt-[clamp(64px,10vw,104px)] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#26292e] px-3.5 py-1.5 font-mono text-[13px] text-muted">
          {t.hero.badge}
        </div>
        <h1 className="m-0 max-w-[1000px] font-display text-[clamp(44px,8vw,88px)] font-bold leading-[0.98] tracking-[-0.04em]">
          {t.hero.title1}
          <br />
          <span className="text-accent">{t.hero.title2}</span>
        </h1>
        <p className="m-0 max-w-[640px] text-[clamp(17px,2.2vw,20px)] leading-[1.55] text-muted">
          {t.hero.lead}
        </p>
        <DownloadButton locale={locale} t={t.download} />
        <div className="mt-1 flex w-full flex-col items-center gap-2.5">
          <div className="flex items-center gap-3 text-[13px] text-faint">
            <span className="h-px w-8 flex-none bg-line-strong" aria-hidden="true" />
            <span className="text-balance text-center">{DESKTOP_RELEASED ? t.download.devs : t.download.soonNow}</span>
            <span className="h-px w-8 flex-none bg-line-strong" aria-hidden="true" />
          </div>
          <InstallBox t={t.install} />
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
          <Link href={docsHref} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <BookOpen size={16} aria-hidden="true" /> {t.hero.docs}
          </Link>
          <TourVideo label={t.hero.tour} close={t.hero.tourClose} />
          <a href={GITHUB} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <Star size={16} aria-hidden="true" /> GitHub
          </a>
        </div>
      </section>

      <HomeShowcase locale={locale} t={t} />
      <HomeStory locale={locale} t={t} />
      <HomeSteps t={t.how} />
      <HomeAccess locale={locale} t={t.remote} alt={t.shots.remote} />
      <HomeClosing locale={locale} t={t} />

      <Footer locale={locale} path="/" t={t} />
    </div>
  );
}
