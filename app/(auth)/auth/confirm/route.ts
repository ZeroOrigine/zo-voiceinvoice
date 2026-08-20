import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

// ============================================================
// AUTH CONFIRM — Handles code exchange for OAuth and email confirm
// ============================================================

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const redirectParam = searchParams.get('redirect') || '/dashboard'
  const next = searchParams.get('next') || redirectParam
  const type = searchParams.get('type')

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=missing_confirmation_code`
    )
  }

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch { /* ignored */ }
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[auth/confirm] Code exchange failed:', error.message)
    return NextResponse.redirect(
      `${origin}/login?error=Could+not+confirm+your+account.+Please+try+again.`
    )
  }

  if (type === 'recovery') {
    return NextResponse.redirect(`${origin}/dashboard/settings?reset=true`)
  }

  // #1057: recovery links carry the session in the URL FRAGMENT, which this
  // server route can never see but browsers re-attach across the redirect.
  // Forward recovery traffic to the reset page; the root-layout fragment
  // bridge consumes the hash there.
  const zoRecover = new URL(request.url)
  if (zoRecover.searchParams.get('type') === 'recovery' || (zoRecover.searchParams.get('next') || '').includes('reset-password')) {
    return NextResponse.redirect(new URL('/reset-password', request.url))
  }
  return NextResponse.redirect(`${origin}${next}`)
}
