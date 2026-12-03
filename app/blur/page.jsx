import Link from "next/link";
import { FiClock, FiEye, FiMonitor } from "react-icons/fi";
import { AccountAction, GuestAccess } from "@/components/GuestAccess";
import { getCurrentUserDTO } from "@/server/data/current-user";
import { BlurFrame } from "@/components/Blur/FlowUI";
import TestHero, { HeroAccent, TestFacts, testActions, testCard } from "@/components/TestHero";
import BlurMotif from "@/components/TestHero/BlurMotif";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Blur test") };
}

const facts = [
  { Icon: FiClock, label: "About 3–5 minutes" },
  { Icon: FiEye, label: "Both eyes, separately" },
  { Icon: FiMonitor, label: "1 metre from the screen" },
];

export default async function BlurPage() {
  const user = await getCurrentUserDTO();
  const t = await getT();
  const one = t("One");

  return (
    <GuestAccess>
    <BlurFrame stage={0}>
      <section className={testCard.card}>
        <TestHero
          id="blur-title"
          eyebrow={t("One eye at a time")}
          title={<>{t("A little clarity.")}<br />{one && `${one} `}<HeroAccent>{t("step at a time.")}</HeroAccent></>}
          description={t("Match the characters you can see. This Blur screening exercise records a character size for each eye.")}
          motif={<BlurMotif />}
        />
        <div className={testCard.body}>
          <TestFacts items={facts.map((fact) => ({ ...fact, label: t(fact.label) }))} />
          <p className={testCard.note}>{t("We’ll check your screen setup, then guide you through each eye. You can finish after one eye if you need to.")}</p>
          <AccountAction authenticated={Boolean(user)} href="/blur/diagnosis" className={testActions.primary}>{t("Start test")} <span aria-hidden="true">{t("→")}</span></AccountAction>
          {!user && (
            <div className={testActions.group}>
              <AccountAction href="/blur/improve" className={testActions.secondary}>{t("Begin training")}</AccountAction>
              <AccountAction href="/user" className={testActions.secondary}>{t("View personal progress")}</AccountAction>
              <a href="/blurRules.txt" target="_blank" rel="noreferrer" className={testActions.secondary}>{t("Read instructions (new tab)")}</a>
            </div>
          )}
          {user?.sizeWeaknesses.length > 0 && (
            <div className={`${testActions.group} border-t border-slate-200 pt-6`}>
              <p className="w-full font-semibold">{t("Pick up from your previous results")}</p>
              <Link href="/blur/improve" className={testActions.secondary}>{t("Continue training")}</Link>
              <Link href="/user" className={testActions.secondary}>{t("View my results")}</Link>
            </div>
          )}
          <p className={testCard.note}>{t("An educational screening exercise, not a medical diagnosis.")}</p>
        </div>
      </section>
    </BlurFrame>
    </GuestAccess>
  );
}
