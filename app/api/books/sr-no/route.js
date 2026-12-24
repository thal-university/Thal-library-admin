import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requireSession } from '@/lib/session'

/**
 * POST /api/books/sr-no — keep reservations in step after a book's Sr No changes.
 *
 * Reservations store their own copy of the Sr No (`book_sr_no`), and the
 * records page finds books through it. Runs with the service role key because
 * `public.reservations` has row level security the browser cannot pass.
 *
 * Body: { book_id, old_sr_no, new_sr_no }
 */
export async function POST(request) {
  const { response: authError } = await requireSession()
  if (authError) return authError

  try {
    const { book_id, old_sr_no, new_sr_no } = await request.json()
    if (!book_id || !new_sr_no) {
      return NextResponse.json({ error: 'book_id and new_sr_no are required' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()

    // Only rows that still carry the old number (or none): never overwrite
    // a value that points somewhere else.
    const filters = ['book_sr_no.is.null', 'book_sr_no.eq.']
    if (old_sr_no) filters.push(`book_sr_no.eq."${String(old_sr_no).replace(/"/g, '')}"`)

    const { data, error } = await supabase
      .from('reservations')
      .update({ book_sr_no: new_sr_no })
      .eq('book_id', book_id)
      .or(filters.join(','))
      .select('id')

    if (error) throw error

    return NextResponse.json({ updated: data?.length || 0 })
  } catch (error) {
    console.error('POST /api/books/sr-no failed:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
