import React from 'react'
import ColorDetails from './ColorDetails'
import SizesDetails from './SizesDetails'
import FieldDetails from './FieldDetails'
import s from './Profile.module.css'
import { getT } from '@/lib/i18n/server'

const count = (list) => (Array.isArray(list) ? list.length : 0)

export default async function DetailUser({ simplifiedUser }) {
  const t = await getT()
  const stats = [
    { tone: 'blur', label: t('Blur Vision'), value: count(simplifiedUser.sizeWeaknesses) },
    { tone: 'color', label: t('Color Vision'), value: count(simplifiedUser.colorWeaknesses) },
    { tone: 'field', label: t('Field Vision'), value: count(simplifiedUser.fieldWeaknesses) },
  ]

  return (
    <main className={s.page}>
      <div className={s.inner}>
        <div className={s.crumbs}>
          <p>{t('User Status')} <span>/ {t('AyinBright')}</span></p>
          <p>{t('At your own pace')}</p>
        </div>

        <header className={s.hero} aria-labelledby="profile-title">
          <div>
            <p className={s.eyebrow}>{t('User Details')}</p>
            <h1 id="profile-title" className={s.title}>
              {t('Hello, {name}.', { name: simplifiedUser.username })}<br />
              <span className={s.accent}>{t('Here’s your progress.')}</span>
            </h1>
            <dl className={s.account}>
              <div><dt>{t('Username:')}</dt><dd>{simplifiedUser.username}</dd></div>
              <div><dt>{t('Email:')}</dt><dd dir="ltr">{simplifiedUser.email}</dd></div>
            </dl>
          </div>
          <ul className={s.stats} aria-label={t('Saved results')}>
            {stats.map(({ tone, label, value }) => (
              <li key={tone} className={s.stat} data-tone={tone}>
                <strong>{value}</strong>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </header>

        <ColorDetails simplifiedUser={simplifiedUser} />

        <SizesDetails simplifiedUser={simplifiedUser} />

        <FieldDetails simplifiedUser={simplifiedUser} />
      </div>
    </main>
  )
}
