// Visitors: statistics for the public website, and the latest page views.
import { api, fmtDate, fmtDateTime, fmtNum } from '../api.js';
import { BASE, Bars, Card, Empty, Link, Loading, PageHead, Pager, Tabs, TopList, useLoad, useQueryState } from '../ui.jsx';

const COUNTRY = (c) => { try { return c && c !== 'Unknown' ? new Intl.DisplayNames(['en'], { type: 'region' }).of(c) : 'Unknown'; } catch (e) { return c; } };

export function Analytics() {
  const [f, setF] = useQueryState({ days: '30' });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/analytics?days=' + f.days), [f.days]);
  const rows = (list, map = (x) => x) => (list || []).map((r) => ({ name: map(r.name), value: r.visitors }));
  return (
    <>
      <PageHead title="Visitors" sub="Visits to the public website. No cookies are used; a visitor is counted once per day.">
        <Link className="a-btn light" to={BASE + '/visitors/history'}>Latest page views</Link>
      </PageHead>
      <Tabs value={f.days} onChange={(v) => setF({ days: v })} tabs={[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]} />
      {!data ? <Loading error={error} retry={reload} /> : (
        <>
          <div className="a-stats">
            <div className="a-stat"><span className="a-stat-txt"><small>Visitors</small><b>{fmtNum(data.totals.visitors)}</b></span></div>
            <div className="a-stat"><span className="a-stat-txt"><small>Page views</small><b>{fmtNum(data.totals.views)}</b></span></div>
            <div className="a-stat"><span className="a-stat-txt"><small>Pages per visitor</small><b>{data.totals.visitors ? (data.totals.views / data.totals.visitors).toFixed(1) : '0'}</b></span></div>
            <div className="a-stat"><span className="a-stat-txt"><small>Blog article views</small><b>{fmtNum(data.totals.blog_views)}</b></span></div>
          </div>
          <Card title="By day" action={<span className="a-legend"><i />Visitors<i className="b" />Page views</span>}>
            <Bars data={data.series.map((d) => ({ label: fmtDate(d.day), short: data.days > 31 ? (d.day.endsWith('01') ? d.day.slice(5, 7) + '/01' : '') : d.day.slice(8), a: d.visitors, b: d.views }))} a="a" b="b" aName="visitors" bName="views" />
          </Card>
          <div className="a-grid-2">
            <Card title="Most visited pages"><TopList rows={rows(data.pages)} /></Card>
            <Card title="Where visitors came from"><TopList rows={rows(data.referrers)} /></Card>
            <Card title="Countries"><TopList rows={rows(data.countries, COUNTRY)} empty="No data yet." />
              {data.countries.length > 0 && data.countries.every((c) => c.name === 'Unknown') && <p className="a-hint">Countries appear once the site runs behind Cloudflare, which tells the server each visitor's country.</p>}
            </Card>
            <Card title="Devices"><TopList rows={rows(data.devices)} /></Card>
            <Card title="Browsers"><TopList rows={rows(data.browsers)} /></Card>
            <Card title="Operating systems"><TopList rows={rows(data.systems)} /></Card>
          </div>
        </>
      )}
    </>
  );
}

export function Visitors() {
  const [f, setF] = useQueryState({ page: '1' });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/visitors?page=' + f.page), [f.page]);
  return (
    <>
      <PageHead title="Latest page views" sub={<Link to={BASE + '/visitors'}>← Visitor statistics</Link>} />
      <Card>
        {!data ? <Loading error={error} retry={reload} /> : data.views.length === 0 ? <Empty>No page views in the last 30 days.</Empty> : (
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Time</th><th>Page</th><th>Came from</th><th>Country</th><th>Device</th><th>Browser</th><th>Visitor</th></tr></thead>
              <tbody>
                {data.views.map((v, i) => (
                  <tr key={i}>
                    <td className="nowrap">{fmtDateTime(v.at)}</td>
                    <td className="a-clip"><a href={v.path} target="_blank" rel="noopener">{v.path}</a></td>
                    <td>{v.referrer || 'Direct'}</td>
                    <td>{COUNTRY(v.country || 'Unknown')}</td>
                    <td>{v.device} · {v.os}</td>
                    <td>{v.browser}</td>
                    <td><code>{v.visitor}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(n) => setF({ page: String(n) })} />}
      </Card>
    </>
  );
}
