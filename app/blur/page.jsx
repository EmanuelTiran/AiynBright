import Link from "next/link";
import { FiClock, FiEye, FiMonitor } from "react-icons/fi";
import { AccountAction, GuestAccess } from "@/components/GuestAccess";
import { getCurrentUserDTO } from "@/server/data/current-user";
import { BlurFrame } from "@/components/Blur/FlowUI";
import TestHero, { HeroAccent, TestFacts, testActions, testCard } from "@/components/TestHero";
import BlurMotif from "@/components/TestHero/BlurMotif";

export const metadata = { title: "Blur test" };

const facts = [
  { Icon: FiClock, label: "About 3–5 minutes" },
  { Icon: FiEye, label: "Both eyes, separately" },
  { Icon: FiMonitor, label: "1 metre from the screen" },
];

export default async function BlurPage() {
  const user = await getCurrentUserDTO();

  return (
    <GuestAccess>
    <BlurFrame stage={0}>
      <section className={testCard.card}>
        <TestHero
          id="blur-title"
          eyebrow="One eye at a time"
          title={<>A little clarity.<br />One <HeroAccent>step at a time.</HeroAccent></>}
          description="Match the characters you can see. This Blur screening exercise records a character size for each eye."
          motif={<BlurMotif />}
        />
        <div className={testCard.body}>
          <TestFacts items={facts} />
          <p className={testCard.note}>We’ll check your screen setup, then guide you through each eye. You can finish after one eye if you need to.</p>
          <AccountAction authenticated={Boolean(user)} href="/blur/diagnosis" className={testActions.primary}>Start test <span aria-hidden="true">→</span></AccountAction>
          {!user && (
            <div className={testActions.group}>
              <AccountAction href="/blur/improve" className={testActions.secondary}>Begin training</AccountAction>
              <AccountAction href="/user" className={testActions.secondary}>View personal progress</AccountAction>
              <a href="/blurRules.txt" target="_blank" rel="noreferrer" className={testActions.secondary}>Read instructions (new tab)</a>
            </div>
          )}
          {user?.sizeWeaknesses.length > 0 && (
            <div className={`${testActions.group} border-t border-slate-200 pt-6`}>
              <p className="w-full font-semibold">Pick up from your previous results</p>
              <Link href="/blur/improve" className={testActions.secondary}>Continue training</Link>
              <Link href="/user" className={testActions.secondary}>View my results</Link>
            </div>
          )}
          <p className={testCard.note}>An educational screening exercise, not a medical diagnosis.</p>
        </div>
      </section>
    </BlurFrame>
    </GuestAccess>
  );
}
