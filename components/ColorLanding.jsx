import { FiBookmark, FiDroplet, FiRefreshCw } from "react-icons/fi";
import { AccountAction, GuestAccess } from "@/components/GuestAccess";
import TestHero, { HeroAccent, TestFacts, testActions, testCard } from "@/components/TestHero";
import ColorMotif from "@/components/TestHero/ColorMotif";
import flowStyles from "@/components/Blur/flow.module.css";
import { getT } from "@/lib/i18n/server";

const facts = [
  { Icon: FiDroplet, label: "Change background and character colors" },
  { Icon: FiRefreshCw, label: "Switch characters as you go" },
  { Icon: FiBookmark, label: "Save hard-to-see combinations" },
];

/**
 * The Color Vision page for visitors who are not signed in, in the same design
 * language as the Blur Vision landing page. Starting asks the visitor to sign in.
 */
export default async function ColorLanding({ training = false }) {
  const t = await getT();
  const one = t("One");

  return (
    <GuestAccess>
      <main className={`${flowStyles.flow} min-h-[calc(100vh-72px)] bg-stone-50 px-4 py-6 text-base text-slate-950 sm:py-10`}>
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xl font-bold tracking-tight">{t("Color")} <span className="font-normal text-slate-700">/ {t("AyinBright")}</span></p>
            <p className="text-slate-700">{t("At your own pace")}</p>
          </div>

          <section className={testCard.card}>
            <TestHero
              id="color-title"
              eyebrow={t("Color and contrast")}
              title={<>{t("See the difference.")}<br />{one && `${one} `}<HeroAccent>{t("color at a time.")}</HeroAccent></>}
              description={t("Explore how characters appear against different background and character colors.")}
              motif={<ColorMotif />}
              colorReveal
            />
            <div className={testCard.body}>
              <TestFacts items={facts.map((fact) => ({ ...fact, label: t(fact.label) }))} />
              <p className={testCard.note}>{t("Sit comfortably in front of the screen, in even light without reflections. There’s no timer, so take your time.")}</p>
              <AccountAction href="/color" className={testActions.primary}>
                {training ? t("Begin training") : t("Start test")} <span aria-hidden="true">{t("→")}</span>
              </AccountAction>
              <div className={testActions.group}>
                <AccountAction href="/user" className={testActions.secondary}>{t("View personal progress")}</AccountAction>
              </div>
              <p className={testCard.note}>{t("An educational screening exercise, not a medical diagnosis.")}</p>
            </div>
          </section>
        </div>
      </main>
    </GuestAccess>
  );
}
