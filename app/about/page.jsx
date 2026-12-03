import { getT } from '@/lib/i18n/server';
export async function generateMetadata() {
    const t = await getT();
    return { title: t("About") };
}
import AboutPage from '@/components/AboutPage';
import style from './style.module.css'
import RandomCharacterGame from '@/components/RandomCharacterGame';
export default async function About() {

    return (
       <div>
        <AboutPage/>
       </div>
    )
}
