import { api, fmtDate, fmtDateTime, fmtNum } from '../api.js';
import { BASE, Badge, Bars, Card, Empty, Icon, Link, Loading, PageHead, useLoad } from '../ui.jsx';

export const LEAD_TONE = { new: 'yellow', contacted: 'blue', converted: 'green', closed: 'grey' };

function Stat({ label, value, note, icon, to, tone }) {
  const body = (
    <>
      <span className={'a-stat-ic ' + (tone || '')}><Icon name={icon} size={20} /></span>
      <span className="a-stat-txt"><small>{label}</small><b>{value}</b>{note && <em>{note}</em>}</span>
    </>
  );
  return to ? <Link className="a-stat lift" to={to}>{body}</Link> : <div className="a-stat">{body}</div>;
}

export default function Dashboard() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/dashboard'), []);
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', hour12: false }));
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  if (!data) return <><PageHead title="Dashboard" /><Loading error={error} retry={reload} /></>;
  const { leads, blog, visits, series, latest, notes } = data;
  const chart = series.map((d) => ({ label: fmtDate(d.day), short: d.day.slice(8), a: d.visitors, b: d.leads }));
  return (
    <>
      <PageHead title="Dashboard" sub={`${hello}. Here is what is happening on the website.`} />
      <div className="a-stats">
        <Stat icon="leads" label="Enquiries today" value={fmtNum(leads.today)} note={`${fmtNum(leads.week)} in the last 7 days`} to={BASE + '/customer-data'} tone="yellow" />
        <Stat icon="leads" label="Waiting for a reply" value={fmtNum(leads.open)} note={`${fmtNum(leads.total)} enquiries in total`} to={BASE + '/customer-data?status=new'} />
        <Stat icon="analytics" label="Visitors today" value={fmtNum(visits.today)} note={`${fmtNum(visits.views_today)} page views`} to={BASE + '/visitors'} />
        <Stat icon="blog" label="Blog articles" value={fmtNum(blog.published)} note={`${fmtNum(blog.drafts)} drafts · ${fmtNum(blog.views)} views`} to={BASE + '/blog'} />
      </div>
      <div className="a-grid-2">
        <Card title="Last 14 days" action={<span className="a-legend"><i />Visitors<i className="b" />Enquiries</span>}>
          <Bars data={chart} a="a" b="b" aName="visitors" bName="enquiries" />
        </Card>
        <Card title="Coming up" action={<Link to={BASE + '/calendar'} className="a-more">Calendar<Icon name="right" size={15} /></Link>}>
          {notes.length ? (
            <ul className="a-list">
              {notes.map((n) => <li key={n.id}><Badge tone={n.kind === 'task' ? 'blue' : n.kind === 'event' ? 'yellow' : 'grey'}>{n.kind}</Badge><span>{n.title}</span><small>{fmtDate(n.on_date)}{n.time_from ? ' · ' + n.time_from : ''}</small></li>)}
            </ul>
          ) : <Empty>No upcoming notes. <Link to={BASE + '/calendar'}>Add one</Link></Empty>}
        </Card>
      </div>
      {latest.length > 0 && (
        <Card title="Latest enquiries" action={<Link to={BASE + '/customer-data'} className="a-more">All enquiries<Icon name="right" size={15} /></Link>}>
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Interested in</th><th>Status</th></tr></thead>
              <tbody>
                {latest.map((l) => (
                  <tr key={l.id}>
                    <td className="nowrap">{fmtDateTime(l.created_at)}</td>
                    <td><b>{l.name}</b></td>
                    <td className="nowrap"><a href={'tel:+' + l.phone.replace(/\D/g, '')}>{l.phone}</a></td>
                    <td>{l.service || l.page || '—'}</td>
                    <td><Badge tone={LEAD_TONE[l.status]}>{l.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
