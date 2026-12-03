import { BlurFrame } from "@/components/Blur/FlowUI";
import { getT } from "@/lib/i18n/server";

export default async function Loading() {
  const t = await getT();

  return <BlurFrame><p role="status" className="rounded-3xl border border-amber-200 bg-white p-8 text-lg">{t("Getting your Blur experience ready…")}</p></BlurFrame>;
}
