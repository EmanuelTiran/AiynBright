import AboutPage from '@/components/AboutPage';
import TestHero, { HeroAccent, testCard } from '@/components/TestHero';
import s from '@/components/Profile.module.css';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
    const t = await getT();
    return { title: t("About") };
}

export default async function About() {
    const t = await getT();

    return (
        <main className={s.page}>
            <div className={s.inner}>
                <div className={s.crumbs}>
                    <p>{t("About")} <span>/ {t("AyinBright")}</span></p>
                </div>

                <section className={testCard.card}>
                    <TestHero
                        id="about-title"
                        eyebrow={t("Our story")}
                        title={<>{t("Emanuel Tiran")}<br /><HeroAccent>{t("and Josh Bloch")}</HeroAccent></>}
                        description={t("A personal journey, from a child born with cortical blindness to tools that help others see more.")}
                    />
                </section>

                <AboutPage />
            </div>
        </main>
    )
}
