import SignUp from "@/components/SighnIn";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Create account") };
}

export default function SignUpPage() {
  return <SignUp />;
}