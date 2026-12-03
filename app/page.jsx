import Link from "next/link";
import CurrentTime from "@/components/CurrentTime";
import HomeHero from "@/components/HomeHero";
import SighnIn from "@/components/SighnIn";
import { getT } from "@/lib/i18n/server";

import {
  authAction,
  logoutAction,
} from "@/server/BL/actions/login.action";

export default async function HomePage() {
  const authData = await authAction();
  const t = await getT();

  return (
    <main>
      <HomeHero />

      {authData ? (
        <section className="mx-auto my-10 max-w-md rounded-xl bg-white p-6 text-center shadow-xl">
          <h2 className="text-2xl font-bold text-slate-800">
            {t("Welcome back")}
          </h2>

          <p className="mt-2 text-slate-600">
            {t("Continue to your personal vision-test history.")}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/user"
              className="rounded-lg bg-slate-800 px-4 py-2 font-semibold text-white hover:bg-slate-700"
            >
              {t("My profile")}
            </Link>

            {authData.isManager && (
              <Link
                href="/admin"
                className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600"
              >
                {t("Admin")}
              </Link>
            )}

            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Sign out")}
              </button>
            </form>
          </div>
        </section>
      ) : (
        <SighnIn />
      )}

      <CurrentTime />
    </main>
  );
}
