import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Avatar, Empty } from '../components/ui'

export default function Leaderboard() {
  const { user } = useAuth()
  const [rows, setRows] = useState(null)
  useEffect(() => { api.leaderboard().then(setRows).catch(() => setRows([])) }, [])

  const podium = rows?.slice(0, 3) ?? []
  const order = [podium[1], podium[0], podium[2]]

  return (
    <div className="container page" style={{ maxWidth: 820 }}>
      <h1 className="page-title">Classement</h1>
      <p className="page-sub">Les bénévoles les plus actifs, selon leurs participations validées.</p>

      {rows === null ? <div className="skeleton" style={{ marginTop: 32 }} /> : rows.length === 0 ? (
        <div style={{ marginTop: 32 }}>
          <Empty title="Le classement est vide" action={<Link to="/initiatives" className="btn btn-primary">Participer</Link>}>Les points apparaissent après validation d’une participation.</Empty>
        </div>
      ) : (
        <>
          <div className="podium">
            {order.map((p, idx) => p ? (
              <div key={p.id} className={`podium-item ${idx === 1 ? 'first' : ''}`}>
                <div className="podium-rank">{idx === 1 ? '1er' : idx === 0 ? '2e' : '3e'}</div>
                <Avatar profile={p} />
                <div className="name">{p.full_name}</div>
                <div className="pts">{p.points}<span className="page-sub" style={{ fontSize: 13 }}> pts</span></div>
              </div>
            ) : <div key={idx} />)}
          </div>
          {rows.length > 3 && (
            <div className="panel" style={{ padding: '8px 20px' }}>
              <div className="list">
                {rows.slice(3).map((p, i) => (
                  <div key={p.id} className="list-item" style={user?.id === p.id ? { color: 'var(--accent-2)' } : undefined}>
                    <span className="rank">{i + 4}</span>
                    <Avatar profile={p} />
                    <div className="grow"><div className="name">{p.full_name}</div><div className="sub">{p.validated_count} participation{p.validated_count > 1 ? 's' : ''} validée{p.validated_count > 1 ? 's' : ''}</div></div>
                    <span className="pts-inline">{p.points}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
