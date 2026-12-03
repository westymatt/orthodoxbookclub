import { Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { ConfirmButton } from '../../components/ui'
import { plural } from '../../lib/format'
import { LITURGICAL } from '../../lib/liturgical'
import { endPlan } from '../../lib/progress'
import { deleteList, editList, LIST_COLORS, type CustomList } from '../../lib/shelf'

const input = 'w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-gold'

/** Settings for one of the reader's own lists. Changes save as they are made. */
export function EditBar({ list }: { list: CustomList }) {
  const navigate = useNavigate()
  const unit = list.pace === 'daily' ? 'day' : 'week'

  return (
    <div className="card mt-4 grid gap-4 p-5 sm:grid-cols-2 print:hidden">
      <label className="text-sm">
        <span className="mb-1.5 block font-medium">Title</span>
        <input
          className={input}
          value={list.title}
          maxLength={80}
          onChange={(e) => editList(list.id, { title: e.target.value })}
        />
      </label>
      <label className="text-sm">
        <span className="mb-1.5 block font-medium">Description</span>
        <input
          className={input}
          value={list.description}
          maxLength={200}
          placeholder="What is this list for?"
          onChange={(e) => editList(list.id, { description: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm sm:col-span-2">
        <label className="flex items-center gap-2">
          <select
            className="rounded-full border border-line bg-surface px-3 py-1.5 outline-none focus:border-gold"
            value={list.perSection}
            onChange={(e) => editList(list.id, { perSection: Number(e.target.value) })}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          readings a
          <select
            className="rounded-full border border-line bg-surface px-3 py-1.5 outline-none focus:border-gold"
            value={list.pace}
            onChange={(e) => editList(list.id, { pace: e.target.value === 'daily' ? 'daily' : 'weekly' })}
          >
            <option value="weekly">week</option>
            <option value="daily">day</option>
          </select>
        </label>
        <span className="flex items-center gap-1.5" role="radiogroup" aria-label="Colour">
          {LIST_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={list.color === c}
              aria-label={c}
              onClick={() => editList(list.id, { color: c })}
              className={`size-6 rounded-full ring-offset-2 ring-offset-surface ${list.color === c ? 'ring-2 ring-gold' : ''}`}
              style={{ background: LITURGICAL[c][0] }}
            />
          ))}
        </span>
        <ConfirmButton
          className="ml-auto"
          question={`Delete “${list.title}”? Your progress on its readings is kept.`}
          action="Delete list"
          onConfirm={() => {
            endPlan(list.id)
            deleteList(list.id)
            navigate('/lists')
          }}
        >
          <Trash2 className="size-4" /> Delete list
        </ConfirmButton>
      </div>
      <p className="text-xs text-muted sm:col-span-2">
        Followed as a plan, this list takes {plural(Math.max(1, Math.ceil(list.readings.length / list.perSection)), unit)}.
        Add chapters from any work in the{' '}
        <Link to="/library" className="text-wine hover:underline">
          library
        </Link>
        .
      </p>
    </div>
  )
}
