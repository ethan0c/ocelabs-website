import type { Lead } from '@/lib/db';
import { CALL_NOTES } from '@/lib/studio';
import { QUESTIONS } from '@/app/q/[token]/questions';
import Action from '../Action';

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/** Who they are, what they told us, and our own notes. */
export default function Client({ lead }: { lead: Lead }) {
  const id = lead.id;
  const a = lead.questionnaire ?? {};
  const answered = QUESTIONS.flatMap((g) => g.items).filter((q) => a[q.id]);
  return (
    <div className="now">
      <div className="now-main">
        {(lead.summary || lead.message) && (
          <section className="card">
            <h2 className="qt-label">What they wrote · {day.format(lead.createdAt)}</h2>
            {lead.summary && <p className="studio-summary">{lead.summary}</p>}
            {lead.message && <p className="studio-msg">{lead.message}</p>}
          </section>
        )}

        <section className="card">
          <h2 className="qt-label">
            {lead.questionnaireAt ? `Questionnaire · returned ${day.format(lead.questionnaireAt)}` : answered.length ? 'Questionnaire · pre-filled by us, not returned yet' : 'Questionnaire · not started'}
          </h2>
          {a[CALL_NOTES] && (
            <dl className="studio-qa">
              <dt>Call notes (ours)</dt>
              <dd>{a[CALL_NOTES]}</dd>
            </dl>
          )}
          {answered.length > 0 ? (
            <dl className="studio-qa">
              {a.contact_name && (
                <>
                  <dt>Name</dt>
                  <dd>{a.contact_name}</dd>
                </>
              )}
              {a.company && (
                <>
                  <dt>Legal name</dt>
                  <dd>{a.company}</dd>
                </>
              )}
              {answered.map((q) => (
                <div key={q.id}>
                  <dt>{q.text}</dt>
                  <dd>{a[q.id]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="tbl-sub">Nothing yet.</p>
          )}
        </section>
      </div>

      <aside className="now-side">
        <section className="card">
          <h2 className="qt-label">Details</h2>
          <Action id={id} action="details" label="Save details" small>
            {[
              ['name', 'Name', lead.name],
              ['company', 'Company (legal name on the contract)', lead.company],
              ['email', 'Email', lead.email],
              ['source', 'Source', lead.source],
              ['budget', 'Budget', lead.budget],
            ].map(([n, l, v]) => (
              <div key={n} className="field field--inline">
                <label htmlFor={`d-${n}`}>{l}</label>
                <input id={`d-${n}`} name={n as string} type={n === 'email' ? 'email' : 'text'} defaultValue={v ?? ''} placeholder={n === 'budget' ? '$5,000 to $10,000' : ''} />
              </div>
            ))}
          </Action>
        </section>
        <section className="card">
          <h2 className="qt-label">Our notes</h2>
          <Action id={id} action="notes" label="Save notes" small>
            <textarea name="notes" rows={6} defaultValue={lead.notes ?? ''} aria-label="Notes" />
          </Action>
        </section>
      </aside>
    </div>
  );
}
