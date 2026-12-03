import RandomCharacterGame from "@/components/RandomCharacterGame";
import { getT } from "@/lib/i18n/server";
import GuestProductPreview from "@/components/GuestProductPreview";
import { getCurrentUserDTO } from "@/server/data/current-user";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Blur screening") };
}

export default async function BlurDiagnosisPage() {
  const user = await getCurrentUserDTO();

  if (!user) {
    return <GuestProductPreview product="blur" />;
  }

  return (
    <RandomCharacterGame user={user} />
  );
}
