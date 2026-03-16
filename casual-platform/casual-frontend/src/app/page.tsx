import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

export default function RootPage() {
  const cookieStore = cookies()
  const ageOk = cookieStore.get('age_ok')

  if (!ageOk) {
    redirect('/auth/age-verification')
  }

  redirect('/feed')
}
