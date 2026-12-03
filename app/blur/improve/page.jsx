import Blur from "@/components/Blur";
import { getT } from "@/lib/i18n/server";
import GuestProductPreview from "@/components/GuestProductPreview";
import { getCurrentUserDTO } from "@/server/data/current-user";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Blur exercise") };
}

export default async function BlurImprovementPage() {
  const user = await getCurrentUserDTO();

  if (!user) {
    return <GuestProductPreview product="blur" training />;
  }

  return <Blur user={user} />;
}
